import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

export type NotificationCategory =
  | 'prayer'
  | 'consultation'
  | 'cycle'
  | 'event_broadcast'
  | 'event_reminder';

export interface NotificationPreferences {
  prayer: boolean;
  consultation: boolean;
  cycle: boolean;
  event_broadcast: boolean;
  event_reminder: boolean;
}

const PREFS_STORAGE_KEY = 'ask_nafeesa_notification_prefs_v1';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  prayer: true,
  consultation: true,
  cycle: true,
  event_broadcast: true,
  event_reminder: true,
};

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const prefs = await getNotificationPreferences();
    const category = notification.request.content.data?.category as
      | NotificationCategory
      | undefined;

    if (category && prefs[category] === false) {
      return {
        shouldShowBanner: false,
        shouldShowList: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
      };
    }

    return {
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    };
  },
});

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  try {
    const raw = await SecureStore.getItemAsync(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    return { ...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export async function syncRemoteNotificationPreferences(
  userId: string,
  prefs: NotificationPreferences,
): Promise<void> {
  try {
    await supabase
      .from('push_tokens')
      .update({
        preferences: {
          consultation: prefs.consultation,
          event_broadcast: prefs.event_broadcast,
        },
      })
      .eq('user_id', userId);
  } catch {
    // Abaikan jika offline; akan tersinkron ulang saat sesi berikutnya
  }
}

export async function saveNotificationPreferences(
  nextPrefs: NotificationPreferences,
  userId?: string,
): Promise<void> {
  await SecureStore.setItemAsync(PREFS_STORAGE_KEY, JSON.stringify(nextPrefs));

  const categories = Object.keys(nextPrefs) as NotificationCategory[];
  for (const cat of categories) {
    if (!nextPrefs[cat]) {
      await cancelNotificationsByCategory(cat);
    }
  }

  if (userId) {
    await syncRemoteNotificationPreferences(userId, nextPrefs);
  }
}

export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync('prayer', {
    name: 'Waktu Sholat & Dzikir',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#B8285A',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync('consultation', {
    name: 'Konsultasi & Pesan',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 300, 150, 300],
    lightColor: '#B8285A',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync('cycle', {
    name: 'Kalender Siklus Muslimah',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 150, 200],
    lightColor: '#F48FB1',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync('event', {
    name: 'Kajian & Pengingat Acara',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 200, 250],
    lightColor: '#B8285A',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: 'default',
  });
}

export async function registerForPushNotificationsAsync(
  userId: string,
): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  await setupNotificationChannels();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;

  if (!projectId) return null;

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    const pushToken = tokenResponse.data;
    const prefs = await getNotificationPreferences();

    const remotePrefs = {
      consultation: prefs.consultation,
      event_broadcast: prefs.event_broadcast,
    };

    const { error: rpcError } = await supabase.rpc('upsert_push_token', {
      p_token: pushToken,
      p_platform: Platform.OS,
      p_preferences: remotePrefs,
    });

    if (rpcError) {
      await supabase.from('push_tokens').upsert(
        {
          user_id: userId,
          token: pushToken,
          platform: Platform.OS,
          preferences: remotePrefs,
        },
        { onConflict: 'token' },
      );
    }

    return pushToken;
  } catch {
    return null;
  }
}

export async function cancelNotificationsByCategory(
  category: NotificationCategory,
  extraMatchKey?: string,
  extraMatchValue?: string,
): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    const data = item.content.data ?? {};
    const sameCategory = data.category === category;
    const sameExtra =
      !extraMatchKey || data[extraMatchKey] === extraMatchValue;

    if (sameCategory && sameExtra) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
}

export async function scheduleDailyPrayerNotifications(
  prayers: { name: string; time: Date }[],
  isMenstruating: boolean,
): Promise<void> {
  const prefs = await getNotificationPreferences();
  await cancelNotificationsByCategory('prayer');

  if (!prefs.prayer) return;

  const now = new Date();

  for (const prayer of prayers) {
    if (prayer.time.getTime() <= now.getTime()) continue;

    const title = isMenstruating
      ? `Waktu ${prayer.name} Telah Tiba`
      : `Saatnya Sholat ${prayer.name}`;

    const body = isMenstruating
      ? `Semoga hari ini penuh keberkahan. Yuk luangkan sejenak untuk dzikir & istirahat.`
      : `Assalamu'alaikum, waktu ${prayer.name} sudah masuk. Jangan lupa catat ibadahmu di Ask Nafeesa.`;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: {
          category: 'prayer',
          route: '/(user)/(tabs)/home',
        },
        ...(Platform.OS === 'android' ? { channelId: 'prayer' } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: prayer.time,
      },
    });
  }
}

export async function scheduleCycleNotifications(
  nextPeriodDate: Date | null,
  expectedEndDate: Date | null,
): Promise<void> {
  const prefs = await getNotificationPreferences();
  await cancelNotificationsByCategory('cycle');

  if (!prefs.cycle) return;

  const now = new Date();

  if (nextPeriodDate) {
    const reminderDate = new Date(nextPeriodDate);
    reminderDate.setDate(reminderDate.getDate() - 2);
    reminderDate.setHours(8, 0, 0, 0);

    if (reminderDate.getTime() > now.getTime()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Perkiraan Siklus Haid H-2',
          body: 'Siklus haidmu diperkirakan dimulai 2 hari lagi. Jangan lupa siapkan kebutuhanmu ya.',
          sound: 'default',
          data: {
            category: 'cycle',
            route: '/(user)/(tabs)/calendar',
          },
          ...(Platform.OS === 'android' ? { channelId: 'cycle' } : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminderDate,
        },
      });
    }
  }

  if (expectedEndDate) {
    const endReminder = new Date(expectedEndDate);
    endReminder.setHours(7, 30, 0, 0);

    if (endReminder.getTime() > now.getTime()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Cek Status Akhir Masa Haid',
          body: 'Hari ini perkiraan akhir masa haidmu. Cek tanda suci dan perbarui kalendermu di Ask Nafeesa.',
          sound: 'default',
          data: {
            category: 'cycle',
            route: '/(user)/(tabs)/calendar',
          },
          ...(Platform.OS === 'android' ? { channelId: 'cycle' } : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: endReminder,
        },
      });
    }
  }
}

export async function scheduleEventReminder(
  eventId: string,
  eventTitle: string,
  eventDate: Date,
): Promise<boolean> {
  const prefs = await getNotificationPreferences();
  if (!prefs.event_reminder) return false;

  await cancelEventReminder(eventId);

  const now = new Date();
  let scheduledCount = 0;

  const oneDayBefore = new Date(eventDate.getTime() - 24 * 60 * 60 * 1000);
  if (oneDayBefore.getTime() > now.getTime()) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Besok: ${eventTitle}`,
        body: 'Pengingat kajian pilihanmu akan berlangsung besok. Siapkan catatan terbaikmu!',
        sound: 'default',
        data: {
          category: 'event_reminder',
          eventId,
          route: '/(user)/(tabs)/events',
        },
        ...(Platform.OS === 'android' ? { channelId: 'event' } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: oneDayBefore,
      },
    });
    scheduledCount++;
  }

  const oneHourBefore = new Date(eventDate.getTime() - 60 * 60 * 1000);
  if (oneHourBefore.getTime() > now.getTime()) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `1 Jam Lagi: ${eventTitle}`,
        body: 'Kajian akan segera dimulai dalam 1 jam. Yuk bersiap hadir tepat waktu.',
        sound: 'default',
        data: {
          category: 'event_reminder',
          eventId,
          route: '/(user)/(tabs)/events',
        },
        ...(Platform.OS === 'android' ? { channelId: 'event' } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: oneHourBefore,
      },
    });
    scheduledCount++;
  }

  return scheduledCount > 0;
}

export async function cancelEventReminder(eventId: string): Promise<void> {
  await cancelNotificationsByCategory('event_reminder', 'eventId', eventId);
}
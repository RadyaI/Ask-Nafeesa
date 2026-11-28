import { addDays } from "date-fns";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { getNotificationPreferences } from "@/services/notifications";
import { getPrayersForDate, type Coords, type PrayerKey } from "./prayer-times";

const CHANNEL_ID = "prayer";
const DAYS_AHEAD = 7;

export function configureNotifications() {}

async function ensureChannel() {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Waktu Sholat & Dzikir",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#B8285A",
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      sound: "default",
    });
  } catch (e) {
    console.warn("[notif] gagal membuat channel:", e);
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  await ensureChannel();
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch (e) {
    console.warn("[notif] gagal meminta izin notifikasi:", e);
    return false;
  }
}

async function doSchedule(coords: Coords, enabled: Record<PrayerKey, boolean>) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter(
        (n) =>
          n.content.data?.category === "prayer" ||
          n.content.data?.type === "prayer",
      )
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );

  const prefs = await getNotificationPreferences();
  if (!prefs.prayer) return;

  await ensureChannel();

  const now = new Date();
  for (let day = 0; day < DAYS_AHEAD; day++) {
    for (const prayer of getPrayersForDate(coords, addDays(now, day))) {
      if (!enabled[prayer.key] || prayer.time.getTime() <= now.getTime()) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Waktunya sholat ${prayer.label}`,
          body: `Sudah masuk waktu ${prayer.label}. Yuk sholat tepat waktu.`,
          sound: "default",
          data: {
            category: "prayer",
            type: "prayer",
            prayer: prayer.key,
            route: "/(user)/(tabs)/home",
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: prayer.time,
          channelId: CHANNEL_ID,
        },
      });
    }
  }
}

let queue: Promise<void> = Promise.resolve();

export function schedulePrayerNotifications(
  coords: Coords,
  enabled: Record<PrayerKey, boolean>,
) {
  queue = queue
    .then(() => doSchedule(coords, enabled))
    .catch((e) => console.warn("Gagal menjadwalkan notifikasi sholat", e));
  return queue;
}
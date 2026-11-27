import { addDays } from "date-fns";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { getPrayersForDate, type Coords, type PrayerKey } from "./prayer-times";

const CHANNEL_ID = "prayer-times";
const DAYS_AHEAD = 7; // 7 hari x 5 waktu = 35 notifikasi (batas iOS: 64)

/** Panggil sekali saat app dimulai (di _layout.tsx). */
export function configureNotifications() {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        }),
    });
}

async function ensureChannel() {
    if (Platform.OS !== "android") return;
    try {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
            name: "Waktu sholat",
            importance: Notifications.AndroidImportance.HIGH,
        });
    } catch (e) {
        console.warn("[notif] gagal membuat channel:", e);
    }
}

export async function ensureNotificationPermission(): Promise<boolean> {
    await ensureChannel(); // Android 13+: channel harus ada sebelum minta izin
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
    // Hapus hanya notifikasi sholat (nanti ada notifikasi haid yang tidak boleh ikut terhapus)
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
        scheduled
            .filter((n) => n.content.data?.type === "prayer")
            .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );

    const now = new Date();
    for (let day = 0; day < DAYS_AHEAD; day++) {
        for (const prayer of getPrayersForDate(coords, addDays(now, day))) {
            if (!enabled[prayer.key] || prayer.time.getTime() <= now.getTime()) continue;
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: `Waktunya sholat ${prayer.label}`,
                    body: `Sudah masuk waktu ${prayer.label}. Yuk sholat tepat waktu.`,
                    sound: "default",
                    data: { type: "prayer", prayer: prayer.key },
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

// Dijalankan satu per satu supaya penjadwalan yang tumpang tindih tidak membuat notifikasi dobel
let queue: Promise<void> = Promise.resolve();

export function schedulePrayerNotifications(coords: Coords, enabled: Record<PrayerKey, boolean>) {
    queue = queue
        .then(() => doSchedule(coords, enabled))
        .catch((e) => console.warn("Gagal menjadwalkan notifikasi sholat", e));
    return queue;
}
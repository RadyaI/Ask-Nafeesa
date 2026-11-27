import { useCallback, useEffect, useState } from "react";
import { Linking } from "react-native";
import {
  DEFAULT_LOCATION,
  loadCachedLocation,
  refreshLocation,
  type LocationInfo,
} from "./location";
import { ensureNotificationPermission, schedulePrayerNotifications } from "./notifications";
import { getNextPrayer, getPrayersForDate } from "./prayer-times";
import { usePrayerSettings } from "./settings";

export function usePrayerTimes() {
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [notificationsGranted, setNotificationsGranted] = useState<boolean | null>(null);
  const enabled = usePrayerSettings((s) => s.enabled);
  const toggle = usePrayerSettings((s) => s.toggle);

  // 1. Lokasi: pakai cache dulu supaya langsung tampil, lalu perbarui
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cached = await loadCachedLocation();
      if (!cancelled && cached) setLocation(cached);

      const fresh = await refreshLocation();
      if (cancelled) return;
      if (fresh) setLocation(fresh);
      else if (!cached) setLocation(DEFAULT_LOCATION);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Jam berjalan (untuk hitung mundur)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 3. Jadwalkan notifikasi saat lokasi atau pengaturan berubah
  const latitude = location?.coords.latitude;
  const longitude = location?.coords.longitude;

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return;
    let cancelled = false;
    (async () => {
      const granted = await ensureNotificationPermission();
      if (cancelled) return;
      setNotificationsGranted(granted);
      if (granted) await schedulePrayerNotifications({ latitude, longitude }, enabled);
    })();
    return () => {
      cancelled = true;
    };
  }, [latitude, longitude, enabled]);

  const requestLocation = useCallback(async () => {
    const fresh = await refreshLocation();
    if (fresh) setLocation(fresh);
    else Linking.openSettings(); // izin sudah ditolak permanen, arahkan ke pengaturan
  }, []);

  const coords = location?.coords ?? null;
  const prayers = coords ? getPrayersForDate(coords, now) : [];
  const next = coords ? getNextPrayer(coords, now) : null;
  const remainingMs = next ? next.time.getTime() - now.getTime() : 0;

  return {
    location,
    now,
    prayers,
    next,
    remainingMs,
    enabled,
    toggle,
    notificationsGranted,
    requestLocation,
  };
}
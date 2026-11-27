import { CalculationMethod, Coordinates, PrayerTimes } from "adhan";
import { addDays, endOfDay } from "date-fns";

export type Coords = { latitude: number; longitude: number };

export type PrayerKey = "subuh" | "dzuhur" | "ashar" | "maghrib" | "isya";

export type Prayer = {
  key: PrayerKey;
  label: string;
  time: Date;
  endTime: Date;
};

export const PRAYER_ORDER: PrayerKey[] = ["subuh", "dzuhur", "ashar", "maghrib", "isya"];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  subuh: "Subuh",
  dzuhur: "Dzuhur",
  ashar: "Ashar",
  maghrib: "Maghrib",
  isya: "Isya",
};

function getParams() {
  const params = CalculationMethod.Other();
  params.fajrAngle = 20;
  params.ishaAngle = 18;
  return params;
}

export function getPrayersForDate(coords: Coords, date: Date): Prayer[] {
  const times = new PrayerTimes(
    new Coordinates(coords.latitude, coords.longitude),
    date,
    getParams(),
  );
  const windows: Record<PrayerKey, { start: Date; end: Date }> = {
    subuh: { start: times.fajr, end: times.sunrise },
    dzuhur: { start: times.dhuhr, end: times.asr },
    ashar: { start: times.asr, end: times.maghrib },
    maghrib: { start: times.maghrib, end: times.isha },
    isya: { start: times.isha, end: endOfDay(date) },
  };
  return PRAYER_ORDER.map((key) => ({
    key,
    label: PRAYER_LABELS[key],
    time: windows[key].start,
    endTime: windows[key].end,
  }));
}

export function getNextPrayer(coords: Coords, now: Date): Prayer {
  const next = getPrayersForDate(coords, now).find((p) => p.time.getTime() > now.getTime());
  return next ?? getPrayersForDate(coords, addDays(now, 1))[0];
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}
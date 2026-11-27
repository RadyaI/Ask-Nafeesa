import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PrayerKey } from "./prayer-times";

type PrayerSettingsState = {
  enabled: Record<PrayerKey, boolean>;
  toggle: (key: PrayerKey) => void;
};

export const usePrayerSettings = create<PrayerSettingsState>()(
  persist(
    (set) => ({
      enabled: { subuh: true, dzuhur: true, ashar: true, maghrib: true, isya: true },
      toggle: (key) => set((s) => ({ enabled: { ...s.enabled, [key]: !s.enabled[key] } })),
    }),
    { name: "prayer-settings", storage: createJSONStorage(() => AsyncStorage) },
  ),
);
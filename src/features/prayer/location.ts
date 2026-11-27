import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import type { Coords } from "./prayer-times";

export type LocationInfo = {
  coords: Coords;
  label: string | null;
  /** true = lokasi belum diizinkan, memakai koordinat cadangan */
  isDefault: boolean;
};

const CACHE_KEY = "prayer:location";

// Cadangan jika izin lokasi ditolak (Jakarta)
export const DEFAULT_LOCATION: LocationInfo = {
  coords: { latitude: -6.2088, longitude: 106.8456 },
  label: "Jakarta (lokasi cadangan)",
  isDefault: true,
};

export async function loadCachedLocation(): Promise<LocationInfo | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as LocationInfo) : null;
  } catch {
    return null;
  }
}

async function reverseLabel(coords: Coords): Promise<string | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync(coords);
    return place?.city ?? place?.subregion ?? place?.region ?? null;
  } catch {
    return null;
  }
}

/** Minta izin dan ambil lokasi terbaru. Mengembalikan null jika ditolak/gagal. */
export async function refreshLocation(): Promise<LocationInfo | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;

    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60 * 1000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));

    const coords = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
    const info: LocationInfo = { coords, label: await reverseLabel(coords), isDefault: false };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(info));
    return info;
  } catch {
    return null;
  }
}
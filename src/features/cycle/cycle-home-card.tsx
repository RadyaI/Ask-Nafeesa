import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import {
  buildCalendarMap,
  formatHijriDate,
  getDayEvaluation,
} from "./fiqh-calculator";
import { useCycle } from "./use-cycle";

export function CycleHomeCard() {
  const router = useRouter();
  const { profile, logs } = useCycle();

  const todayInfo = useMemo(() => {
    const map = buildCalendarMap(logs, profile, new Date());
    return getDayEvaluation(new Date(), map);
  }, [logs, profile]);

  const hijriDate = useMemo(() => formatHijriDate(new Date()), []);

  const isHaidOrNifas =
    todayInfo.status === "haid_biyaqin" ||
    todayInfo.status === "haid_masykuk" ||
    todayInfo.status === "nifas";

  const isCaution =
    todayInfo.status === "istihadhah" ||
    todayInfo.status === "tuhr_masykuk";

  return (
    <Pressable
      onPress={() => router.push("/(user)/(tabs)/calendar")}
      className={`rounded-3xl border p-4 ${
        isHaidOrNifas
          ? "border-primary-200 bg-primary-50"
          : isCaution
          ? "border-amber-200 bg-amber-50"
          : "border-line bg-surface"
      }`}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View
            className={`h-2.5 w-2.5 rounded-full ${
              isHaidOrNifas
                ? "bg-primary-600"
                : isCaution
                ? "bg-amber-600"
                : "bg-emerald-600"
            }`}
          />
          <Text className="text-sm font-bold text-ink">
            {todayInfo.title}
            {todayInfo.dayNumber && todayInfo.status !== "suci" && todayInfo.status !== "prediksi_haid"
              ? ` • Hari ke-${todayInfo.dayNumber}`
              : ""}
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Text className="text-xs font-medium text-primary-700">Kalender</Text>
          <Ionicons name="chevron-forward" size={14} color="#951F49" />
        </View>
      </View>

      <Text className="mt-1.5 text-xs leading-relaxed text-muted">
        {todayInfo.worshipNote}
      </Text>

      {hijriDate ? (
        <Text className="mt-2 text-[11px] font-medium text-primary-700">
          {hijriDate}
        </Text>
      ) : null}
    </Pressable>
  );
}
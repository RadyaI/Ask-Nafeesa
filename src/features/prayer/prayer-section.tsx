import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import * as Haptics from "expo-haptics";
import { useMemo } from "react";
import { ActivityIndicator, Linking, Pressable, Switch, Text, View } from "react-native";
import { Button } from "@/components/button";
import { buildCalendarMap, getDayEvaluation } from "@/features/cycle/fiqh-calculator";
import { useCycle } from "@/features/cycle/use-cycle";
import { formatCountdown, PrayerKey } from "./prayer-times";
import { usePrayerLogs } from "./use-prayer-logs";
import { usePrayerTimes } from "./use-prayer-times";

export function PrayerSection() {
  const {
    location,
    now,
    prayers,
    next,
    remainingMs,
    enabled,
    toggle,
    notificationsGranted,
    requestLocation,
  } = usePrayerTimes();

  const { checkedKeys, todayPoints, totalPoints, checkInPrayer } = usePrayerLogs(now);
  const { logs: cycleLogs, profile: cycleProfile } = useCycle();

  const todayCycle = useMemo(() => {
    const map = buildCalendarMap(cycleLogs, cycleProfile, now);
    return getDayEvaluation(now, map);
  }, [cycleLogs, cycleProfile, now]);

  const isExemptFromPrayer =
    todayCycle.status === "haid_biyaqin" ||
    todayCycle.status === "haid_masykuk" ||
    todayCycle.status === "nifas";

  const handleCheckIn = (key: PrayerKey) => {
    if (checkInPrayer.isPending || checkedKeys.has(key) || isExemptFromPrayer) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    checkInPrayer.mutate(key);
  };

  if (!location || !next) {
    return (
      <View className="h-48 items-center justify-center">
        <ActivityIndicator color="#B8285A" />
      </View>
    );
  }

  const nowMs = now.getTime();

  return (
    <View className="gap-4">
      <View className="rounded-3xl bg-primary-600 p-5">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-primary-100">Sholat berikutnya</Text>
          <View className="flex-row items-center gap-1.5 rounded-full bg-primary-700 px-3 py-1">
            <Ionicons name="sparkles" size={13} color="#FCE7EF" />
            <Text className="text-xs font-bold text-white">{totalPoints} Poin</Text>
          </View>
        </View>

        <View className="mt-1 flex-row items-baseline justify-between">
          <Text className="text-3xl font-bold text-white">{next.label}</Text>
          <Text className="text-xl font-semibold text-primary-100">{format(next.time, "HH:mm")}</Text>
        </View>
        <Text
          className="mt-4 text-4xl font-bold text-white"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {formatCountdown(remainingMs)}
        </Text>
        <Text className="mt-1 text-xs text-primary-100">lagi menuju waktu {next.label}</Text>
      </View>

      <View className="flex-row items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3">
        <View className="flex-1 pr-3">
          <Text className="text-xs text-muted">
            {format(now, "EEEE, d MMMM yyyy", { locale: localeId })}
          </Text>
          <Text className="mt-0.5 text-sm font-medium text-ink" numberOfLines={1}>
            {location.label ?? "Lokasi saat ini"}
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-xs text-muted">Hari ini</Text>
          <Text className="text-sm font-bold text-primary-700">
            {isExemptFromPrayer ? "Sedang Uzur" : `${checkedKeys.size}/5 (+${todayPoints} pts)`}
          </Text>
        </View>
      </View>

      {isExemptFromPrayer ? (
        <View className="flex-row items-center gap-2.5 rounded-2xl border border-primary-200 bg-primary-50 px-4 py-3">
          <Ionicons name="information-circle" size={18} color="#B8285A" />
          <Text className="flex-1 text-xs leading-relaxed text-primary-800">
            Status {todayCycle.title}: absen sholat otomatis dinonaktifkan karena kewajiban sholat sedang gugur.
          </Text>
        </View>
      ) : null}

      {location.isDefault ? (
        <View className="gap-3 rounded-2xl border border-primary-200 bg-primary-50 p-4">
          <Text className="text-sm text-primary-800">
            Izin lokasi belum aktif, jadi jadwal memakai lokasi cadangan dan bisa meleset beberapa
            menit.
          </Text>
          <Button title="Izinkan lokasi" variant="outline" onPress={requestLocation} />
        </View>
      ) : null}

      {notificationsGranted === false ? (
        <View className="gap-3 rounded-2xl border border-primary-200 bg-primary-50 p-4">
          <Text className="text-sm text-primary-800">
            Notifikasi dimatikan, jadi pengingat sholat tidak akan berbunyi.
          </Text>
          <Button title="Buka pengaturan" variant="outline" onPress={() => Linking.openSettings()} />
        </View>
      ) : null}

      <View className="overflow-hidden rounded-3xl border border-line bg-surface">
        {prayers.map((prayer, index) => {
          const isNext = prayer.key === next.key;
          const isChecked = checkedKeys.has(prayer.key);
          const startMs = prayer.time.getTime();
          const endMs = prayer.endTime.getTime();
          const isActiveWindow = nowMs >= startMs && nowMs < endMs;
          const isMissed = !isChecked && nowMs >= endMs;
          const isUpcoming = !isChecked && nowMs < startMs;

          return (
            <View
              key={prayer.key}
              className={`flex-row items-center justify-between px-4 py-3.5 ${
                isActiveWindow && !isExemptFromPrayer ? "bg-primary-50/70" : isNext ? "bg-primary-50/30" : ""
              } ${index > 0 ? "border-t border-line" : ""}`}
            >
              <View className="flex-1 flex-row items-center gap-3">
                {isExemptFromPrayer ? (
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-canvas">
                    <Ionicons name="remove" size={16} color="#7C6E75" />
                  </View>
                ) : isChecked ? (
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-emerald-600">
                    <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                  </View>
                ) : isActiveWindow ? (
                  <Pressable
                    onPress={() => handleCheckIn(prayer.key)}
                    disabled={checkInPrayer.isPending}
                    className="flex-row items-center gap-1 rounded-full bg-primary-600 px-3 py-1.5"
                  >
                    <Ionicons name="checkmark-circle-outline" size={15} color="#FFFFFF" />
                    <Text className="text-xs font-bold text-white">Absen</Text>
                  </Pressable>
                ) : (
                  <View className="h-8 w-8 items-center justify-center rounded-full border border-line bg-canvas">
                    <Ionicons
                      name={isMissed ? "close" : "time-outline"}
                      size={15}
                      color={isMissed ? "#B8285A" : "#7C6E75"}
                    />
                  </View>
                )}

                <View>
                  <View className="flex-row items-center gap-2">
                    <Text
                      className={`text-base ${
                        isActiveWindow && !isExemptFromPrayer
                          ? "font-bold text-primary-700"
                          : "font-medium text-ink"
                      }`}
                    >
                      {prayer.label}
                    </Text>
                    {isChecked ? (
                      <Text className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Selesai
                      </Text>
                    ) : !isExemptFromPrayer && isActiveWindow ? (
                      <Text className="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-700">
                        Waktunya
                      </Text>
                    ) : !isExemptFromPrayer && isMissed ? (
                      <Text className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-600">
                        Terlewat
                      </Text>
                    ) : null}
                  </View>
                  <Text className="text-xs text-muted">
                    {format(prayer.time, "HH:mm")} – {format(prayer.endTime, "HH:mm")}
                    {isUpcoming && !isExemptFromPrayer ? " • Belum masuk" : ""}
                  </Text>
                </View>
              </View>

              <Switch
                value={enabled[prayer.key]}
                onValueChange={() => toggle(prayer.key)}
                trackColor={{ false: "#EADFE4", true: "#D6427D" }}
                thumbColor="#FFFFFF"
              />
            </View>
          );
        })}
      </View>

      <Text className="text-center text-xs text-muted">
        Absen sholat hanya aktif selama waktunya berlangsung (+10 poin, bonus +20 poin jika lengkap 5 waktu).
      </Text>
    </View>
  );
}
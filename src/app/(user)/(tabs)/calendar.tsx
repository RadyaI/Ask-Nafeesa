import { Ionicons } from "@expo/vector-icons";
import { format, isAfter, parseISO, startOfDay } from "date-fns";
import { id as localeId } from "date-fns/locale";
import * as Haptics from "expo-haptics";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  View,
} from "react-native";
import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { CalendarGrid } from "@/features/cycle/calendar-grid";
import { CycleSettingsModal } from "@/features/cycle/cycle-settings-modal";
import {
  buildCalendarMap,
  findContinuableLog,
  formatHijriDate,
  getCycleAverages,
  getDayEvaluation,
  getNextPeriodDate,
} from "@/features/cycle/fiqh-calculator";
import { FiqhGlossaryModal } from "@/features/cycle/fiqh-glossary-modal";
import {
  BloodColor,
  CycleSymptom,
  DailyBloodRecord,
} from "@/features/cycle/types";
import { useCycle } from "@/features/cycle/use-cycle";

const BLOOD_COLORS: { key: BloodColor; label: string; dot: string }[] = [
  { key: "hitam", label: "Hitam Pekat", dot: "#1F1418" },
  { key: "merah", label: "Merah Tua", dot: "#B8285A" },
  { key: "cokelat", label: "Cokelat", dot: "#784421" },
  { key: "kuning", label: "Kuning", dot: "#D4A017" },
  { key: "keruh", label: "Keruh", dot: "#8C7B75" },
];

const SYMPTOMS: { key: CycleSymptom; label: string }[] = [
  { key: "kram_perut", label: "Kram Perut" },
  { key: "migrain", label: "Migrain / Pusing" },
  { key: "lelah", label: "Lelah / Lemas" },
  { key: "nyeri_punggung", label: "Nyeri Punggung" },
  { key: "mual", label: "Mual / Kembung" },
  { key: "emosi_sensitif", label: "Emosi Sensitif" },
];

export default function CalendarScreen() {
  const {
    profile,
    logs,
    activeLog,
    isLoading,
    startLog,
    endLog,
    continueLog,
    deleteLog,
    updateDailyInput,
    upsertProfile,
  } = useCycle();

  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  const calendarMap = useMemo(
    () => buildCalendarMap(logs, profile, new Date()),
    [logs, profile]
  );

  const todayEval = useMemo(
    () => getDayEvaluation(new Date(), calendarMap, profile),
    [calendarMap, profile]
  );

  const selectedEval = useMemo(
    () => getDayEvaluation(selectedDate, calendarMap, profile),
    [selectedDate, calendarMap, profile]
  );

  const { avgCycleLength, isEstimated } = useMemo(
    () => getCycleAverages(profile, logs),
    [profile, logs]
  );

  const nextPeriod = useMemo(
    () => getNextPeriodDate(logs, profile),
    [logs, profile]
  );

  const hijriToday = useMemo(() => formatHijriDate(new Date()), []);

  const selectedDateStr = format(selectedDate, "yyyy-MM-dd");
  const selectedLog = useMemo(() => {
    if (selectedEval.logId) {
      return logs.find((l) => l.id === selectedEval.logId) || null;
    }
    return null;
  }, [logs, selectedEval.logId]);

  const continuableLog = useMemo(() => {
    if (selectedLog || activeLog) return null;
    return findContinuableLog(selectedDate, logs);
  }, [selectedLog, activeLog, selectedDate, logs]);

  const dailyRecord: DailyBloodRecord =
    selectedLog?.inputs?.daily?.[selectedDateStr] || {};

  const handleStartCycle = (date: Date, isNifas: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    startLog.mutate({ date, isNifas });
  };

  const handleContinueCycle = () => {
    if (!continuableLog) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    continueLog.mutate({ log: continuableLog, resumeDate: selectedDate });
  };

  const handleEndCycle = () => {
    if (!activeLog) return;
    const activeStart = startOfDay(parseISO(activeLog.start_date));
    const chosenEnd = isAfter(startOfDay(selectedDate), activeStart)
      ? selectedDate
      : new Date();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    endLog.mutate({ logId: activeLog.id, endDate: chosenEnd });
  };

  const handleDeleteLog = (logId: string) => {
    Alert.alert("Hapus Catatan", "Yakin ingin menghapus catatan siklus ini?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => deleteLog.mutate(logId),
      },
    ]);
  };

  const patchDaily = (patch: Partial<DailyBloodRecord>) => {
    if (!selectedLog) return;
    Haptics.selectionAsync();
    updateDailyInput.mutate({
      log: selectedLog,
      dateStr: selectedDateStr,
      patch,
    });
  };

  const toggleSymptom = (symptom: CycleSymptom) => {
    const current = dailyRecord.symptoms || [];
    const exists = current.includes(symptom);
    const next = exists
      ? current.filter((s) => s !== symptom)
      : [...current, symptom];
    patchDaily({ symptoms: next });
  };

  if (isLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#B8285A" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View className="gap-5 py-6">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1">
            <Text className="text-xs text-muted">
              {format(new Date(), "EEEE, d MMMM yyyy", { locale: localeId })}
            </Text>
            {hijriToday ? (
              <Text className="text-xs font-semibold text-primary-700">
                {hijriToday}
              </Text>
            ) : null}
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => setGlossaryOpen(true)}
              className="flex-row items-center gap-1 rounded-full border border-line bg-surface px-3 py-2"
            >
              <Ionicons name="book-outline" size={15} color="#B8285A" />
              <Text className="text-xs font-semibold text-ink">Kamus</Text>
            </Pressable>

            <Pressable
              onPress={() => setSettingsOpen(true)}
              className="flex-row items-center gap-1 rounded-full border border-line bg-surface px-3 py-2"
            >
              <Ionicons name="options-outline" size={15} color="#B8285A" />
              <Text className="text-xs font-semibold text-ink">Atur</Text>
            </Pressable>
          </View>
        </View>

        {/* Kartu Status Hari Ini */}
        <View className="rounded-3xl border border-line bg-surface p-5">
          <View className="flex-row items-center gap-2">
            <View
              className={`h-3 w-3 rounded-full ${
                todayEval.status === "suci" ||
                todayEval.status === "prediksi_haid"
                  ? "bg-emerald-600"
                  : todayEval.status === "istihadhah" ||
                    todayEval.status === "tuhr_masykuk" ||
                    todayEval.status === "haid_masykuk"
                  ? "bg-amber-500"
                  : "bg-primary-600"
              }`}
            />
            <Text className="text-2xl font-bold text-ink">
              {todayEval.title}
              {todayEval.dayNumber &&
              todayEval.status !== "suci" &&
              todayEval.status !== "prediksi_haid"
                ? ` • Hari ke-${todayEval.dayNumber}`
                : ""}
            </Text>
          </View>

          <Text className="mt-2 text-sm leading-relaxed text-muted">
            {todayEval.worshipNote}
          </Text>

          {todayEval.actionItems.length > 0 ? (
            <View className="mt-3 gap-1.5 rounded-2xl bg-canvas p-3">
              <Text className="text-[11px] font-bold uppercase text-primary-700">
                Panduan Hari Ini
              </Text>
              {todayEval.actionItems.map((item, idx) => (
                <View key={idx} className="flex-row items-start gap-2">
                  <Ionicons
                    name="checkmark-circle"
                    size={15}
                    color="#B8285A"
                    style={{ marginTop: 1 }}
                  />
                  <Text className="flex-1 text-xs leading-relaxed text-ink">
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <View className="mt-4 flex-row gap-3">
            {activeLog ? (
              <View className="flex-1">
                <Button
                  title={
                    activeLog.inputs?.is_nifas
                      ? "Selesai Nifas"
                      : "Selesai Haid"
                  }
                  onPress={handleEndCycle}
                />
              </View>
            ) : (
              <>
                <View className="flex-1">
                  <Button
                    title="Mulai Haid"
                    onPress={() => handleStartCycle(new Date(), false)}
                  />
                </View>
                <View className="flex-1">
                  <Button
                    title="Mode Nifas"
                    variant="outline"
                    onPress={() => handleStartCycle(new Date(), true)}
                  />
                </View>
              </>
            )}
          </View>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 rounded-3xl border border-line bg-surface p-4">
            <Text className="text-xs text-muted">Perkiraan Berikutnya</Text>
            <Text className="mt-1 text-lg font-bold text-ink">
              {nextPeriod
                ? format(nextPeriod, "d MMM yyyy", { locale: localeId })
                : "Belum ada"}
            </Text>
            <Text className="mt-1 text-xs text-muted">
              {nextPeriod ? "Estimasi haid baru" : "Catat di kalender"}
            </Text>
          </View>

          <View className="flex-1 rounded-3xl border border-line bg-surface p-4">
            <Text className="text-xs text-muted">Rata-rata Siklus</Text>
            <Text className="mt-1 text-lg font-bold text-ink">
              {avgCycleLength} hari
            </Text>
            <Text className="mt-1 text-xs text-muted">
              {isEstimated ? "Standar awal" : "Dari riwayat siklus"}
            </Text>
          </View>
        </View>

        <CalendarGrid
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          calendarMap={calendarMap}
        />

        {/* Panel Detail Tanggal Terpilih */}
        <View className="gap-4 rounded-3xl border border-line bg-surface p-5">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-2">
              <Text className="text-base font-bold text-ink">
                {format(selectedDate, "EEEE, d MMMM yyyy", {
                  locale: localeId,
                })}
              </Text>
              <Text className="text-xs font-medium text-primary-700">
                Status: {selectedEval.title}
                {selectedEval.isNaqa ? " (Jeda Bersih / Naqa')" : ""}
              </Text>
            </View>

            {selectedLog ? (
              <Pressable
                onPress={() => handleDeleteLog(selectedLog.id)}
                className="rounded-full bg-primary-50 px-3 py-1.5"
              >
                <Text className="text-xs font-semibold text-primary-700">
                  Hapus Log
                </Text>
              </Pressable>
            ) : null}
          </View>

          <Text className="text-xs leading-relaxed text-muted">
            {selectedEval.worshipNote}
          </Text>

          {selectedLog ? (
            <>
              <View className="gap-2 border-t border-line pt-3">
                <Text className="text-sm font-bold text-ink">
                  Sifat Darah (Tamyiz) & Kondisi
                </Text>

                <Pressable
                  onPress={() =>
                    patchDaily({ clean: !dailyRecord.clean, color: undefined })
                  }
                  className={`self-start rounded-full border px-3.5 py-2 ${
                    dailyRecord.clean
                      ? "border-emerald-600 bg-emerald-50"
                      : "border-line bg-canvas"
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      dailyRecord.clean ? "text-emerald-800" : "text-ink"
                    }`}
                  >
                    Jeda Bersih / Tidak Keluar Darah (Naqa&apos;)
                  </Text>
                </Pressable>

                {!dailyRecord.clean ? (
                  <>
                    <View className="mt-1 flex-row flex-wrap gap-2">
                      {BLOOD_COLORS.map((item) => {
                        const active = dailyRecord.color === item.key;
                        return (
                          <Pressable
                            key={item.key}
                            onPress={() => patchDaily({ color: item.key })}
                            className={`flex-row items-center gap-2 rounded-full border px-3.5 py-2 ${
                              active
                                ? "border-primary-600 bg-primary-50"
                                : "border-line bg-canvas"
                            }`}
                          >
                            <View
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: item.dot }}
                            />
                            <Text
                              className={`text-xs font-medium ${
                                active
                                  ? "font-bold text-primary-700"
                                  : "text-ink"
                              }`}
                            >
                              {item.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <View className="mt-1 flex-row gap-2">
                      <Pressable
                        onPress={() =>
                          patchDaily({ thick: !dailyRecord.thick })
                        }
                        className={`rounded-full border px-3.5 py-2 ${
                          dailyRecord.thick
                            ? "border-primary-600 bg-primary-50"
                            : "border-line bg-canvas"
                        }`}
                      >
                        <Text
                          className={`text-xs font-medium ${
                            dailyRecord.thick
                              ? "font-bold text-primary-700"
                              : "text-ink"
                          }`}
                        >
                          Sifat: Kental
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          patchDaily({ smelly: !dailyRecord.smelly })
                        }
                        className={`rounded-full border px-3.5 py-2 ${
                          dailyRecord.smelly
                            ? "border-primary-600 bg-primary-50"
                            : "border-line bg-canvas"
                        }`}
                      >
                        <Text
                          className={`text-xs font-medium ${
                            dailyRecord.smelly
                              ? "font-bold text-primary-700"
                              : "text-ink"
                          }`}
                        >
                          Sifat: Berbau
                        </Text>
                      </Pressable>
                    </View>
                  </>
                ) : null}
              </View>

              <View className="gap-2 border-t border-line pt-3">
                <Text className="text-sm font-bold text-ink">Gejala</Text>
                <View className="flex-row flex-wrap gap-2">
                  {SYMPTOMS.map((item) => {
                    const active = (dailyRecord.symptoms || []).includes(
                      item.key
                    );
                    return (
                      <Pressable
                        key={item.key}
                        onPress={() => toggleSymptom(item.key)}
                        className={`rounded-full border px-3.5 py-2 ${
                          active
                            ? "border-primary-600 bg-primary-50"
                            : "border-line bg-canvas"
                        }`}
                      >
                        <Text
                          className={`text-xs font-medium ${
                            active
                              ? "font-bold text-primary-700"
                              : "text-ink"
                          }`}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          ) : (
            <View className="gap-2 pt-1">
              {continuableLog ? (
                <View className="gap-2 rounded-2xl border border-primary-200 bg-primary-50 p-3.5">
                  <Text className="text-xs font-bold text-primary-700">
                    Darah Keluar Lagi dalam 15 Hari? (Naqa&apos;)
                  </Text>
                  <Text className="text-xs leading-relaxed text-ink">
                    Siklus terakhirmu dimulai{" "}
                    {format(parseISO(continuableLog.start_date), "d MMM", {
                      locale: localeId,
                    })}
                    . Menurut Mazhab Syafi&apos;i, jika darah keluar lagi masih
                    dalam 15 hari sejak awal haid, hari jeda bersih tetap
                    tersambung sebagai satu siklus haid.
                  </Text>
                  <Button
                    title="Lanjutkan Siklus Sebelumnya"
                    onPress={handleContinueCycle}
                  />
                </View>
              ) : null}

              {!activeLog ? (
                <Button
                  title={`Tandai Mulai Haid (${format(selectedDate, "d MMM", {
                    locale: localeId,
                  })})`}
                  variant="outline"
                  onPress={() => handleStartCycle(selectedDate, false)}
                />
              ) : null}
            </View>
          )}
        </View>
      </View>

      <CycleSettingsModal
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        profile={profile}
        onSave={(payload) => upsertProfile.mutate(payload)}
        isSaving={upsertProfile.isPending}
        onOpenGlossary={() => setGlossaryOpen(true)}
      />

      <FiqhGlossaryModal
        visible={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
      />
    </Screen>
  );
}
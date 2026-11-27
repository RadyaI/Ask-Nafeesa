import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Button } from "@/components/button";
import {
  CycleCategory,
  CycleProfile,
  MutahayyirahSubtype,
} from "./types";

interface CycleSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  profile: CycleProfile | null;
  onSave: (payload: Omit<CycleProfile, "user_id">) => void;
  isSaving?: boolean;
}

const CATEGORIES: {
  key: CycleCategory;
  label: string;
  desc: string;
}[] = [
  {
    key: "mutadah",
    label: "Mu'tadah (Terbiasa)",
    desc: "Sudah pernah mengalami haid dan suci sebelumnya.",
  },
  {
    key: "mubtadaah",
    label: "Mubtada'ah (Pemula)",
    desc: "Baru pertama kali mengalami haid.",
  },
  {
    key: "mutahayyirah",
    label: "Mutahayyirah (Lupa Kebiasaan)",
    desc: "Lupa kebiasaan lama/tanggal haid & darah sulit dibedakan.",
  },
];

const SUBTYPES: {
  key: MutahayyirahSubtype;
  label: string;
  desc: string;
}[] = [
  {
    key: "mutlaqah",
    label: "Mutlaqah (Lupa Total)",
    desc: "Lupa tanggal mulai maupun jumlah hari kebiasaan.",
  },
  {
    key: "dzakirah_waqt",
    label: "Ingat Tanggal Mulai, Lupa Durasi",
    desc: "Dzakirah lil Waqt Nasiyah lil Adad.",
  },
  {
    key: "dzakirah_adad",
    label: "Ingat Durasi & Rentang, Lupa Tanggal",
    desc: "Dzakirah lil Adad Nasiyah lil Waqt.",
  },
];

export function CycleSettingsModal({
  visible,
  onClose,
  profile,
  onSave,
  isSaving,
}: CycleSettingsModalProps) {
  const [category, setCategory] = useState<CycleCategory>("mutadah");
  const [haidDays, setHaidDays] = useState("7");
  const [suciDays, setSuciDays] = useState("21");
  const [subtype, setSubtype] = useState<MutahayyirahSubtype>("mutlaqah");
  const [rememberedStart, setRememberedStart] = useState("8");
  const [rememberedAdad, setRememberedAdad] = useState("6");
  const [rangeStart, setRangeStart] = useState("1");
  const [rangeEnd, setRangeEnd] = useState("10");

  useEffect(() => {
    if (!profile) return;
    setCategory(profile.category || "mutadah");
    setHaidDays(String(profile.typical_haid_days || 7));
    setSuciDays(String(profile.typical_suci_days || 21));
    if (profile.settings?.mutahayyirah_subtype) {
      setSubtype(profile.settings.mutahayyirah_subtype);
    }
    if (profile.settings?.remembered_start_day) {
      setRememberedStart(String(profile.settings.remembered_start_day));
    }
    if (profile.settings?.remembered_haid_days) {
      setRememberedAdad(String(profile.settings.remembered_haid_days));
    }
    if (profile.settings?.range_start_day) {
      setRangeStart(String(profile.settings.range_start_day));
    }
    if (profile.settings?.range_end_day) {
      setRangeEnd(String(profile.settings.range_end_day));
    }
  }, [profile, visible]);

  const handleSave = () => {
    const parsedHaid = Math.min(15, Math.max(1, Number(haidDays) || 7));
    const parsedSuci = Math.max(15, Number(suciDays) || 21);

    onSave({
      category,
      typical_haid_days: parsedHaid,
      typical_suci_days: parsedSuci,
      madzhab: "syafii",
      settings: {
        mutahayyirah_subtype: subtype,
        remembered_start_day: Math.min(30, Math.max(1, Number(rememberedStart) || 1)),
        remembered_haid_days: Math.min(15, Math.max(1, Number(rememberedAdad) || 6)),
        range_start_day: Math.min(30, Math.max(1, Number(rangeStart) || 1)),
        range_end_day: Math.min(30, Math.max(1, Number(rangeEnd) || 10)),
      },
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/40">
        <View className="max-h-[88%] rounded-t-3xl bg-canvas px-5 pb-8 pt-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-bold text-ink">
              Pengaturan Siklus (Mazhab Syafi&apos;i)
            </Text>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-surface"
            >
              <Ionicons name="close" size={18} color="#2A1F24" />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="gap-4 pb-6">
              <View className="gap-2">
                <Text className="text-xs font-semibold uppercase text-muted">
                  Kategori Pengguna
                </Text>
                {CATEGORIES.map((item) => {
                  const active = category === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setCategory(item.key)}
                      className={`rounded-2xl border p-3.5 ${
                        active
                          ? "border-primary-600 bg-primary-50"
                          : "border-line bg-surface"
                      }`}
                    >
                      <Text
                        className={`text-sm font-bold ${
                          active ? "text-primary-700" : "text-ink"
                        }`}
                      >
                        {item.label}
                      </Text>
                      <Text className="mt-0.5 text-xs text-muted">
                        {item.desc}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {category !== "mutahayyirah" ? (
                <View className="flex-row gap-3">
                  <View className="flex-1 gap-1.5">
                    <Text className="text-xs font-medium text-muted">
                      Kebiasaan Haid (1-15 hari)
                    </Text>
                    <TextInput
                      value={haidDays}
                      onChangeText={setHaidDays}
                      keyboardType="number-pad"
                      className="rounded-2xl border border-line bg-surface px-4 py-3 text-base font-semibold text-ink"
                    />
                  </View>
                  <View className="flex-1 gap-1.5">
                    <Text className="text-xs font-medium text-muted">
                      Kebiasaan Suci (min 15)
                    </Text>
                    <TextInput
                      value={suciDays}
                      onChangeText={setSuciDays}
                      keyboardType="number-pad"
                      className="rounded-2xl border border-line bg-surface px-4 py-3 text-base font-semibold text-ink"
                    />
                  </View>
                </View>
              ) : (
                <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
                  <Text className="text-xs font-semibold uppercase text-muted">
                    Detail Kasus Mutahayyirah
                  </Text>
                  {SUBTYPES.map((sub) => {
                    const active = subtype === sub.key;
                    return (
                      <Pressable
                        key={sub.key}
                        onPress={() => setSubtype(sub.key)}
                        className={`rounded-xl border p-3 ${
                          active
                            ? "border-primary-600 bg-primary-50"
                            : "border-line bg-canvas"
                        }`}
                      >
                        <Text
                          className={`text-sm font-semibold ${
                            active ? "text-primary-700" : "text-ink"
                          }`}
                        >
                          {sub.label}
                        </Text>
                        <Text className="mt-0.5 text-xs text-muted">
                          {sub.desc}
                        </Text>
                      </Pressable>
                    );
                  })}

                  {subtype === "dzakirah_waqt" ? (
                    <View className="gap-1.5">
                      <Text className="text-xs font-medium text-muted">
                        Tanggal Mulai yang Diingat (1 - 30)
                      </Text>
                      <TextInput
                        value={rememberedStart}
                        onChangeText={setRememberedStart}
                        keyboardType="number-pad"
                        className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm font-semibold text-ink"
                      />
                    </View>
                  ) : null}

                  {subtype === "dzakirah_adad" ? (
                    <View className="gap-2">
                      <View className="gap-1">
                        <Text className="text-xs font-medium text-muted">
                          Durasi Kebiasaan Haid (hari)
                        </Text>
                        <TextInput
                          value={rememberedAdad}
                          onChangeText={setRememberedAdad}
                          keyboardType="number-pad"
                          className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm font-semibold text-ink"
                        />
                      </View>
                      <View className="flex-row gap-2">
                        <View className="flex-1 gap-1">
                          <Text className="text-xs font-medium text-muted">
                            Dari Tanggal
                          </Text>
                          <TextInput
                            value={rangeStart}
                            onChangeText={setRangeStart}
                            keyboardType="number-pad"
                            className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm font-semibold text-ink"
                          />
                        </View>
                        <View className="flex-1 gap-1">
                          <Text className="text-xs font-medium text-muted">
                            Sampai Tanggal
                          </Text>
                          <TextInput
                            value={rangeEnd}
                            onChangeText={setRangeEnd}
                            keyboardType="number-pad"
                            className="rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm font-semibold text-ink"
                          />
                        </View>
                      </View>
                    </View>
                  ) : null}
                </View>
              )}

              <Button
                title={isSaving ? "Menyimpan..." : "Simpan Pengaturan"}
                onPress={handleSave}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
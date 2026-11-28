import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { FIQH_GLOSSARY } from "./fiqh-glossary";

interface FiqhGlossaryModalProps {
  visible: boolean;
  onClose: () => void;
}

export function FiqhGlossaryModal({
  visible,
  onClose,
}: FiqhGlossaryModalProps) {
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>("haid");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FIQH_GLOSSARY;
    return FIQH_GLOSSARY.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.shortSummary.toLowerCase().includes(q) ||
        item.fullExplanation.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/40">
        <View className="max-h-[88%] rounded-t-3xl bg-canvas px-5 pb-8 pt-5">
          <View className="mb-3 flex-row items-center justify-between">
            <View>
              <Text className="text-lg font-bold text-ink">
                Kamus Fiqih Haid & Nifas
              </Text>
              <Text className="text-xs text-muted">
                Panduan ringkas sesuai Mazhab Syafi&apos;i
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-surface"
            >
              <Ionicons name="close" size={18} color="#2A1F24" />
            </Pressable>
          </View>

          <View className="mb-4 flex-row items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5">
            <Ionicons name="search-outline" size={16} color="#8C7B75" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Cari istilah (misal: Istihadhah, Naqa', Tamyiz)..."
              placeholderTextColor="#8C7B75"
              className="flex-1 text-sm text-ink"
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={16} color="#8C7B75" />
              </Pressable>
            ) : null}
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="gap-2.5 pb-6">
              {filtered.map((item) => {
                const isOpen = expandedId === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setExpandedId(isOpen ? null : item.id)}
                    className="rounded-2xl border border-line bg-surface p-4"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1 pr-2">
                        <Text className="text-sm font-bold text-ink">
                          {item.term}
                        </Text>
                        <Text className="mt-0.5 text-xs text-muted">
                          {item.shortSummary}
                        </Text>
                      </View>
                      <Ionicons
                        name={isOpen ? "chevron-up" : "chevron-down"}
                        size={18}
                        color="#B8285A"
                      />
                    </View>

                    {isOpen ? (
                      <View className="mt-3 gap-2.5 border-t border-line pt-3">
                        <Text className="text-xs leading-relaxed text-ink">
                          {item.fullExplanation}
                        </Text>
                        <View className="rounded-xl bg-primary-50 p-3">
                          <Text className="text-[11px] font-bold uppercase text-primary-700">
                            Hukum Ibadah
                          </Text>
                          <Text className="mt-1 text-xs leading-relaxed text-ink">
                            {item.worshipRule}
                          </Text>
                        </View>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}

              {filtered.length === 0 ? (
                <Text className="py-8 text-center text-sm text-muted">
                  Istilah tidak ditemukan.
                </Text>
              ) : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
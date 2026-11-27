import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  computeBuddyStats,
  formatCooldown,
  getMoodMessage,
} from "./buddy-logic";
import {
  BUDDY_COLORS,
  MOOD_DOT_COLORS,
  PET_XP_GAIN,
  SNACK_ITEMS,
} from "./constants";
import { MochiSvg } from "./mochi-svg";
import type { SnackItem } from "./types";
import { useBuddy } from "./use-buddy";

interface BuddyModalProps {
  visible: boolean;
  onClose: () => void;
}

export function BuddyModal({ visible, onClose }: BuddyModalProps) {
  const insets = useSafeAreaInsets();
  const {
    buddy,
    isLoading,
    points,
    feedBuddy,
    isFeeding,
    petBuddy,
    isPetting,
    renameBuddy,
    isRenaming,
    refetch,
  } = useBuddy();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reactionTrigger, setReactionTrigger] = useState(0);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [activeSnackId, setActiveSnackId] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setIsEditingName(false);
      setErrorMessage(null);
      return;
    }

    setNowMs(Date.now());
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 60 * 1000);

    return () => {
      clearInterval(interval);
    };
  }, [visible]);

  useEffect(() => {
    if (!feedbackMessage) {
      return;
    }
    const timer = setTimeout(() => {
      setFeedbackMessage(null);
    }, 3500);
    return () => {
      clearTimeout(timer);
    };
  }, [feedbackMessage]);

  const stats = useMemo(() => {
    if (!buddy) {
      return null;
    }
    return computeBuddyStats(buddy, nowMs);
  }, [buddy, nowMs]);

  const handleStartRename = () => {
    if (!buddy) {
      return;
    }
    setNameDraft(buddy.name);
    setErrorMessage(null);
    setIsEditingName(true);
  };

  const handleSaveRename = async () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) {
      setErrorMessage("Nama panggilan tidak boleh kosong.");
      return;
    }

    try {
      setErrorMessage(null);
      await renameBuddy(trimmed);
      setIsEditingName(false);
      setFeedbackMessage(`Nama panggilan diubah menjadi ${trimmed}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal mengganti nama."
      );
    }
  };

  const handlePet = async () => {
    if (!stats?.canPet || isPetting) {
      return;
    }

    try {
      setErrorMessage(null);
      await petBuddy();
      setNowMs(Date.now());
      setReactionTrigger((prev) => prev + 1);
      setFeedbackMessage(
        `${buddy?.name ?? "Mochi"} senang banget dielus! +${PET_XP_GAIN} XP`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal mengelus Mochi."
      );
    }
  };

  const handleFeed = async (snack: SnackItem) => {
    if (isFeeding || points < snack.cost) {
      return;
    }

    try {
      setErrorMessage(null);
      setActiveSnackId(snack.id);
      await feedBuddy(snack.id);
      setNowMs(Date.now());
      setReactionTrigger((prev) => prev + 1);
      setFeedbackMessage(
        `${buddy?.name ?? "Mochi"} menyukai ${snack.name}! +${snack.hungerGain} Kenyang, +${snack.xpGain} XP`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal memberi camilan."
      );
    } finally {
      setActiveSnackId(null);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-end bg-ink/40"
      >
        <Pressable className="flex-1" onPress={onClose} />

        <View
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          className="max-h-[88%] rounded-t-[32px] border-t border-line bg-canvas px-5 pt-3"
        >
          <View className="mb-3 items-center">
            <View className="h-1.5 w-12 rounded-full bg-line" />
          </View>

          <View className="mb-4 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              {isEditingName ? (
                <View className="flex-row items-center gap-2">
                  <TextInput
                    value={nameDraft}
                    onChangeText={setNameDraft}
                    maxLength={20}
                    autoFocus
                    placeholder="Nama panggilan..."
                    placeholderTextColor={BUDDY_COLORS.muted}
                    className="flex-1 rounded-xl border border-sakura-300 bg-surface px-3 py-2 text-sm font-semibold text-ink"
                  />
                  <Pressable
                    onPress={handleSaveRename}
                    disabled={isRenaming}
                    className="h-9 w-9 items-center justify-center rounded-xl bg-primary-600"
                  >
                    {isRenaming ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() => setIsEditingName(false)}
                    disabled={isRenaming}
                    className="h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface"
                  >
                    <Ionicons
                      name="close"
                      size={18}
                      color={BUDDY_COLORS.muted}
                    />
                  </Pressable>
                </View>
              ) : (
                <View className="flex-row items-center gap-2">
                  <Text className="text-xl font-bold text-ink" numberOfLines={1}>
                    {buddy?.name ?? "Mochi"}
                  </Text>
                  {buddy && (
                    <Pressable
                      onPress={handleStartRename}
                      hitSlop={8}
                      className="rounded-full bg-sakura-100 p-1.5"
                    >
                      <Ionicons
                        name="pencil-outline"
                        size={14}
                        color={BUDDY_COLORS.primary600}
                      />
                    </Pressable>
                  )}
                </View>
              )}

              {stats && (
                <View className="mt-1 flex-row items-center gap-2">
                  <View className="rounded-full bg-sakura-200 px-2.5 py-0.5">
                    <Text className="text-xs font-semibold text-primary-700">
                      {stats.stageLabel}
                    </Text>
                  </View>
                  <Text className="text-xs font-medium text-muted">
                    Level {stats.level}
                  </Text>
                </View>
              )}
            </View>

            <View className="flex-row items-center gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full border border-sakura-300 bg-primary-50 px-3 py-1.5">
                <Ionicons
                  name="sparkles"
                  size={14}
                  color={BUDDY_COLORS.primary600}
                />
                <Text className="text-xs font-bold text-primary-700">
                  {points} Poin
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-full border border-line bg-surface"
              >
                <Ionicons name="close" size={18} color={BUDDY_COLORS.ink} />
              </Pressable>
            </View>
          </View>

          {isLoading || !buddy || !stats ? (
            <View className="items-center justify-center py-16">
              <ActivityIndicator size="large" color={BUDDY_COLORS.primary500} />
              <Text className="mt-3 text-sm text-muted">
                Memanggil Mochi Sakura...
              </Text>
              {!isLoading && !buddy && (
                <Pressable
                  onPress={() => void refetch()}
                  className="mt-4 rounded-xl bg-primary-600 px-4 py-2"
                >
                  <Text className="text-xs font-semibold text-white">
                    Coba Lagi
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 12 }}
            >
              {errorMessage && (
                <View className="mb-3 flex-row items-center gap-2 rounded-2xl border border-primary-200 bg-primary-50 px-3.5 py-2.5">
                  <Ionicons
                    name="alert-circle-outline"
                    size={16}
                    color={BUDDY_COLORS.primary600}
                  />
                  <Text className="flex-1 text-xs font-medium text-primary-700">
                    {errorMessage}
                  </Text>
                </View>
              )}

              <View className="mb-4 items-center rounded-3xl border border-line bg-surface px-4 pb-5 pt-4">
                <View className="mb-2 flex-row items-center gap-1.5 rounded-full bg-sakura-100 px-3 py-1">
                  <View
                    style={{ backgroundColor: MOOD_DOT_COLORS[stats.mood] }}
                    className="h-2 w-2 rounded-full"
                  />
                  <Text className="text-xs font-semibold text-ink">
                    {stats.moodLabel}
                  </Text>
                </View>

                <MochiSvg
                  stage={stats.stage}
                  mood={stats.mood}
                  size={156}
                  reactionTrigger={reactionTrigger}
                />

                <Text className="mt-1 text-center text-xs leading-5 text-muted">
                  {feedbackMessage ?? getMoodMessage(stats.mood, buddy.name)}
                </Text>

                <View className="mt-4 w-full gap-3">
                  <View>
                    <View className="mb-1 flex-row items-center justify-between">
                      <Text className="text-xs font-semibold text-ink">
                        Kenyang
                      </Text>
                      <Text className="text-xs font-medium text-muted">
                        {stats.effectiveHunger}%
                      </Text>
                    </View>
                    <View className="h-2.5 w-full overflow-hidden rounded-full bg-sakura-100">
                      <View
                        style={{
                          width: `${stats.effectiveHunger}%`,
                          backgroundColor: MOOD_DOT_COLORS[stats.mood],
                        }}
                        className="h-full rounded-full"
                      />
                    </View>
                  </View>

                  <View>
                    <View className="mb-1 flex-row items-center justify-between">
                      <Text className="text-xs font-semibold text-ink">
                        XP Evolusi
                      </Text>
                      <Text className="text-xs font-medium text-muted">
                        {stats.currentLevelXp} / {stats.nextLevelXp} XP
                      </Text>
                    </View>
                    <View className="h-2.5 w-full overflow-hidden rounded-full bg-sakura-100">
                      <View
                        style={{
                          width: `${Math.round(stats.levelProgress * 100)}%`,
                          backgroundColor: BUDDY_COLORS.primary500,
                        }}
                        className="h-full rounded-full"
                      />
                    </View>
                  </View>
                </View>
              </View>

              <Pressable
                onPress={handlePet}
                disabled={!stats.canPet || isPetting}
                className={`mb-5 flex-row items-center justify-between rounded-2xl border px-4 py-3.5 ${
                  stats.canPet
                    ? "border-sakura-300 bg-sakura-100 active:opacity-80"
                    : "border-line bg-surface opacity-70"
                }`}
              >
                <View className="flex-row items-center gap-3">
                  <View
                    className={`h-10 w-10 items-center justify-center rounded-full ${
                      stats.canPet ? "bg-surface" : "bg-sakura-50"
                    }`}
                  >
                    <Ionicons
                      name="hand-left-outline"
                      size={20}
                      color={
                        stats.canPet
                          ? BUDDY_COLORS.primary600
                          : BUDDY_COLORS.muted
                      }
                    />
                  </View>
                  <View>
                    <Text className="text-sm font-bold text-ink">
                      Elus {buddy.name}
                    </Text>
                    <Text className="text-xs text-muted">
                      {stats.canPet
                        ? `Gratis · Tambah +${PET_XP_GAIN} XP & bikin bahagia`
                        : `Istirahat · ${formatCooldown(stats.petCooldownRemainingMs)}`}
                    </Text>
                  </View>
                </View>

                {isPetting ? (
                  <ActivityIndicator
                    size="small"
                    color={BUDDY_COLORS.primary600}
                  />
                ) : (
                  <View
                    className={`rounded-full px-3 py-1 ${
                      stats.canPet ? "bg-primary-600" : "bg-sakura-100"
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        stats.canPet ? "text-white" : "text-muted"
                      }`}
                    >
                      {stats.canPet ? "Elus" : "Tunggu"}
                    </Text>
                  </View>
                )}
              </Pressable>

              <View className="mb-2.5 flex-row items-center justify-between">
                <Text className="text-sm font-bold text-ink">
                  Camilan Poin Ibadah
                </Text>
                <Text className="text-xs text-muted">
                  Didapat dari absen sholat
                </Text>
              </View>

              <View className="gap-2.5">
                {SNACK_ITEMS.map((snack) => {
                  const canAfford = points >= snack.cost;
                  const isThisFeeding = isFeeding && activeSnackId === snack.id;

                  return (
                    <View
                      key={snack.id}
                      className="flex-row items-center justify-between rounded-2xl border border-line bg-surface p-3.5"
                    >
                      <View className="mr-3 flex-1 flex-row items-center gap-3">
                        <View className="h-11 w-11 items-center justify-center rounded-2xl bg-sakura-100">
                          <Ionicons
                            name={snack.icon}
                            size={20}
                            color={BUDDY_COLORS.primary600}
                          />
                        </View>
                        <View className="flex-1">
                          <Text className="text-sm font-bold text-ink">
                            {snack.name}
                          </Text>
                          <Text
                            className="mt-0.5 text-xs text-muted"
                            numberOfLines={2}
                          >
                            {snack.description}
                          </Text>
                          <View className="mt-1.5 flex-row items-center gap-2">
                            <Text className="text-[11px] font-semibold text-primary-600">
                              +{snack.hungerGain} Kenyang
                            </Text>
                            <Text className="text-[11px] text-line">•</Text>
                            <Text className="text-[11px] font-semibold text-primary-500">
                              +{snack.xpGain} XP
                            </Text>
                          </View>
                        </View>
                      </View>

                      <Pressable
                        onPress={() => void handleFeed(snack)}
                        disabled={!canAfford || isFeeding}
                        className={`min-w-[82px] items-center justify-center rounded-xl px-3 py-2.5 ${
                          canAfford
                            ? "bg-primary-600 active:opacity-85"
                            : "bg-sakura-100"
                        }`}
                      >
                        {isThisFeeding ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text
                            className={`text-xs font-bold ${
                              canAfford ? "text-white" : "text-muted"
                            }`}
                          >
                            {snack.cost} Poin
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
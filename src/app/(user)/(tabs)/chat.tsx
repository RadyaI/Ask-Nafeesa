import { Ionicons } from "@expo/vector-icons";
import { formatDistanceToNow, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  View,
} from "react-native";
import { Button } from "@/components/button";
import { SakuraAccent } from "@/components/sakura-accent";
import { Screen } from "@/components/screen";
import { ChatRoomModal } from "@/features/chat/chat-room-modal";
import type { Conversation, ConversationStatus } from "@/features/chat/types";
import { useChatActions, useUserConversations } from "@/features/chat/use-chat";

const QUICK_TOPICS = [
  "Tanya Hukum Haid & Istihadhah",
  "Curhat & Ketenangan Hati",
  "Tips Istiqomah Ibadah",
];

const BADGE_STYLE: Record<
  ConversationStatus,
  { label: string; bg: string; text: string }
> = {
  ai: { label: "Nafeesa AI", bg: "bg-sakura-100", text: "text-primary-700" },
  escalated: {
    label: "Menunggu Admin",
    bg: "bg-amber-100",
    text: "text-amber-800",
  },
  answered: {
    label: "Dijawab Admin",
    bg: "bg-emerald-100",
    text: "text-emerald-800",
  },
  closed: { label: "Selesai", bg: "bg-zinc-200", text: "text-zinc-700" },
};

export default function UserChatScreen() {
  const { data: conversations = [], isLoading } = useUserConversations();
  const { createConversation, deleteConversation } = useChatActions();
  const [activeConversation, setActiveConversation] =
    useState<Conversation | null>(null);

  const handleStartNew = async (topic?: string) => {
    try {
      const created = await createConversation.mutateAsync(topic);
      setActiveConversation(created);
    } catch (err: any) {
      Alert.alert(
        "Gagal memulai chat",
        err?.message || "Tidak dapat membuat sesi konsultasi."
      );
    }
  };

  const handleDelete = (item: Conversation) => {
    Alert.alert(
      "Hapus Percakapan?",
      `Riwayat "${item.title || "Konsultasi"}" akan dihapus permanen dan tidak bisa dikembalikan.`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteConversation.mutateAsync(item.id);
              if (activeConversation?.id === item.id) {
                setActiveConversation(null);
              }
            } catch (err: any) {
              Alert.alert(
                "Gagal menghapus",
                err?.message || "Tidak dapat menghapus percakapan."
              );
            }
          },
        },
      ]
    );
  };

  return (
    <Screen scroll>
      <View className="gap-5 py-6">
        <View className="relative overflow-hidden rounded-3xl border border-line bg-sakura-100 p-5">
          <SakuraAccent />
          <View className="flex-row items-center gap-1.5">
            <Ionicons name="sparkles" size={14} color="#B8285A" />
            <Text className="text-xs font-bold uppercase tracking-wider text-primary-700">
              Ruang Konsultasi
            </Text>
          </View>
          <Text className="mt-1 text-2xl font-bold text-ink">
            Tanya Nafeesa
          </Text>
          <Text className="mt-1 text-xs leading-relaxed text-muted">
            Ruang aman untuk bertanya seputar fiqih wanita, ibadah, maupun berbagi cerita. Bisa diteruskan ke Konselor Admin kapan saja.
          </Text>

          <View className="mt-4">
            <Button
              title="Mulai Konsultasi Baru"
              onPress={() => handleStartNew()}
              loading={createConversation.isPending}
            />
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-xs font-bold uppercase tracking-wider text-muted">
            Topik Cepat
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {QUICK_TOPICS.map((topic) => (
              <Pressable
                key={topic}
                onPress={() => handleStartNew(topic)}
                className="rounded-full border border-line bg-surface px-3.5 py-2"
              >
                <Text className="text-xs font-semibold text-ink">{topic}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="gap-3">
          <Text className="text-base font-bold text-ink">
            Riwayat Konsultasi
          </Text>

          {isLoading ? (
            <View className="h-36 items-center justify-center">
              <ActivityIndicator color="#B8285A" />
            </View>
          ) : conversations.length === 0 ? (
            <View className="items-center gap-2 rounded-3xl border border-line bg-surface p-8">
              <Ionicons name="chatbubbles-outline" size={32} color="#DA417D" />
              <Text className="text-base font-bold text-ink">
                Belum ada percakapan
              </Text>
              <Text className="text-center text-xs text-muted">
                Klik tombol Mulai Konsultasi Baru atau pilih topik cepat di atas untuk mulai mengobrol.
              </Text>
            </View>
          ) : (
            conversations.map((item) => {
              const badge = BADGE_STYLE[item.status];
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setActiveConversation(item)}
                  className="gap-2.5 rounded-3xl border border-line bg-surface p-4"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className={`rounded-full px-2.5 py-0.5 ${badge.bg}`}>
                      <Text className={`text-[11px] font-bold ${badge.text}`}>
                        {badge.label}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-2">
                      <Text className="text-[11px] text-muted">
                        {formatDistanceToNow(parseISO(item.last_message_at), {
                          addSuffix: true,
                          locale: localeId,
                        })}
                      </Text>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          handleDelete(item);
                        }}
                        hitSlop={8}
                        className="h-7 w-7 items-center justify-center rounded-full bg-canvas"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={14}
                          color="#B8285A"
                        />
                      </Pressable>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between gap-2">
                    <Text
                      className="flex-1 text-base font-bold text-ink"
                      numberOfLines={1}
                    >
                      {item.title || "Konsultasi"}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#7E6B73"
                    />
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </View>

      <ChatRoomModal
        conversation={activeConversation}
        onClose={() => setActiveConversation(null)}
      />
    </Screen>
  );
}
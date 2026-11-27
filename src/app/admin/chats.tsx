import { Ionicons } from "@expo/vector-icons";
import { formatDistanceToNow, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import { SakuraAccent } from "@/components/sakura-accent";
import { Screen } from "@/components/screen";
import { ChatRoomModal } from "@/features/chat/chat-room-modal";
import type { Conversation, ConversationStatus } from "@/features/chat/types";
import { useAdminConversations } from "@/features/chat/use-chat";

type FilterTab = "escalated" | "all" | "answered" | "closed";

const BADGE_STYLE: Record<
  ConversationStatus,
  { label: string; bg: string; text: string }
> = {
  ai: { label: "Chat AI", bg: "bg-sakura-100", text: "text-primary-700" },
  escalated: {
    label: "Perlu Balasan",
    bg: "bg-amber-100",
    text: "text-amber-800",
  },
  answered: {
    label: "Terjawab",
    bg: "bg-emerald-100",
    text: "text-emerald-800",
  },
  closed: { label: "Selesai", bg: "bg-zinc-200", text: "text-zinc-700" },
};

export default function AdminChatsScreen() {
  const { data: conversations = [], isLoading } = useAdminConversations();
  const [filter, setFilter] = useState<FilterTab>("escalated");
  const [selectedChat, setSelectedChat] = useState<Conversation | null>(null);

  const escalatedCount = useMemo(
    () => conversations.filter((c) => c.status === "escalated").length,
    [conversations]
  );

  const filteredList = useMemo(() => {
    if (filter === "all") return conversations;
    return conversations.filter((c) => c.status === filter);
  }, [conversations, filter]);

  return (
    <Screen scroll>
      <View className="gap-5 py-6">
        <View className="relative overflow-hidden rounded-3xl border border-line bg-sakura-100 p-5">
          <SakuraAccent />
          <Text className="text-xs font-bold uppercase tracking-wider text-primary-700">
            Mode Admin
          </Text>
          <Text className="mt-1 text-2xl font-bold text-ink">
            Konsultasi Masuk
          </Text>
          <Text className="mt-1 text-xs leading-relaxed text-muted">
            {escalatedCount} menunggu balasan admin • {conversations.length} total percakapan
          </Text>
        </View>

        <View className="flex-row flex-wrap gap-2">
          {(
            [
              { key: "escalated", label: `Perlu Balasan (${escalatedCount})` },
              { key: "all", label: `Semua (${conversations.length})` },
              { key: "answered", label: "Terjawab" },
              { key: "closed", label: "Selesai" },
            ] as { key: FilterTab; label: string }[]
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setFilter(tab.key)}
                className={`rounded-full border px-3.5 py-2 ${
                  active
                    ? "border-primary-600 bg-primary-600"
                    : "border-line bg-surface"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active ? "text-white" : "text-ink"
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <View className="h-40 items-center justify-center">
            <ActivityIndicator color="#B8285A" />
          </View>
        ) : filteredList.length === 0 ? (
          <View className="items-center gap-2 rounded-3xl border border-line bg-surface p-8">
            <Ionicons name="chatbubble-ellipses-outline" size={32} color="#DA417D" />
            <Text className="text-base font-bold text-ink">
              Tidak ada konsultasi di tab ini
            </Text>
            <Text className="text-center text-xs text-muted">
              Percakapan yang diteruskan pengguna ke admin akan muncul otomatis di sini.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {filteredList.map((item) => {
              const badge = BADGE_STYLE[item.status];
              const userName = item.profiles?.full_name || "Pengguna";
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedChat(item)}
                  className="gap-2.5 rounded-3xl border border-line bg-surface p-4"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2">
                      <View className={`rounded-full px-2.5 py-0.5 ${badge.bg}`}>
                        <Text className={`text-[11px] font-bold ${badge.text}`}>
                          {badge.label}
                        </Text>
                      </View>
                      <Text className="text-xs font-bold text-primary-700">
                        {userName}
                      </Text>
                    </View>
                    <Text className="text-[11px] text-muted">
                      {formatDistanceToNow(parseISO(item.last_message_at), {
                        addSuffix: true,
                        locale: localeId,
                      })}
                    </Text>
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
            })}
          </View>
        )}
      </View>

      <ChatRoomModal
        conversation={selectedChat}
        isAdmin
        onClose={() => setSelectedChat(null)}
      />
    </Screen>
  );
}
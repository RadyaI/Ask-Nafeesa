import { Ionicons } from "@expo/vector-icons";
import { format, parseISO } from "date-fns";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MarkdownText } from "./markdown-text";
import type { ChatMessage, Conversation, ConversationStatus } from "./types";
import { useChatActions, useConversationMessages } from "./use-chat";

interface ChatRoomModalProps {
  conversation: Conversation | null;
  isAdmin?: boolean;
  onClose: () => void;
}

const STATUS_META: Record<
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
  closed: { label: "Sesi Selesai", bg: "bg-zinc-200", text: "text-zinc-700" },
};

export function ChatRoomModal({
  conversation,
  isAdmin = false,
  onClose,
}: ChatRoomModalProps) {
  const [inputText, setInputText] = useState("");
  const [localStatus, setLocalStatus] = useState<ConversationStatus>("ai");
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const { data: messages = [], isLoading } = useConversationMessages(
    conversation?.id ?? null
  );
  const {
    sendUserMessage,
    escalateToAdmin,
    sendAdminReply,
    updateConversationStatus,
    deleteConversation,
  } = useChatActions();

  useEffect(() => {
    if (conversation) {
      setLocalStatus(conversation.status);
      setInputText("");
    }
  }, [conversation]);

  if (!conversation) return null;

  const isSending = sendUserMessage.isPending || sendAdminReply.isPending;
  const isClosed = localStatus === "closed";
  const statusInfo = STATUS_META[localStatus];

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || isSending || isClosed) return;

    setInputText("");
    try {
      if (isAdmin) {
        await sendAdminReply.mutateAsync({
          conversationId: conversation.id,
          content: text,
        });
        setLocalStatus("answered");
      } else {
        await sendUserMessage.mutateAsync({
          conversation: { ...conversation, status: localStatus },
          content: text,
          previousMessages: messages,
        });
      }
    } catch (err: any) {
      setInputText(text);
      Alert.alert(
        "Gagal mengirim",
        err?.message || "Periksa koneksi internetmu lalu coba lagi."
      );
    }
  };

  const handleEscalate = () => {
    Alert.alert(
      "Teruskan ke Admin?",
      "Percakapan ini akan dialihkan ke Konselor / Admin agar dijawab langsung. Mode balasan otomatis AI akan dijeda.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Ya, Tanya Admin",
          onPress: async () => {
            try {
              await escalateToAdmin.mutateAsync(conversation.id);
              setLocalStatus("escalated");
            } catch (err: any) {
              Alert.alert("Gagal meneruskan", err?.message || "Coba lagi.");
            }
          },
        },
      ]
    );
  };

  const handleCloseSession = () => {
    Alert.alert(
      "Tutup Sesi Konsultasi?",
      "Pengguna tidak dapat mengirim pesan baru setelah sesi ditutup.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Tutup Sesi",
          style: "destructive",
          onPress: async () => {
            try {
              await updateConversationStatus.mutateAsync({
                conversationId: conversation.id,
                status: "closed",
              });
              setLocalStatus("closed");
            } catch (err: any) {
              Alert.alert("Gagal menutup sesi", err?.message || "Coba lagi.");
            }
          },
        },
      ]
    );
  };

  const handleDeleteRoom = () => {
    Alert.alert(
      "Hapus Percakapan?",
      "Seluruh pesan di sesi ini akan dihapus permanen.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteConversation.mutateAsync(conversation.id);
              onClose();
            } catch (err: any) {
              Alert.alert("Gagal menghapus", err?.message || "Coba lagi.");
            }
          },
        },
      ]
    );
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMe = isAdmin
      ? item.sender_type === "admin"
      : item.sender_type === "user";

    const suggestEscalate =
      !isAdmin &&
      localStatus === "ai" &&
      item.sender_type === "ai" &&
      (item.content.includes("[[ESCALATE]]") ||
        item.content.toLowerCase().includes("tanya admin"));

    const senderLabel =
      item.sender_type === "ai"
        ? "Nafeesa AI"
        : item.sender_type === "admin"
          ? isAdmin
            ? "Kamu (Admin)"
            : "Konselor / Admin"
          : isAdmin
            ? conversation.profiles?.full_name || "Pengguna"
            : "Kamu";

    return (
      <View
        className={`mb-3.5 max-w-[86%] ${isMe ? "self-end items-end" : "self-start items-start"}`}
      >
        <View className="mb-1 flex-row items-center gap-1 px-1">
          {item.sender_type === "ai" ? (
            <Ionicons name="sparkles" size={11} color="#B8285A" />
          ) : item.sender_type === "admin" ? (
            <Ionicons name="shield-checkmark" size={11} color="#059669" />
          ) : null}
          <Text className="text-[11px] font-semibold text-muted">
            {senderLabel} • {format(parseISO(item.created_at), "HH:mm")}
          </Text>
        </View>

        <View
          className={`rounded-3xl px-4 py-3 ${
            isMe
              ? "rounded-br-md bg-primary-600"
              : item.sender_type === "admin"
                ? "rounded-bl-md border border-emerald-200 bg-emerald-50"
                : "rounded-bl-md border border-line bg-surface"
          }`}
        >
          {item.sender_type === "ai" ? (
            <MarkdownText content={item.content} baseColorClass="text-ink" />
          ) : (
            <Text
              className={`text-sm leading-relaxed ${
                isMe ? "text-white" : "text-ink"
              }`}
            >
              {item.content}
            </Text>
          )}

          {suggestEscalate ? (
            <Pressable
              onPress={handleEscalate}
              className="mt-3 flex-row items-center justify-center gap-1.5 rounded-2xl bg-primary-600 px-3.5 py-2.5"
            >
              <Ionicons name="person-add" size={14} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">
                Teruskan ke Konselor Admin
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <Modal visible={Boolean(conversation)} animationType="slide">
      <SafeAreaView style={{ flex: 1 }} className="bg-canvas">
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View className="flex-row items-center justify-between border-b border-line bg-surface px-4 py-3">
            <View className="flex-1 flex-row items-center gap-2.5 pr-2">
              <Pressable
                onPress={onClose}
                className="h-9 w-9 items-center justify-center rounded-full bg-canvas"
              >
                <Ionicons name="arrow-back" size={20} color="#2D1E24" />
              </Pressable>
              <View className="flex-1">
                <Text className="text-sm font-bold text-ink" numberOfLines={1}>
                  {isAdmin
                    ? conversation.profiles?.full_name || "Pengguna"
                    : conversation.title || "Konsultasi"}
                </Text>
                <View className="mt-0.5 flex-row items-center gap-1.5">
                  <View className={`rounded-full px-2 py-0.5 ${statusInfo.bg}`}>
                    <Text className={`text-[10px] font-bold ${statusInfo.text}`}>
                      {statusInfo.label}
                    </Text>
                  </View>
                  {isAdmin && conversation.title ? (
                    <Text className="flex-1 text-[11px] text-muted" numberOfLines={1}>
                      • {conversation.title}
                    </Text>
                  ) : null}
                </View>
              </View>
            </View>

            {!isAdmin ? (
              <View className="flex-row items-center gap-1.5">
                {localStatus === "ai" ? (
                  <Pressable
                    onPress={handleEscalate}
                    className="flex-row items-center gap-1 rounded-full border border-primary-300 bg-sakura-100 px-3 py-1.5"
                  >
                    <Ionicons
                      name="person-add-outline"
                      size={13}
                      color="#951F49"
                    />
                    <Text className="text-xs font-bold text-primary-700">
                      Tanya Admin
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={handleDeleteRoom}
                  className="h-8 w-8 items-center justify-center rounded-full bg-canvas"
                >
                  <Ionicons name="trash-outline" size={16} color="#B8285A" />
                </Pressable>
              </View>
            ) : null}

            {isAdmin && !isClosed ? (
              <Pressable
                onPress={handleCloseSession}
                className="rounded-full border border-line bg-canvas px-3 py-1.5"
              >
                <Text className="text-xs font-semibold text-muted">
                  Tutup Sesi
                </Text>
              </Pressable>
            ) : null}
          </View>

          {localStatus === "escalated" && !isAdmin ? (
            <View className="border-b border-amber-200 bg-amber-50 px-4 py-2.5">
              <Text className="text-xs text-amber-900">
                Percakapan sudah diteruskan ke Konselor / Admin. Kamu tetap bisa menambahkan detail pesan sambil menunggu balasan.
              </Text>
            </View>
          ) : null}

          {isLoading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator color="#B8285A" />
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              renderItem={renderMessage}
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: 24,
                flexGrow: 1,
              }}
              onContentSizeChange={() =>
                listRef.current?.scrollToEnd({ animated: true })
              }
              ListEmptyComponent={
                <View className="flex-1 items-center justify-center px-6 py-12">
                  <View className="h-14 w-14 items-center justify-center rounded-full bg-sakura-100">
                    <Ionicons name="heart-outline" size={26} color="#B8285A" />
                  </View>
                  <Text className="mt-3 text-center text-base font-bold text-ink">
                    Assalamu&apos;alaikum, ada yang ingin diceritakan?
                  </Text>
                  <Text className="mt-1 text-center text-xs leading-relaxed text-muted">
                    Tulis pertanyaanmu seputar fiqih wanita, ibadah harian, atau curhat ringan. Nafeesa siap menemani.
                  </Text>
                </View>
              }
              ListFooterComponent={
                sendUserMessage.isPending && localStatus === "ai" ? (
                  <View className="mt-1 flex-row items-center gap-2 self-start rounded-2xl border border-line bg-surface px-3.5 py-2.5">
                    <ActivityIndicator size="small" color="#B8285A" />
                    <Text className="text-xs text-muted">
                      Nafeesa sedang mengetik...
                    </Text>
                  </View>
                ) : undefined
              }
            />
          )}

          {isClosed ? (
            <View className="border-t border-line bg-surface px-4 py-4">
              <Text className="text-center text-xs font-medium text-muted">
                Sesi konsultasi ini telah ditutup. Mulai sesi baru jika ada pertanyaan lain.
              </Text>
            </View>
          ) : (
            <View className="flex-row items-end gap-2 border-t border-line bg-surface px-4 py-3">
              <TextInput
                value={inputText}
                onChangeText={setInputText}
                placeholder={
                  isAdmin
                    ? "Tulis balasan untuk pengguna..."
                    : "Tulis pesan atau pertanyaanmu..."
                }
                placeholderTextColor="#B5A8AE"
                multiline
                maxLength={2000}
                className="max-h-28 min-h-[44px] flex-1 rounded-2xl border border-line bg-canvas px-4 py-2.5 text-sm text-ink"
              />
              <Pressable
                onPress={handleSend}
                disabled={!inputText.trim() || isSending}
                className={`h-11 w-11 items-center justify-center rounded-full ${
                  !inputText.trim() || isSending
                    ? "bg-primary-200"
                    : "bg-primary-600"
                }`}
              >
                <Ionicons name="send" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { supabase } from "@/lib/supabase";
import { askNafeesaAI, type GroqHistoryItem } from "./groq";
import type { ChatMessage, Conversation, ConversationStatus } from "./types";

export function useUserConversations() {
  const { session } = useAuth();
  const userId = session?.user?.id;
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`user-conversations-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversations",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["conversations", "user", userId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);

  return useQuery({
    queryKey: ["conversations", "user", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*")
        .eq("user_id", userId!)
        .order("last_message_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Conversation[];
    },
  });
}

export function useAdminConversations() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!session) return;
    const channel = supabase
      .channel("admin-conversations")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversations",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["conversations", "admin"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, queryClient]);

  return useQuery({
    queryKey: ["conversations", "admin"],
    enabled: Boolean(session),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*, profiles:user_id(full_name)")
        .order("last_message_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Conversation[];
    },
  });
}

export function useConversationMessages(conversationId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!conversationId) return;
    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  return useQuery({
    queryKey: ["messages", conversationId],
    enabled: Boolean(conversationId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId!)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return (data || []) as ChatMessage[];
    },
  });
}

export function useChatActions() {
  const { session } = useAuth();
  const userId = session?.user?.id;
  const queryClient = useQueryClient();

  const invalidateAll = (conversationId?: string) => {
    queryClient.invalidateQueries({ queryKey: ["conversations"] });
    if (conversationId) {
      queryClient.invalidateQueries({ queryKey: ["messages", conversationId] });
    }
  };

  const createConversation = useMutation({
    mutationFn: async (initialTopic?: string) => {
      if (!userId) throw new Error("Sesi tidak ditemukan");
      const cleanTitle = initialTopic?.trim() || "Konsultasi Baru";
      const { data, error } = await supabase
        .from("conversations")
        .insert({
          user_id: userId,
          title: cleanTitle.slice(0, 80),
          status: "ai",
        })
        .select("*")
        .single();

      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: () => invalidateAll(),
  });

  const sendUserMessage = useMutation({
    mutationFn: async ({
      conversation,
      content,
      previousMessages,
    }: {
      conversation: Conversation;
      content: string;
      previousMessages: ChatMessage[];
    }) => {
      if (!userId) throw new Error("Sesi tidak ditemukan");
      const trimmed = content.trim();
      if (!trimmed) return;

      const { error: userMsgError } = await supabase.from("messages").insert({
        conversation_id: conversation.id,
        sender_type: "user",
        sender_id: userId,
        content: trimmed,
      });
      if (userMsgError) throw userMsgError;

      if (previousMessages.length === 0 && conversation.title === "Konsultasi Baru") {
        await supabase
          .from("conversations")
          .update({ title: trimmed.slice(0, 60) })
          .eq("id", conversation.id);
      }

      invalidateAll(conversation.id);

      if (conversation.status === "ai") {
        const historyForAI: GroqHistoryItem[] = [
          ...previousMessages
            .filter((m) => m.sender_type === "user" || m.sender_type === "ai")
            .map((m) => ({
              role: (m.sender_type === "ai" ? "assistant" : "user") as "user" | "assistant",
              content: m.content,
            })),
          { role: "user", content: trimmed },
        ];

        const aiReply = await askNafeesaAI(historyForAI);

        const { error: aiMsgError } = await supabase.from("messages").insert({
          conversation_id: conversation.id,
          sender_type: "ai",
          sender_id: null,
          content: aiReply,
        });
        if (aiMsgError) throw aiMsgError;
      }

      invalidateAll(conversation.id);
    },
  });

  const escalateToAdmin = useMutation({
    mutationFn: async (conversationId: string) => {
      const { error } = await supabase
        .from("conversations")
        .update({
          status: "escalated" as ConversationStatus,
          escalated_at: new Date().toISOString(),
        })
        .eq("id", conversationId);

      if (error) throw error;
      invalidateAll(conversationId);
    },
  });

  const sendAdminReply = useMutation({
    mutationFn: async ({
      conversationId,
      content,
    }: {
      conversationId: string;
      content: string;
    }) => {
      if (!userId) throw new Error("Sesi admin tidak ditemukan");
      const trimmed = content.trim();
      if (!trimmed) return;

      const { error: msgError } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_type: "admin",
        sender_id: userId,
        content: trimmed,
      });
      if (msgError) throw msgError;

      const { error: statusError } = await supabase
        .from("conversations")
        .update({ status: "answered" as ConversationStatus })
        .eq("id", conversationId);
      if (statusError) throw statusError;

      invalidateAll(conversationId);
    },
  });

  const updateConversationStatus = useMutation({
    mutationFn: async ({
      conversationId,
      status,
    }: {
      conversationId: string;
      status: ConversationStatus;
    }) => {
      const { error } = await supabase
        .from("conversations")
        .update({ status })
        .eq("id", conversationId);

      if (error) throw error;
      invalidateAll(conversationId);
    },
  });

  const deleteConversation = useMutation({
    mutationFn: async (conversationId: string) => {
      const { error } = await supabase
        .from("conversations")
        .delete()
        .eq("id", conversationId);

      if (error) throw error;
      queryClient.removeQueries({ queryKey: ["messages", conversationId] });
      invalidateAll();
    },
  });

  return {
    createConversation,
    sendUserMessage,
    escalateToAdmin,
    sendAdminReply,
    updateConversationStatus,
    deleteConversation,
  };
}
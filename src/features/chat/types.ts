export type ConversationStatus = "ai" | "escalated" | "answered" | "closed";
export type MessageSender = "user" | "ai" | "admin";

export interface Conversation {
  id: string;
  user_id: string;
  title: string | null;
  status: ConversationStatus;
  escalated_at: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
  profiles?: {
    full_name: string | null;
  } | null;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_type: MessageSender;
  sender_id: string | null;
  content: string;
  created_at: string;
}
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

interface WebhookPayload {
  type: "INSERT" | "UPDATE" | "DELETE";
  table: string;
  record: Record<string, unknown>;
  old_record?: Record<string, unknown> | null;
}

Deno.serve(async (req) => {
  try {
    const payload: WebhookPayload = await req.json();
    const { type, table, record } = payload;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    let targetUserIds: string[] = [];
    let title = "";
    let body = "";
    let channelId = "consultation";
    let category: "consultation" | "event_broadcast" = "consultation";
    let route = "/(user)/(tabs)/chat";

    if (table === "messages" && type === "INSERT") {
      const senderType = String(record.sender_type ?? "");
      const conversationId = String(record.conversation_id ?? "");
      const messageText = String(record.content ?? "").trim();

      if (!conversationId) {
        return new Response(JSON.stringify({ skipped: "no_conversation_id" }), { status: 200 });
      }

      const { data: conversation } = await supabase
        .from("conversations")
        .select("user_id, status, updated_at")
        .eq("id", conversationId)
        .maybeSingle();

      if (senderType === "admin" && conversation?.user_id) {
        targetUserIds = [String(conversation.user_id)];
        title = "Balasan Baru dari Kak Nafeesa";
        body = messageText
          ? messageText.slice(0, 120)
          : "Konsultasi kamu sudah dibalas. Tap untuk melihat pesan.";
        channelId = "consultation";
        category = "consultation";
        route = "/(user)/(tabs)/chat";
      } else if (senderType === "user" && conversation?.status === "escalated") {
        const updatedAtMs = conversation.updated_at
          ? new Date(String(conversation.updated_at)).getTime()
          : 0;
        const justEscalated = updatedAtMs > 0 && Date.now() - updatedAtMs < 5000;

        if (justEscalated) {
          return new Response(JSON.stringify({ skipped: "dedup_with_escalation" }), { status: 200 });
        }

        const { data: admins } = await supabase
          .from("profiles")
          .select("id")
          .eq("role", "admin");
        targetUserIds = (admins ?? []).map((a) => String(a.id));
        title = "Pesan Konsultasi Masuk";
        body = messageText
          ? messageText.slice(0, 120)
          : "Ada pesan baru pada sesi eskalasi konsultasi.";
        channelId = "consultation";
        category = "consultation";
        route = "/admin/chats";
      }
    }

    if (table === "conversations" && type === "UPDATE") {
      const newStatus = String(record.status ?? "");
      const oldStatus = String(payload.old_record?.status ?? "");

      if (newStatus === "escalated" && oldStatus !== "escalated") {
        const { data: admins } = await supabase
          .from("profiles")
          .select("id")
          .eq("role", "admin");
        targetUserIds = (admins ?? []).map((a) => String(a.id));
        title = "Permintaan Konsultasi Baru";
        body = String(record.title ?? "Seorang user meminta eskalasi konsultasi.");
        channelId = "consultation";
        category = "consultation";
        route = "/admin/chats";
      }
    }

    if (table === "events" && type === "INSERT" && record.is_published !== false) {
      const { data: users } = await supabase
        .from("profiles")
        .select("id")
        .eq("role", "user");
      targetUserIds = (users ?? []).map((u) => String(u.id));
      title = "Kajian & Event Baru!";
      body = String(record.title ?? "Ada jadwal kajian baru di Ask Nafeesa. Cek detailnya yuk!");
      channelId = "event";
      category = "event_broadcast";
      route = "/(user)/(tabs)/events";
    }

    if (targetUserIds.length === 0) {
      return new Response(JSON.stringify({ skipped: "no_targets" }), { status: 200 });
    }

    const { data: tokenRows } = await supabase
      .from("push_tokens")
      .select("token, preferences")
      .in("user_id", targetUserIds);

    const allowedTokens = (tokenRows ?? [])
      .filter((row) => {
        const prefs = (row.preferences ?? {}) as Record<string, unknown>;
        return prefs[category] !== false;
      })
      .map((row) => String(row.token))
      .filter(Boolean);

    const uniqueTokens = Array.from(new Set(allowedTokens));

    if (uniqueTokens.length === 0) {
      return new Response(JSON.stringify({ skipped: "no_allowed_push_tokens" }), { status: 200 });
    }

    const messages = uniqueTokens.map((to) => ({
      to,
      sound: "default",
      title,
      body,
      channelId,
      priority: "high",
      data: {
        category,
        route,
      },
    }));

    const expoRes = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
    });

    const result = await expoRes.json();
    return new Response(JSON.stringify({ sent: uniqueTokens.length, result }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    });
  }
});
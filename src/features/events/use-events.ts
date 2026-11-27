import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/auth-provider";
import { supabase } from "@/lib/supabase";
import { AppEvent, EventPayload } from "./types";

const BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, "");
  const len = clean.length;
  let pad = 0;
  if (clean.endsWith("==")) pad = 2;
  else if (clean.endsWith("=")) pad = 1;

  const byteLength = (len * 3) / 4 - pad;
  const bytes = new Uint8Array(byteLength);

  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const c1 = BASE64_CHARS.indexOf(clean[i]);
    const c2 = BASE64_CHARS.indexOf(clean[i + 1]);
    const c3 = BASE64_CHARS.indexOf(clean[i + 2]);
    const c4 = BASE64_CHARS.indexOf(clean[i + 3]);

    bytes[p++] = (c1 << 2) | (c2 >> 4);
    if (clean[i + 2] !== "=") {
      bytes[p++] = ((c2 & 15) << 4) | (c3 >> 2);
    }
    if (clean[i + 3] !== "=") {
      bytes[p++] = ((c3 & 3) << 6) | c4;
    }
  }

  return bytes.buffer;
}

export async function uploadEventPoster(
  uri: string,
  mimeType?: string | null,
  base64?: string | null
): Promise<string> {
  const extFromMime = mimeType?.split("/")[1]?.replace("jpeg", "jpg");
  const ext = extFromMime || uri.split(".").pop()?.toLowerCase() || "jpg";
  const filePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const contentType = mimeType || "image/jpeg";

  let fileBody: ArrayBuffer | Blob;
  if (base64) {
    fileBody = base64ToArrayBuffer(base64);
  } else {
    const res = await fetch(uri);
    fileBody = await res.blob();
  }

  const { error } = await supabase.storage
    .from("event-images")
    .upload(filePath, fileBody, {
      contentType,
      upsert: false,
    });

  if (error) throw error;

  const { data } = supabase.storage.from("event-images").getPublicUrl(filePath);
  return data.publicUrl;
}

export function usePublishedEvents() {
  const { session } = useAuth();

  return useQuery({
    queryKey: ["events", "published"],
    enabled: Boolean(session),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("is_published", true)
        .order("starts_at", { ascending: true });
      if (error) throw error;
      return (data || []) as AppEvent[];
    },
  });
}

export function useAdminEvents() {
  const { session } = useAuth();

  return useQuery({
    queryKey: ["events", "admin"],
    enabled: Boolean(session),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("starts_at", { ascending: false });
      if (error) throw error;
      return (data || []) as AppEvent[];
    },
  });
}

export function useEventMutations() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["events"] });
  };

  const createEvent = useMutation({
    mutationFn: async (payload: EventPayload) => {
      const { error } = await supabase.from("events").insert({
        ...payload,
        created_by: session?.user?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const updateEvent = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<EventPayload>;
    }) => {
      const { error } = await supabase
        .from("events")
        .update(payload)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const deleteEvent = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return {
    createEvent,
    updateEvent,
    deleteEvent,
  };
}
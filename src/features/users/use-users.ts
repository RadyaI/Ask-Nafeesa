import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/auth-provider";
import { supabase } from "@/lib/supabase";
import type { ManagedUser, UpdateUserPayload } from "./types";

export function useAllUsers() {
  const { session } = useAuth();

  return useQuery({
    queryKey: ["admin_users"],
    enabled: Boolean(session),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, role, buddy_id, points, created_at")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as ManagedUser[];
    },
  });
}

export function useUpdateUser() {
  const { session, refreshProfile } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<UpdateUserPayload>;
    }) => {
      const { error } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", id);

      if (error) throw error;

      if (id === session?.user?.id) {
        await refreshProfile();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_users"] });
    },
  });
}
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../auth/auth-provider";
import type { SnackId, UserBuddy } from "./types";

function extractBuddyRow(data: unknown): UserBuddy {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    throw new Error("Data companion tidak ditemukan");
  }
  return row as UserBuddy;
}

export function useBuddy() {
  const { session, profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user?.id ?? profile?.id ?? null;
  const queryKey = ["buddy", userId] as const;

  const buddyQuery = useQuery<UserBuddy, Error>({
    queryKey,
    enabled: Boolean(userId),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_or_create_buddy");
      if (error) {
        throw new Error(error.message);
      }
      const buddy = extractBuddyRow(data);
      if (profile && profile.buddy_id !== buddy.id) {
        void refreshProfile();
      }
      return buddy;
    },
  });

  const feedMutation = useMutation<UserBuddy, Error, SnackId>({
    mutationFn: async (snackId) => {
      const { data, error } = await supabase.rpc("feed_user_buddy", {
        p_snack_id: snackId,
      });
      if (error) {
        throw new Error(error.message);
      }
      return extractBuddyRow(data);
    },
    onSuccess: async (updatedBuddy) => {
      queryClient.setQueryData(queryKey, updatedBuddy);
      await refreshProfile();
    },
  });

  const petMutation = useMutation<UserBuddy, Error, void>({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("pet_user_buddy");
      if (error) {
        throw new Error(error.message);
      }
      return extractBuddyRow(data);
    },
    onSuccess: (updatedBuddy) => {
      queryClient.setQueryData(queryKey, updatedBuddy);
    },
  });

  const renameMutation = useMutation<UserBuddy, Error, string>({
    mutationFn: async (nextName) => {
      const { data, error } = await supabase.rpc("rename_user_buddy", {
        p_name: nextName,
      });
      if (error) {
        throw new Error(error.message);
      }
      return extractBuddyRow(data);
    },
    onSuccess: (updatedBuddy) => {
      queryClient.setQueryData(queryKey, updatedBuddy);
    },
  });

  return {
    buddy: buddyQuery.data ?? null,
    isLoading: buddyQuery.isLoading,
    isError: buddyQuery.isError,
    error: buddyQuery.error,
    refetch: buddyQuery.refetch,
    points: profile?.points ?? 0,
    feedBuddy: feedMutation.mutateAsync,
    isFeeding: feedMutation.isPending,
    petBuddy: petMutation.mutateAsync,
    isPetting: petMutation.isPending,
    renameBuddy: renameMutation.mutateAsync,
    isRenaming: renameMutation.isPending,
  };
}
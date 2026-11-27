import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useAuth } from "@/features/auth/auth-provider";
import { supabase } from "@/lib/supabase";
import { PrayerKey } from "./prayer-times";

export interface PrayerLog {
  id: string;
  user_id: string;
  prayer_date: string;
  prayer_key: PrayerKey;
  points: number;
  checked_at: string;
}

const BASE_PRAYER_POINTS = 10;
const FULL_DAY_BONUS = 20;

export function usePrayerLogs(date: Date = new Date()) {
  const { session, refreshProfile } = useAuth();
  const userId = session?.user?.id;
  const queryClient = useQueryClient();
  const dateStr = format(date, "yyyy-MM-dd");

  const logsQuery = useQuery({
    queryKey: ["prayer_logs", userId, dateStr],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prayer_logs")
        .select("*")
        .eq("user_id", userId!)
        .eq("prayer_date", dateStr);
      if (error) throw error;
      return (data || []) as PrayerLog[];
    },
  });

  const pointsQuery = useQuery({
    queryKey: ["user_points", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("points")
        .eq("id", userId!)
        .single();
      if (error) throw error;
      return (data?.points as number) ?? 0;
    },
  });

  const checkInPrayer = useMutation({
    mutationFn: async (prayerKey: PrayerKey) => {
      if (!userId) throw new Error("User belum masuk");
      const existing = logsQuery.data || [];
      if (existing.some((item) => item.prayer_key === prayerKey)) return;

      const isCompletingAllFive = existing.length === 4;
      const earnedPoints = BASE_PRAYER_POINTS + (isCompletingAllFive ? FULL_DAY_BONUS : 0);

      const { error: insertError } = await supabase.from("prayer_logs").insert({
        user_id: userId,
        prayer_date: dateStr,
        prayer_key: prayerKey,
        points: earnedPoints,
      });
      if (insertError) throw insertError;

      const currentPoints = pointsQuery.data ?? 0;
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ points: currentPoints + earnedPoints })
        .eq("id", userId);
      if (updateError) throw updateError;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["prayer_logs", userId, dateStr] });
      await queryClient.invalidateQueries({ queryKey: ["user_points", userId] });
      await refreshProfile();
    },
  });

  const logs = logsQuery.data || [];
  const checkedKeys = new Set<PrayerKey>(logs.map((l) => l.prayer_key));
  const todayPoints = logs.reduce((sum, item) => sum + item.points, 0);

  return {
    logs,
    checkedKeys,
    todayPoints,
    totalPoints: pointsQuery.data ?? 0,
    isLoading: logsQuery.isLoading,
    checkInPrayer,
  };
}
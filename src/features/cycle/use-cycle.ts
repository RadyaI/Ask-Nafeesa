import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addDays,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfDay,
} from "date-fns";
import { useEffect } from "react";
import { useAuth } from "@/features/auth/auth-provider";
import { supabase } from "@/lib/supabase";
import { scheduleCycleNotifications } from "@/services/notifications";
import { getNextPeriodDate } from "./fiqh-calculator";
import {
  CycleLog,
  CycleLogInputs,
  CycleProfile,
  DailyBloodRecord,
} from "./types";

export function useCycle() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ["cycle_profile", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cycle_profiles")
        .select("*")
        .eq("user_id", userId!)
        .maybeSingle();
      if (error) throw error;
      return data as CycleProfile | null;
    },
  });

  const logsQuery = useQuery({
    queryKey: ["cycle_logs", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cycle_logs")
        .select("*")
        .eq("user_id", userId!)
        .order("start_date", { ascending: false });
      if (error) throw error;
      return (data || []) as CycleLog[];
    },
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["cycle_logs", userId] });
    queryClient.invalidateQueries({ queryKey: ["cycle_profile", userId] });
  };

  const startLog = useMutation({
    mutationFn: async ({
      date = new Date(),
      isNifas = false,
    }: {
      date?: Date;
      isNifas?: boolean;
    }) => {
      const startDate = format(date, "yyyy-MM-dd");
      const inputs: CycleLogInputs = isNifas
        ? { is_nifas: true, daily: {} }
        : { daily: {} };
      const { error } = await supabase.from("cycle_logs").insert({
        user_id: userId!,
        start_date: startDate,
        end_date: null,
        inputs,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const endLog = useMutation({
    mutationFn: async ({
      logId,
      endDate = new Date(),
    }: {
      logId: string;
      endDate?: Date;
    }) => {
      const formatted = format(endDate, "yyyy-MM-dd");
      const { error } = await supabase
        .from("cycle_logs")
        .update({ end_date: formatted })
        .eq("id", logId)
        .eq("user_id", userId!);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  /**
   * Membuka kembali siklus terakhir jika darah keluar lagi dalam <= 15 hari (Naqa'),
   * serta otomatis menandai hari-hari kosong di antaranya sebagai jeda bersih (clean: true).
   */
  const continueLog = useMutation({
    mutationFn: async ({
      log,
      resumeDate,
    }: {
      log: CycleLog;
      resumeDate: Date;
    }) => {
      const existingInputs = log.inputs || {};
      const nextDaily: Record<string, DailyBloodRecord> = {
        ...(existingInputs.daily || {}),
      };

      if (log.end_date) {
        const prevEnd = startOfDay(parseISO(log.end_date));
        const target = startOfDay(resumeDate);
        const gapDays = differenceInCalendarDays(target, prevEnd) - 1;

        for (let g = 1; g <= gapDays; g++) {
          const gapStr = format(addDays(prevEnd, g), "yyyy-MM-dd");
          nextDaily[gapStr] = {
            ...(nextDaily[gapStr] || {}),
            clean: true,
          };
        }
      }

      const { error } = await supabase
        .from("cycle_logs")
        .update({
          end_date: null,
          inputs: {
            ...existingInputs,
            daily: nextDaily,
          },
        })
        .eq("id", log.id)
        .eq("user_id", userId!);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const deleteLog = useMutation({
    mutationFn: async (logId: string) => {
      const { error } = await supabase
        .from("cycle_logs")
        .delete()
        .eq("id", logId)
        .eq("user_id", userId!);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const updateDailyInput = useMutation({
    mutationFn: async ({
      log,
      dateStr,
      patch,
    }: {
      log: CycleLog;
      dateStr: string;
      patch: Partial<DailyBloodRecord>;
    }) => {
      const existingInputs = log.inputs || {};
      const existingDaily = existingInputs.daily || {};
      const currentRecord = existingDaily[dateStr] || {};
      const nextInputs: CycleLogInputs = {
        ...existingInputs,
        daily: {
          ...existingDaily,
          [dateStr]: {
            ...currentRecord,
            ...patch,
          },
        },
      };
      const { error } = await supabase
        .from("cycle_logs")
        .update({ inputs: nextInputs })
        .eq("id", log.id)
        .eq("user_id", userId!);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const upsertProfile = useMutation({
    mutationFn: async (payload: Omit<CycleProfile, "user_id">) => {
      const { error } = await supabase.from("cycle_profiles").upsert({
        user_id: userId!,
        ...payload,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const profile = profileQuery.data || null;
  const logs = logsQuery.data || [];
  const activeLog = logs.find((l) => !l.end_date) || null;
  const isLoading = profileQuery.isLoading || logsQuery.isLoading;

  useEffect(() => {
    if (isLoading || !userId) return;

    const haidDays = profile?.typical_haid_days ?? 7;
    let nextPeriodDate: Date | null = null;
    let expectedEndDate: Date | null = null;

    if (activeLog) {
      const duration = activeLog.inputs?.is_nifas ? 40 : haidDays;
      expectedEndDate = addDays(parseISO(activeLog.start_date), duration);
    } else {
      nextPeriodDate = getNextPeriodDate(logs, profile);
    }

    void scheduleCycleNotifications(nextPeriodDate, expectedEndDate);
  }, [isLoading, userId, profile, logs, activeLog]);

  return {
    profile,
    logs,
    activeLog,
    isLoading,
    startLog,
    endLog,
    continueLog,
    deleteLog,
    updateDailyInput,
    upsertProfile,
  };
}
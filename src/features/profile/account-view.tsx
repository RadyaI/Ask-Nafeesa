import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Alert, Pressable, Switch, Text, View } from "react-native";
import { Button } from "@/components/button";
import { SakuraAccent } from "@/components/sakura-accent";
import { Screen } from "@/components/screen";
import { TextField } from "@/components/text-field";
import { authErrorMessage, useAuth } from "@/features/auth/auth-provider";
import { supabase } from "@/lib/supabase";
import {
  DEFAULT_NOTIFICATION_PREFS,
  getNotificationPreferences,
  saveNotificationPreferences,
  type NotificationCategory,
  type NotificationPreferences,
} from "@/services/notifications";

type AccountViewProps = {
  isAdmin?: boolean;
};

const USER_NOTIFICATION_OPTIONS: {
  key: NotificationCategory;
  title: string;
  description: string;
}[] = [
  {
    key: "prayer",
    title: "Pengingat Waktu Sholat",
    description: "Notifikasi masuk waktu sholat 5 waktu setiap hari",
  },
  {
    key: "consultation",
    title: "Balasan Konsultasi",
    description: "Pemberitahuan saat admin membalas sesi konsultasimu",
  },
  {
    key: "cycle",
    title: "Kalender Siklus Muslimah",
    description: "Pengingat H-2 perkiraan haid dan cek akhir masa haid",
  },
  {
    key: "event_broadcast",
    title: "Info Kajian & Event Baru",
    description: "Kabar terbaru saat ada jadwal kajian atau acara baru",
  },
  {
    key: "event_reminder",
    title: "Pengingat Kajian Pilihan",
    description: "Alarm H-1 dan 1 jam sebelum acara yang kamu simpan",
  },
];

const ADMIN_NOTIFICATION_OPTIONS: {
  key: NotificationCategory;
  title: string;
  description: string;
}[] = [
  {
    key: "consultation",
    title: "Permintaan Konsultasi Masuk",
    description: "Notifikasi saat ada user yang meminta eskalasi chat",
  },
];

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split("@")[0] || "N";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AccountView({ isAdmin = false }: AccountViewProps) {
  const { profile, session, signOut, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user?.id;
  const email = session?.user?.email ?? "";

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [savingName, setSavingName] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFS,
  );

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
  }, [profile?.full_name]);

  useEffect(() => {
    void getNotificationPreferences().then(setNotifPrefs);
  }, []);

  const statsQuery = useQuery({
    queryKey: ["profile_prayer_stats", userId],
    enabled: Boolean(userId) && !isAdmin,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("prayer_logs")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId!);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const handleToggleNotification = async (
    key: NotificationCategory,
    value: boolean,
  ) => {
    const updated: NotificationPreferences = {
      ...notifPrefs,
      [key]: value,
    };
    setNotifPrefs(updated);
    await saveNotificationPreferences(updated, userId);

    if (value) {
      if (key === "prayer") {
        void queryClient.invalidateQueries({ queryKey: ["prayer_times"] });
        void queryClient.invalidateQueries({ queryKey: ["prayer"] });
      } else if (key === "cycle") {
        void queryClient.invalidateQueries({ queryKey: ["cycle"] });
        void queryClient.invalidateQueries({ queryKey: ["cycle_logs"] });
        void queryClient.invalidateQueries({ queryKey: ["cycle_profile"] });
      }
    }
  };

  const handleSaveName = async () => {
    if (!userId) return;
    const trimmed = fullName.trim();
    if (!trimmed) {
      Alert.alert("Nama wajib diisi", "Masukkan nama lengkap kamu terlebih dahulu.");
      return;
    }

    try {
      setSavingName(true);
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: trimmed })
        .eq("id", userId);
      if (error) throw error;

      await refreshProfile();
      Alert.alert("Berhasil", "Nama profil berhasil diperbarui.");
    } catch (err: any) {
      Alert.alert("Gagal menyimpan", err?.message || "Tidak dapat memperbarui nama.");
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      Alert.alert("Kata sandi terlalu pendek", "Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Tidak cocok", "Konfirmasi kata sandi tidak sama dengan kata sandi baru.");
      return;
    }

    try {
      setSavingPassword(true);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        Alert.alert("Gagal mengubah sandi", authErrorMessage(error) || error.message);
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      Alert.alert("Berhasil", "Kata sandi kamu sudah diperbarui.");
    } catch (err: any) {
      Alert.alert("Gagal mengubah sandi", err?.message || "Terjadi kesalahan.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert("Keluar Akun", "Yakin ingin keluar dari akun ini?", [
      { text: "Batal", style: "cancel" },
      {
        text: "Keluar",
        style: "destructive",
        onPress: () => {
          void signOut();
        },
      },
    ]);
  };

  const isNameChanged = fullName.trim() !== (profile?.full_name ?? "").trim();
  const notificationOptions = isAdmin
    ? ADMIN_NOTIFICATION_OPTIONS
    : USER_NOTIFICATION_OPTIONS;

  return (
    <Screen scroll>
      <View className="gap-5 py-6">
        <View className="relative overflow-hidden rounded-3xl border border-line bg-sakura-100 p-5">
          <SakuraAccent />
          <View className="flex-row items-center gap-4">
            <View className="h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-primary-600">
              <Text className="text-xl font-bold text-white">
                {getInitials(profile?.full_name, email)}
              </Text>
            </View>

            <View className="flex-1 gap-1">
              <View className="self-start rounded-full bg-white/85 px-2.5 py-0.5">
                <Text className="text-[10px] font-bold uppercase tracking-wider text-primary-700">
                  {isAdmin ? "Mode Admin" : "Sahabat Nafeesa"}
                </Text>
              </View>
              <Text className="text-xl font-bold text-ink" numberOfLines={1}>
                {profile?.full_name || "Tanpa Nama"}
              </Text>
              <Text className="text-xs text-muted" numberOfLines={1}>
                {email}
              </Text>
            </View>
          </View>
        </View>

        {!isAdmin ? (
          <View className="flex-row gap-3">
            <View className="flex-1 rounded-3xl border border-line bg-surface p-4">
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="sparkles" size={15} color="#B8285A" />
                <Text className="text-xs font-medium text-muted">Total Poin</Text>
              </View>
              <Text className="mt-1.5 text-2xl font-bold text-primary-700">
                {profile?.points ?? 0}
              </Text>
              <Text className="mt-0.5 text-[11px] text-muted">Poin ibadah terkumpul</Text>
            </View>

            <View className="flex-1 rounded-3xl border border-line bg-surface p-4">
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="checkmark-circle" size={15} color="#059669" />
                <Text className="text-xs font-medium text-muted">Absen Sholat</Text>
              </View>
              <Text className="mt-1.5 text-2xl font-bold text-ink">
                {statsQuery.data ?? 0}
              </Text>
              <Text className="mt-0.5 text-[11px] text-muted">Waktu tercatat</Text>
            </View>
          </View>
        ) : null}

        <View className="gap-4 rounded-3xl border border-line bg-surface p-5">
          <View className="flex-row items-center gap-2">
            <Ionicons name="notifications-outline" size={18} color="#B8285A" />
            <Text className="text-base font-bold text-ink">Pengaturan Notifikasi</Text>
          </View>

          <View className="gap-3.5">
            {notificationOptions.map((item) => (
              <View
                key={item.key}
                className="flex-row items-center justify-between gap-3 rounded-2xl border border-line bg-canvas px-3.5 py-3"
              >
                <View className="flex-1 gap-0.5">
                  <Text className="text-sm font-semibold text-ink">{item.title}</Text>
                  <Text className="text-xs text-muted">{item.description}</Text>
                </View>
                <Switch
                  value={notifPrefs[item.key]}
                  onValueChange={(val) => {
                    void handleToggleNotification(item.key, val);
                  }}
                  trackColor={{ false: "#E5E7EB", true: "#F48FB1" }}
                  thumbColor={notifPrefs[item.key] ? "#B8285A" : "#9CA3AF"}
                />
              </View>
            ))}
          </View>
        </View>

        <View className="gap-4 rounded-3xl border border-line bg-surface p-5">
          <View className="flex-row items-center gap-2">
            <Ionicons name="person-outline" size={18} color="#B8285A" />
            <Text className="text-base font-bold text-ink">Informasi Pribadi</Text>
          </View>

          <TextField
            label="Nama Lengkap"
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
            placeholder="Masukkan nama lengkap"
          />

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-ink">Email Akun</Text>
            <View className="h-12 justify-center rounded-2xl border border-line bg-canvas px-4">
              <Text className="text-sm text-muted">{email}</Text>
            </View>
          </View>

          <Button
            title="Simpan Nama"
            onPress={handleSaveName}
            loading={savingName}
            disabled={!isNameChanged || !fullName.trim()}
          />
        </View>

        <View className="gap-4 rounded-3xl border border-line bg-surface p-5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Ionicons name="lock-closed-outline" size={18} color="#B8285A" />
              <Text className="text-base font-bold text-ink">Ganti Kata Sandi</Text>
            </View>
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              className="flex-row items-center gap-1 rounded-full bg-sakura-100 px-3 py-1"
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={14}
                color="#951F49"
              />
              <Text className="text-xs font-semibold text-primary-700">
                {showPassword ? "Sembunyikan" : "Lihat"}
              </Text>
            </Pressable>
          </View>

          <TextField
            label="Kata Sandi Baru"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry={!showPassword}
            placeholder="Minimal 6 karakter"
          />

          <TextField
            label="Konfirmasi Kata Sandi Baru"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showPassword}
            placeholder="Ulangi kata sandi baru"
          />

          <Button
            title="Perbarui Kata Sandi"
            variant="outline"
            onPress={handleChangePassword}
            loading={savingPassword}
            disabled={!newPassword || !confirmPassword}
          />
        </View>

        <View className="pt-1">
          <Button title="Keluar dari Akun" variant="outline" onPress={handleSignOut} />
        </View>
      </View>
    </Screen>
  );
}
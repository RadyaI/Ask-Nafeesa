import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import type { UserRole } from "@/features/auth/auth-provider";
import type { ManagedUser, UpdateUserPayload } from "./types";

interface UserEditModalProps {
  user: ManagedUser | null;
  isSelf: boolean;
  onClose: () => void;
  onSubmit: (id: string, payload: UpdateUserPayload) => Promise<void>;
}

export function UserEditModal({
  user,
  isSelf,
  onClose,
  onSubmit,
}: UserEditModalProps) {
  const [fullName, setFullName] = useState("");
  const [buddyId, setBuddyId] = useState("");
  const [pointsText, setPointsText] = useState("0");
  const [role, setRole] = useState<UserRole>("user");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name || "");
    setBuddyId(user.buddy_id || "");
    setPointsText(String(user.points ?? 0));
    setRole(user.role);
  }, [user]);

  if (!user) return null;

  const adjustPoints = (delta: number) => {
    const current = parseInt(pointsText, 10) || 0;
    const next = Math.max(0, current + delta);
    setPointsText(String(next));
  };

  const handleSave = async () => {
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      Alert.alert("Nama wajib diisi", "Nama pengguna tidak boleh kosong.");
      return;
    }

    const parsedPoints = Math.max(0, parseInt(pointsText, 10) || 0);

    try {
      setSaving(true);
      await onSubmit(user.id, {
        full_name: trimmedName,
        buddy_id: buddyId.trim() || null,
        points: parsedPoints,
        role: isSelf ? user.role : role,
      });
      onClose();
    } catch (err: any) {
      Alert.alert(
        "Gagal menyimpan",
        err?.message || "Terjadi kesalahan saat memperbarui data pengguna."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={Boolean(user)} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/40">
        <View className="max-h-[90%] rounded-t-3xl bg-canvas px-5 pb-8 pt-5">
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <Text className="text-lg font-bold text-ink">Kelola Pengguna</Text>
              <Text className="text-xs text-muted">ID: {user.id.slice(0, 8)}...</Text>
            </View>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-surface"
            >
              <Ionicons name="close" size={18} color="#2D1E24" />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="gap-4 pb-6">
              <TextField
                label="Nama Lengkap"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                placeholder="Nama pengguna"
              />

              <TextField
                label="Buddy ID (Opsional)"
                value={buddyId}
                onChangeText={setBuddyId}
                placeholder="Kode pendamping / buddy"
              />

              <View className="gap-2 rounded-2xl border border-line bg-surface p-4">
                <Text className="text-sm font-semibold text-ink">Poin Ibadah</Text>
                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={() => adjustPoints(-10)}
                    className="h-11 w-12 items-center justify-center rounded-xl border border-line bg-canvas"
                  >
                    <Text className="text-sm font-bold text-ink">-10</Text>
                  </Pressable>

                  <View className="flex-1">
                    <TextField
                      label=""
                      value={pointsText}
                      onChangeText={(val) => setPointsText(val.replace(/[^0-9]/g, ""))}
                      keyboardType="number-pad"
                    />
                  </View>

                  <Pressable
                    onPress={() => adjustPoints(10)}
                    className="h-11 w-12 items-center justify-center rounded-xl border border-line bg-canvas"
                  >
                    <Text className="text-sm font-bold text-primary-700">+10</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => setPointsText("0")}
                  className="self-start rounded-full bg-sakura-100 px-3 py-1"
                >
                  <Text className="text-xs font-semibold text-primary-700">
                    Reset ke 0 poin
                  </Text>
                </Pressable>
              </View>

              <View className="gap-2">
                <Text className="text-sm font-medium text-ink">Hak Akses (Role)</Text>
                <View className="flex-row gap-2.5">
                  <Pressable
                    disabled={isSelf}
                    onPress={() => setRole("user")}
                    className={`flex-1 flex-row items-center justify-center gap-2 rounded-2xl border py-3 ${
                      role === "user"
                        ? "border-primary-600 bg-primary-50"
                        : "border-line bg-surface"
                    } ${isSelf ? "opacity-50" : ""}`}
                  >
                    <Ionicons
                      name="person-outline"
                      size={16}
                      color={role === "user" ? "#B8285A" : "#7E6B73"}
                    />
                    <Text
                      className={`text-sm font-semibold ${
                        role === "user" ? "text-primary-700" : "text-ink"
                      }`}
                    >
                      User Biasa
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={isSelf}
                    onPress={() => setRole("admin")}
                    className={`flex-1 flex-row items-center justify-center gap-2 rounded-2xl border py-3 ${
                      role === "admin"
                        ? "border-primary-600 bg-primary-50"
                        : "border-line bg-surface"
                    } ${isSelf ? "opacity-50" : ""}`}
                  >
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={16}
                      color={role === "admin" ? "#B8285A" : "#7E6B73"}
                    />
                    <Text
                      className={`text-sm font-semibold ${
                        role === "admin" ? "text-primary-700" : "text-ink"
                      }`}
                    >
                      Admin
                    </Text>
                  </Pressable>
                </View>

                {isSelf ? (
                  <Text className="text-xs text-muted">
                    Hak akses akun sendiri dikunci demi keamanan.
                  </Text>
                ) : null}
              </View>

              <Button
                title="Simpan Perubahan"
                onPress={handleSave}
                loading={saving}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
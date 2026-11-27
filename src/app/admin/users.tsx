import { Ionicons } from "@expo/vector-icons";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SakuraAccent } from "@/components/sakura-accent";
import { Screen } from "@/components/screen";
import { useAuth } from "@/features/auth/auth-provider";
import type { ManagedUser, UpdateUserPayload } from "@/features/users/types";
import { useAllUsers, useUpdateUser } from "@/features/users/use-users";
import { UserEditModal } from "@/features/users/user-edit-modal";

type RoleFilter = "all" | "user" | "admin";

function getInitials(name?: string | null): string {
  const source = name?.trim() || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function AdminUsersScreen() {
  const { session } = useAuth();
  const currentUserId = session?.user?.id;

  const { data: users = [], isLoading } = useAllUsers();
  const updateUser = useUpdateUser();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);

  const adminCount = useMemo(
    () => users.filter((u) => u.role === "admin").length,
    [users]
  );

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!keyword) return true;
      const nameMatch = (u.full_name || "").toLowerCase().includes(keyword);
      const buddyMatch = (u.buddy_id || "").toLowerCase().includes(keyword);
      return nameMatch || buddyMatch;
    });
  }, [users, roleFilter, search]);

  const handleQuickRoleToggle = (target: ManagedUser) => {
    if (target.id === currentUserId) {
      Alert.alert(
        "Tidak diizinkan",
        "Kamu tidak bisa mengubah hak akses akunmu sendiri."
      );
      return;
    }

    const nextRole = target.role === "admin" ? "user" : "admin";
    const actionLabel =
      nextRole === "admin"
        ? `Jadikan "${target.full_name || "Pengguna"}" sebagai Admin?`
        : `Cabut akses Admin dari "${target.full_name || "Pengguna"}"?`;

    Alert.alert("Ubah Hak Akses", actionLabel, [
      { text: "Batal", style: "cancel" },
      {
        text: "Ya, Ubah",
        onPress: () => {
          updateUser.mutate({
            id: target.id,
            payload: { role: nextRole },
          });
        },
      },
    ]);
  };

  const handleSaveModal = async (id: string, payload: UpdateUserPayload) => {
    await updateUser.mutateAsync({ id, payload });
  };

  return (
    <Screen scroll>
      <View className="gap-5 py-6">
        <View className="relative overflow-hidden rounded-3xl border border-line bg-sakura-100 p-5">
          <SakuraAccent />
          <Text className="text-xs font-bold uppercase tracking-wider text-primary-700">
            Mode Admin
          </Text>
          <Text className="mt-1 text-2xl font-bold text-ink">
            Kelola Pengguna
          </Text>
          <Text className="mt-1 text-xs leading-relaxed text-muted">
            {users.length} terdaftar • {adminCount} admin •{" "}
            {users.length - adminCount} user
          </Text>
        </View>

        <View className="flex-row items-center gap-2 rounded-2xl border border-line bg-surface px-4">
          <Ionicons name="search-outline" size={18} color="#7E6B73" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cari nama atau buddy ID..."
            placeholderTextColor="#B5A8AE"
            className="h-12 flex-1 text-sm text-ink"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#B5A8AE" />
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row gap-2">
          {(
            [
              { key: "all", label: `Semua (${users.length})` },
              { key: "user", label: `User (${users.length - adminCount})` },
              { key: "admin", label: `Admin (${adminCount})` },
            ] as { key: RoleFilter; label: string }[]
          ).map((tab) => {
            const active = roleFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setRoleFilter(tab.key)}
                className={`rounded-full border px-3.5 py-2 ${
                  active
                    ? "border-primary-600 bg-primary-600"
                    : "border-line bg-surface"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active ? "text-white" : "text-ink"
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isLoading ? (
          <View className="h-40 items-center justify-center">
            <ActivityIndicator color="#B8285A" />
          </View>
        ) : filteredUsers.length === 0 ? (
          <View className="items-center gap-2 rounded-3xl border border-line bg-surface p-8">
            <Ionicons name="people-outline" size={32} color="#DA417D" />
            <Text className="text-base font-bold text-ink">
              Pengguna tidak ditemukan
            </Text>
            <Text className="text-center text-xs text-muted">
              Coba ubah kata kunci pencarian atau filter role di atas.
            </Text>
          </View>
        ) : (
          <View className="gap-3.5">
            {filteredUsers.map((item) => {
              const isSelf = item.id === currentUserId;
              const isAdmin = item.role === "admin";
              return (
                <View
                  key={item.id}
                  className="gap-3 rounded-3xl border border-line bg-surface p-4"
                >
                  <View className="flex-row items-center gap-3">
                    <View
                      className={`h-12 w-12 items-center justify-center rounded-full ${
                        isAdmin ? "bg-primary-600" : "bg-sakura-200"
                      }`}
                    >
                      <Text
                        className={`text-base font-bold ${
                          isAdmin ? "text-white" : "text-primary-700"
                        }`}
                      >
                        {getInitials(item.full_name)}
                      </Text>
                    </View>

                    <View className="flex-1 gap-0.5">
                      <View className="flex-row items-center gap-1.5">
                        <Text
                          className="text-base font-bold text-ink"
                          numberOfLines={1}
                        >
                          {item.full_name || "Tanpa Nama"}
                        </Text>
                        {isSelf ? (
                          <View className="rounded-full bg-sakura-100 px-2 py-0.5">
                            <Text className="text-[10px] font-bold text-primary-700">
                              Kamu
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <Text className="text-xs text-muted">
                        Gabung{" "}
                        {format(parseISO(item.created_at), "d MMM yyyy", {
                          locale: localeId,
                        })}
                        {item.buddy_id ? ` • Buddy: ${item.buddy_id}` : ""}
                      </Text>
                    </View>

                    <View
                      className={`rounded-full px-2.5 py-1 ${
                        isAdmin ? "bg-primary-100" : "bg-canvas"
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-bold uppercase ${
                          isAdmin ? "text-primary-700" : "text-muted"
                        }`}
                      >
                        {item.role}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between border-t border-line pt-3">
                    <View className="flex-row items-center gap-1.5 rounded-full bg-sakura-50 px-3 py-1">
                      <Ionicons name="sparkles" size={13} color="#B8285A" />
                      <Text className="text-xs font-bold text-primary-700">
                        {item.points ?? 0} Poin
                      </Text>
                    </View>

                    <View className="flex-row gap-2">
                      {!isSelf ? (
                        <Pressable
                          onPress={() => handleQuickRoleToggle(item)}
                          className="flex-row items-center gap-1 rounded-2xl border border-line bg-canvas px-3 py-2"
                        >
                          <Ionicons
                            name={
                              isAdmin
                                ? "shield-outline"
                                : "shield-checkmark-outline"
                            }
                            size={14}
                            color="#951F49"
                          />
                          <Text className="text-xs font-semibold text-primary-700">
                            {isAdmin ? "Jadikan User" : "Jadikan Admin"}
                          </Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => setSelectedUser(item)}
                        className="flex-row items-center gap-1 rounded-2xl bg-primary-600 px-3.5 py-2"
                      >
                        <Ionicons
                          name="create-outline"
                          size={14}
                          color="#FFFFFF"
                        />
                        <Text className="text-xs font-bold text-white">
                          Kelola
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <UserEditModal
        user={selectedUser}
        isSelf={selectedUser?.id === currentUserId}
        onClose={() => setSelectedUser(null)}
        onSubmit={handleSaveModal}
      />
    </Screen>
  );
}
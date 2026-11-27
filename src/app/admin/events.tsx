import { Ionicons } from "@expo/vector-icons";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Image } from "expo-image";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Switch,
  Text,
  View,
} from "react-native";
import { Button } from "@/components/button";
import { SakuraAccent } from "@/components/sakura-accent";
import { Screen } from "@/components/screen";
import { EventFormModal } from "@/features/events/event-form-modal";
import {
  AppEvent,
  EventPayload,
  isOnlineLocation,
} from "@/features/events/types";
import {
  useAdminEvents,
  useEventMutations,
} from "@/features/events/use-events";

type FilterTab = "all" | "published" | "draft";

export default function AdminEventsScreen() {
  const { data: events = [], isLoading } = useAdminEvents();
  const { createEvent, updateEvent, deleteEvent } = useEventMutations();

  const [filter, setFilter] = useState<FilterTab>("all");
  const [formVisible, setFormVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AppEvent | null>(null);

  const filteredEvents = useMemo(() => {
    if (filter === "published") return events.filter((e) => e.is_published);
    if (filter === "draft") return events.filter((e) => !e.is_published);
    return events;
  }, [events, filter]);

  const publishedCount = useMemo(
    () => events.filter((e) => e.is_published).length,
    [events]
  );

  const openCreate = () => {
    setEditingEvent(null);
    setFormVisible(true);
  };

  const openEdit = (event: AppEvent) => {
    setEditingEvent(event);
    setFormVisible(true);
  };

  const handleSave = async (payload: EventPayload, id?: string) => {
    if (id) {
      await updateEvent.mutateAsync({ id, payload });
    } else {
      await createEvent.mutateAsync(payload);
    }
  };

  const handleTogglePublish = (event: AppEvent) => {
    updateEvent.mutate({
      id: event.id,
      payload: { is_published: !event.is_published },
    });
  };

  const handleDelete = (event: AppEvent) => {
    Alert.alert(
      "Hapus Event",
      `Yakin ingin menghapus "${event.title}" secara permanen?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => deleteEvent.mutate(event.id),
        },
      ]
    );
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
            Kelola Kajian & Event
          </Text>
          <Text className="mt-1 text-xs leading-relaxed text-muted">
            {publishedCount} tayang • {events.length - publishedCount} draft tersimpan
          </Text>
          <View className="mt-4">
            <Button title="+ Tambah Event Baru" onPress={openCreate} />
          </View>
        </View>

        <View className="flex-row gap-2">
          {(
            [
              { key: "all", label: `Semua (${events.length})` },
              { key: "published", label: `Tayang (${publishedCount})` },
              {
                key: "draft",
                label: `Draft (${events.length - publishedCount})`,
              },
            ] as { key: FilterTab; label: string }[]
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setFilter(tab.key)}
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
        ) : filteredEvents.length === 0 ? (
          <View className="items-center gap-2 rounded-3xl border border-line bg-surface p-8">
            <Ionicons name="flower-outline" size={32} color="#DA417D" />
            <Text className="text-base font-bold text-ink">Belum ada event</Text>
            <Text className="text-center text-xs text-muted">
              Tekan tombol di atas untuk membuat jadwal pengajian atau event baru.
            </Text>
          </View>
        ) : (
          <View className="gap-4">
            {filteredEvents.map((item) => {
              const online = isOnlineLocation(item.location);
              const start = parseISO(item.starts_at);
              return (
                <View
                  key={item.id}
                  className="overflow-hidden rounded-3xl border border-line bg-surface"
                >
                  {item.image_url ? (
                    <Image
                      source={{ uri: item.image_url }}
                      style={{ width: "100%", height: 150 }}
                      contentFit="cover"
                    />
                  ) : null}

                  <View className="gap-3 p-4">
                    <View className="flex-row items-start justify-between gap-2">
                      <View className="flex-1 gap-1">
                        <View className="flex-row items-center gap-2">
                          <View
                            className={`rounded-full px-2.5 py-0.5 ${
                              item.is_published
                                ? "bg-emerald-50"
                                : "bg-amber-50"
                            }`}
                          >
                            <Text
                              className={`text-[10px] font-bold ${
                                item.is_published
                                  ? "text-emerald-700"
                                  : "text-amber-700"
                              }`}
                            >
                              {item.is_published ? "Tayang" : "Draft"}
                            </Text>
                          </View>
                          <View className="rounded-full bg-sakura-100 px-2.5 py-0.5">
                            <Text className="text-[10px] font-semibold text-primary-700">
                              {online ? "Online" : "Offline"}
                            </Text>
                          </View>
                        </View>

                        <Text className="text-base font-bold text-ink">
                          {item.title}
                        </Text>

                        {item.speaker ? (
                          <Text className="text-xs font-medium text-primary-700">
                            Pemateri: {item.speaker}
                          </Text>
                        ) : null}
                      </View>

                      <Switch
                        value={item.is_published}
                        onValueChange={() => handleTogglePublish(item)}
                        trackColor={{ false: "#F2DCE4", true: "#DA417D" }}
                        thumbColor="#FFFFFF"
                      />
                    </View>

                    <View className="gap-1">
                      <Text className="text-xs text-muted">
                        {format(start, "EEEE, d MMM yyyy • HH:mm", {
                          locale: localeId,
                        })}{" "}
                        WIB
                      </Text>
                      {item.location ? (
                        <Text className="text-xs text-muted" numberOfLines={1}>
                          {item.location}
                        </Text>
                      ) : null}
                    </View>

                    <View className="flex-row gap-2.5 border-t border-line pt-3">
                      <Pressable
                        onPress={() => openEdit(item)}
                        className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl border border-line bg-canvas py-2.5"
                      >
                        <Ionicons name="create-outline" size={15} color="#2D1E24" />
                        <Text className="text-xs font-bold text-ink">Edit</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => handleDelete(item)}
                        className="flex-row items-center justify-center gap-1.5 rounded-2xl bg-primary-50 px-4 py-2.5"
                      >
                        <Ionicons name="trash-outline" size={15} color="#B8285A" />
                        <Text className="text-xs font-bold text-primary-700">Hapus</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <EventFormModal
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        initialEvent={editingEvent}
        onSubmit={handleSave}
      />
    </Screen>
  );
}
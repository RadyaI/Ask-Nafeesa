import { Ionicons } from "@expo/vector-icons";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Image } from "expo-image";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";
import { SakuraAccent } from "@/components/sakura-accent";
import { Screen } from "@/components/screen";
import { EventDetailModal } from "@/features/events/event-detail-modal";
import { AppEvent, isOnlineLocation } from "@/features/events/types";
import { usePublishedEvents } from "@/features/events/use-events";

type ModeFilter = "all" | "online" | "offline";

export default function EventsScreen() {
  const { data: events = [], isLoading } = usePublishedEvents();
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [selectedEvent, setSelectedEvent] = useState<AppEvent | null>(null);

  const filtered = useMemo(() => {
    if (modeFilter === "online") {
      return events.filter((e) => isOnlineLocation(e.location));
    }
    if (modeFilter === "offline") {
      return events.filter((e) => !isOnlineLocation(e.location));
    }
    return events;
  }, [events, modeFilter]);

  return (
    <Screen scroll>
      <View className="gap-5 py-6">
        <View className="relative overflow-hidden rounded-3xl border border-line bg-sakura-100 p-5">
          <SakuraAccent />
          <Text className="text-xs font-semibold text-primary-700">
            Ruang Ilmu Muslimah
          </Text>
          <Text className="mt-1 text-2xl font-bold text-ink">
            Pengajian & Event
          </Text>
          <Text className="mt-1 text-xs leading-relaxed text-muted">
            Temukan jadwal kajian online maupun offline pilihan untuk menemani langkah hijrahmu.
          </Text>
        </View>

        <View className="flex-row gap-2">
          {(
            [
              { key: "all", label: "Semua" },
              { key: "online", label: "Online" },
              { key: "offline", label: "Offline" },
            ] as { key: ModeFilter; label: string }[]
          ).map((tab) => {
            const active = modeFilter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setModeFilter(tab.key)}
                className={`rounded-full border px-4 py-2 ${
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
          <View className="h-44 items-center justify-center">
            <ActivityIndicator color="#B8285A" />
          </View>
        ) : filtered.length === 0 ? (
          <View className="items-center gap-2 rounded-3xl border border-line bg-surface p-8">
            <Ionicons name="flower-outline" size={32} color="#DA417D" />
            <Text className="text-base font-bold text-ink">
              Belum ada jadwal tersedia
            </Text>
            <Text className="text-center text-xs text-muted">
              Nantikan informasi kajian dan event berikutnya di halaman ini.
            </Text>
          </View>
        ) : (
          <View className="gap-4">
            {filtered.map((item) => {
              const online = isOnlineLocation(item.location);
              const start = parseISO(item.starts_at);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedEvent(item)}
                  className="overflow-hidden rounded-3xl border border-line bg-surface"
                >
                  {item.image_url ? (
                    <Image
                      source={{ uri: item.image_url }}
                      style={{ width: "100%", height: 165 }}
                      contentFit="cover"
                    />
                  ) : null}

                  <View className="gap-2.5 p-4">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-xs font-bold text-primary-700">
                        {format(start, "EEEE, d MMM yyyy • HH:mm", {
                          locale: localeId,
                        })}{" "}
                        WIB
                      </Text>
                      <View className="rounded-full bg-sakura-100 px-2.5 py-0.5">
                        <Text className="text-[11px] font-semibold text-primary-700">
                          {online ? "Online" : "Offline"}
                        </Text>
                      </View>
                    </View>

                    <Text className="text-lg font-bold text-ink">
                      {item.title}
                    </Text>

                    {item.speaker ? (
                      <View className="flex-row items-center gap-1.5">
                        <Ionicons
                          name="person-outline"
                          size={14}
                          color="#7E6B73"
                        />
                        <Text className="text-xs font-medium text-muted">
                          {item.speaker}
                        </Text>
                      </View>
                    ) : null}

                    {item.location ? (
                      <View className="flex-row items-center justify-between border-t border-line pt-3">
                        <Text
                          className="flex-1 pr-3 text-xs text-muted"
                          numberOfLines={1}
                        >
                          {item.location}
                        </Text>
                        {online ? (
                          <Pressable
                            onPress={() => Linking.openURL(item.location!)}
                            className="flex-row items-center gap-1 rounded-full bg-primary-600 px-3.5 py-1.5"
                          >
                            <Text className="text-xs font-bold text-white">
                              Ikuti
                            </Text>
                            <Ionicons
                              name="open-outline"
                              size={12}
                              color="#FFFFFF"
                            />
                          </Pressable>
                        ) : (
                          <Text className="text-xs font-semibold text-primary-700">
                            Detail →
                          </Text>
                        )}
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <EventDetailModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
    </Screen>
  );
}
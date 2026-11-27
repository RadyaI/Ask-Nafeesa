import { Ionicons } from "@expo/vector-icons";
import { format, isAfter, parseISO, subHours } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { EventDetailModal } from "./event-detail-modal";
import { AppEvent, isOnlineLocation } from "./types";
import { usePublishedEvents } from "./use-events";

export function UpcomingEventsHome() {
  const router = useRouter();
  const { data: events = [] } = usePublishedEvents();
  const [selectedEvent, setSelectedEvent] = useState<AppEvent | null>(null);

  const upcoming = useMemo(() => {
    const cutoff = subHours(new Date(), 3);
    return events
      .filter((e) => isAfter(parseISO(e.starts_at), cutoff))
      .slice(0, 5);
  }, [events]);

  if (upcoming.length === 0) return null;

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View className="h-2 w-2 rounded-full bg-primary-500" />
          <Text className="text-base font-bold text-ink">Kajian & Event Terdekat</Text>
        </View>
        <Pressable
          onPress={() => router.push("/(user)/(tabs)/events")}
          className="flex-row items-center gap-0.5"
        >
          <Text className="text-xs font-semibold text-primary-700">Lihat semua</Text>
          <Ionicons name="chevron-forward" size={14} color="#951F49" />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12 }}
      >
        {upcoming.map((item) => {
          const online = isOnlineLocation(item.location);
          const start = parseISO(item.starts_at);
          return (
            <Pressable
              key={item.id}
              onPress={() => setSelectedEvent(item)}
              className="w-64 overflow-hidden rounded-3xl border border-line bg-surface"
            >
              {item.image_url ? (
                <Image
                  source={{ uri: item.image_url }}
                  style={{ width: "100%", height: 112 }}
                  contentFit="cover"
                />
              ) : (
                <View className="h-24 items-center justify-center bg-sakura-100">
                  <Ionicons name="flower-outline" size={28} color="#DA417D" />
                </View>
              )}

              <View className="gap-1.5 p-3.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[11px] font-bold text-primary-700">
                    {format(start, "d MMM • HH:mm", { locale: localeId })}
                  </Text>
                  <View className="rounded-full bg-sakura-100 px-2 py-0.5">
                    <Text className="text-[10px] font-semibold text-primary-700">
                      {online ? "Online" : "Offline"}
                    </Text>
                  </View>
                </View>

                <Text className="text-sm font-bold text-ink" numberOfLines={2}>
                  {item.title}
                </Text>

                {item.speaker ? (
                  <Text className="text-xs text-muted" numberOfLines={1}>
                    {item.speaker}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <EventDetailModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
    </View>
  );
}
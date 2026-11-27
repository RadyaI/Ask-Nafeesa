import { Ionicons } from "@expo/vector-icons";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Image } from "expo-image";
import { Linking, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "@/components/button";
import { AppEvent, isOnlineLocation } from "./types";

interface EventDetailModalProps {
  event: AppEvent | null;
  onClose: () => void;
}

export function EventDetailModal({ event, onClose }: EventDetailModalProps) {
  if (!event) return null;

  const online = isOnlineLocation(event.location);
  const start = parseISO(event.starts_at);
  const end = event.ends_at ? parseISO(event.ends_at) : null;

  const handleOpenLink = () => {
    if (!event.location) return;
    if (online) {
      Linking.openURL(event.location);
    } else {
      const query = encodeURIComponent(event.location);
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
    }
  };

  return (
    <Modal visible={Boolean(event)} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/40">
        <View className="max-h-[90%] rounded-t-3xl bg-canvas px-5 pb-8 pt-5">
          <View className="mb-3 flex-row items-center justify-between">
            <View className="rounded-full bg-sakura-200 px-3 py-1">
              <Text className="text-xs font-bold text-primary-700">
                {online ? "Kajian Online" : "Acara Offline"}
              </Text>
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
              {event.image_url ? (
                <Image
                  source={{ uri: event.image_url }}
                  style={{ width: "100%", height: 190, borderRadius: 20 }}
                  contentFit="cover"
                />
              ) : null}

              <Text className="text-2xl font-bold text-ink">{event.title}</Text>

              <View className="gap-2.5 rounded-2xl border border-line bg-surface p-4">
                {event.speaker ? (
                  <View className="flex-row items-center gap-2.5">
                    <Ionicons name="person-outline" size={16} color="#B8285A" />
                    <Text className="flex-1 text-sm font-medium text-ink">
                      {event.speaker}
                    </Text>
                  </View>
                ) : null}

                <View className="flex-row items-center gap-2.5">
                  <Ionicons name="calendar-outline" size={16} color="#B8285A" />
                  <Text className="flex-1 text-sm text-ink">
                    {format(start, "EEEE, d MMMM yyyy", { locale: localeId })}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2.5">
                  <Ionicons name="time-outline" size={16} color="#B8285A" />
                  <Text className="flex-1 text-sm text-ink">
                    {format(start, "HH:mm")}
                    {end ? ` – ${format(end, "HH:mm")}` : ""} WIB
                  </Text>
                </View>

                {event.location ? (
                  <View className="flex-row items-start gap-2.5">
                    <Ionicons
                      name={online ? "link-outline" : "location-outline"}
                      size={16}
                      color="#B8285A"
                    />
                    <Text className="flex-1 text-sm text-ink">{event.location}</Text>
                  </View>
                ) : null}
              </View>

              {event.description ? (
                <View className="gap-1.5">
                  <Text className="text-sm font-bold text-ink">Tentang Acara</Text>
                  <Text className="text-sm leading-relaxed text-muted">
                    {event.description}
                  </Text>
                </View>
              ) : null}

              {event.location ? (
                <Button
                  title={online ? "Buka Tautan Acara" : "Lihat Lokasi di Peta"}
                  onPress={handleOpenLink}
                />
              ) : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
import { Ionicons } from "@expo/vector-icons";
import { format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Image } from "expo-image";
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Button } from "@/components/button";
import {
  cancelEventReminder,
  getNotificationPreferences,
  scheduleEventReminder,
} from "@/services/notifications";
import { AppEvent, isOnlineLocation } from "./types";

interface EventDetailModalProps {
  event: AppEvent | null;
  onClose: () => void;
}

export function EventDetailModal({ event, onClose }: EventDetailModalProps) {
  const [hasReminder, setHasReminder] = useState(false);
  const [togglingReminder, setTogglingReminder] = useState(false);

  useEffect(() => {
    if (!event) {
      setHasReminder(false);
      return;
    }

    void Notifications.getAllScheduledNotificationsAsync().then((scheduled) => {
      const exists = scheduled.some(
        (item) =>
          item.content.data?.category === "event_reminder" &&
          item.content.data?.eventId === event.id,
      );
      setHasReminder(exists);
    });
  }, [event]);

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

  const handleToggleReminder = async () => {
    try {
      setTogglingReminder(true);

      if (hasReminder) {
        await cancelEventReminder(event.id);
        setHasReminder(false);
        Alert.alert("Pengingat Dibatalkan", "Alarm kajian ini sudah dimatikan.");
        return;
      }

      const prefs = await getNotificationPreferences();
      if (!prefs.event_reminder) {
        Alert.alert(
          "Notifikasi Dinonaktifkan",
          "Aktifkan dulu 'Pengingat Kajian Pilihan' di menu Profil untuk memasang alarm acara.",
        );
        return;
      }

      const scheduled = await scheduleEventReminder(
        event.id,
        event.title,
        start,
      );

      if (!scheduled) {
        Alert.alert(
          "Tidak Bisa Memasang Pengingat",
          "Waktu kajian sudah terlalu dekat atau sudah lewat.",
        );
        return;
      }

      setHasReminder(true);
      Alert.alert(
        "Pengingat Aktif",
        "Kamu akan diingatkan H-1 dan 1 jam sebelum kajian dimulai.",
      );
    } finally {
      setTogglingReminder(false);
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

              <View className="gap-2.5 pt-1">
                <Button
                  title={hasReminder ? "Pengingat Aktif (Hapus)" : "Ingatkan Saya"}
                  variant={hasReminder ? "outline" : "primary"}
                  loading={togglingReminder}
                  onPress={() => {
                    void handleToggleReminder();
                  }}
                />

                {event.location ? (
                  <Button
                    title={online ? "Buka Tautan Acara" : "Lihat Lokasi di Peta"}
                    variant={hasReminder ? "primary" : "outline"}
                    onPress={handleOpenLink}
                  />
                ) : null}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
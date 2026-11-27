import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { addHours, format, parseISO } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { AppEvent, EventPayload, isOnlineLocation } from "./types";
import { uploadEventPoster } from "./use-events";

interface EventFormModalProps {
  visible: boolean;
  onClose: () => void;
  initialEvent: AppEvent | null;
  onSubmit: (payload: EventPayload, id?: string) => Promise<void>;
}

type PickerTarget = "start_date" | "start_time" | "end_date" | "end_time" | null;

export function EventFormModal({
  visible,
  onClose,
  initialEvent,
  onSubmit,
}: EventFormModalProps) {
  const [title, setTitle] = useState("");
  const [speaker, setSpeaker] = useState("");
  const [description, setDescription] = useState("");
  const [eventMode, setEventMode] = useState<"online" | "offline">("online");
  const [location, setLocation] = useState("");
  const [startsAt, setStartsAt] = useState<Date>(() => addHours(new Date(), 24));
  const [endsAt, setEndsAt] = useState<Date>(() => addHours(new Date(), 26));
  const [hasEndTime, setHasEndTime] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (initialEvent) {
      setTitle(initialEvent.title);
      setSpeaker(initialEvent.speaker || "");
      setDescription(initialEvent.description || "");
      const online = isOnlineLocation(initialEvent.location);
      setEventMode(online ? "online" : "offline");
      setLocation(initialEvent.location || "");
      const start = parseISO(initialEvent.starts_at);
      setStartsAt(start);
      if (initialEvent.ends_at) {
        setHasEndTime(true);
        setEndsAt(parseISO(initialEvent.ends_at));
      } else {
        setHasEndTime(false);
        setEndsAt(addHours(start, 2));
      }
      setIsPublished(initialEvent.is_published);
      setImageUri(initialEvent.image_url);
      setImageMime(null);
      setImageBase64(null);
    } else {
      const defaultStart = addHours(new Date(), 24);
      setTitle("");
      setSpeaker("");
      setDescription("");
      setEventMode("online");
      setLocation("");
      setStartsAt(defaultStart);
      setEndsAt(addHours(defaultStart, 2));
      setHasEndTime(true);
      setIsPublished(true);
      setImageUri(null);
      setImageMime(null);
      setImageBase64(null);
    }
    setPickerTarget(null);
  }, [initialEvent, visible]);

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Izin dibutuhkan", "Izinkan akses galeri untuk memilih poster acara.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setImageMime(result.assets[0].mimeType || "image/jpeg");
      setImageBase64(result.assets[0].base64 || null);
    }
  };

  const handlePickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === "android") {
      setPickerTarget(null);
    }
    if (event.type === "dismissed" || !selected) return;

    if (pickerTarget === "start_date" || pickerTarget === "start_time") {
      const next = new Date(startsAt);
      if (pickerTarget === "start_date") {
        next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      } else {
        next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      }
      setStartsAt(next);
      if (endsAt <= next) {
        setEndsAt(addHours(next, 2));
      }
    } else if (pickerTarget === "end_date" || pickerTarget === "end_time") {
      const next = new Date(endsAt);
      if (pickerTarget === "end_date") {
        next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
      } else {
        next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      }
      setEndsAt(next);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Judul wajib diisi", "Masukkan nama acara atau kajian terlebih dahulu.");
      return;
    }

    const cleanLocation = location.trim();
    if (eventMode === "online" && cleanLocation && !isOnlineLocation(cleanLocation)) {
      Alert.alert(
        "Link belum valid",
        "Untuk acara online, awali link dengan https:// (misal link Zoom, Meet, atau pendaftaran)."
      );
      return;
    }

    try {
      setSubmitting(true);
      let finalImageUrl = imageUri;
      if (imageUri && !imageUri.startsWith("http")) {
        finalImageUrl = await uploadEventPoster(imageUri, imageMime, imageBase64);
      }

      await onSubmit(
        {
          title: title.trim(),
          speaker: speaker.trim() || null,
          description: description.trim() || null,
          location: cleanLocation || null,
          starts_at: startsAt.toISOString(),
          ends_at: hasEndTime ? endsAt.toISOString() : null,
          image_url: finalImageUrl || null,
          is_published: isPublished,
        },
        initialEvent?.id
      );
      onClose();
    } catch (err: any) {
      Alert.alert("Gagal menyimpan", err?.message || "Terjadi kesalahan saat menyimpan event.");
    } finally {
      setSubmitting(false);
    }
  };

  const activePickerDate =
    pickerTarget === "end_date" || pickerTarget === "end_time" ? endsAt : startsAt;
  const activePickerMode =
    pickerTarget === "start_time" || pickerTarget === "end_time" ? "time" : "date";

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/40">
        <View className="max-h-[92%] rounded-t-3xl bg-canvas px-5 pb-8 pt-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-bold text-ink">
              {initialEvent ? "Edit Event" : "Buat Event Baru"}
            </Text>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-surface"
            >
              <Ionicons name="close" size={18} color="#2D1E24" />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="gap-4 pb-8">
              <Pressable
                onPress={handlePickImage}
                className="overflow-hidden rounded-3xl border border-dashed border-primary-300 bg-sakura-100"
              >
                {imageUri ? (
                  <View className="relative">
                    <Image
                      source={{ uri: imageUri }}
                      style={{ width: "100%", height: 170 }}
                      contentFit="cover"
                    />
                    <View className="absolute bottom-3 right-3 flex-row items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5">
                      <Ionicons name="camera-outline" size={14} color="#FFFFFF" />
                      <Text className="text-xs font-semibold text-white">Ganti Poster</Text>
                    </View>
                  </View>
                ) : (
                  <View className="h-36 items-center justify-center gap-1.5 px-4">
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-100">
                      <Ionicons name="image-outline" size={20} color="#B8285A" />
                    </View>
                    <Text className="text-sm font-semibold text-primary-700">
                      Unggah Poster Event
                    </Text>
                    <Text className="text-xs text-muted">
                      Rasio 16:9 disarankan (opsional)
                    </Text>
                  </View>
                )}
              </Pressable>

              <TextField
                label="Judul Acara / Kajian"
                value={title}
                onChangeText={setTitle}
                autoCapitalize="sentences"
                placeholder="Contoh: Kajian Fiqih Darah Wanita"
              />

              <TextField
                label="Pemateri / Narasumber"
                value={speaker}
                onChangeText={setSpeaker}
                autoCapitalize="words"
                placeholder="Contoh: Ustadzah Nafeesa, Lc."
              />

              <View className="gap-2">
                <Text className="text-sm font-medium text-ink">Format Acara</Text>
                <View className="flex-row gap-2.5">
                  <Pressable
                    onPress={() => setEventMode("online")}
                    className={`flex-1 flex-row items-center justify-center gap-2 rounded-2xl border py-3 ${
                      eventMode === "online"
                        ? "border-primary-600 bg-primary-50"
                        : "border-line bg-surface"
                    }`}
                  >
                    <Ionicons
                      name="videocam-outline"
                      size={16}
                      color={eventMode === "online" ? "#B8285A" : "#7E6B73"}
                    />
                    <Text
                      className={`text-sm font-semibold ${
                        eventMode === "online" ? "text-primary-700" : "text-ink"
                      }`}
                    >
                      Online (Link)
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setEventMode("offline")}
                    className={`flex-1 flex-row items-center justify-center gap-2 rounded-2xl border py-3 ${
                      eventMode === "offline"
                        ? "border-primary-600 bg-primary-50"
                        : "border-line bg-surface"
                    }`}
                  >
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={eventMode === "offline" ? "#B8285A" : "#7E6B73"}
                    />
                    <Text
                      className={`text-sm font-semibold ${
                        eventMode === "offline" ? "text-primary-700" : "text-ink"
                      }`}
                    >
                      Offline (Tempat)
                    </Text>
                  </Pressable>
                </View>
              </View>

              <TextField
                label={
                  eventMode === "online"
                    ? "Tautan Zoom / Live / Pendaftaran"
                    : "Alamat / Lokasi Acara"
                }
                value={location}
                onChangeText={setLocation}
                autoCapitalize={eventMode === "online" ? "none" : "sentences"}
                keyboardType={eventMode === "online" ? "url" : "default"}
                placeholder={
                  eventMode === "online"
                    ? "https://zoom.us/j/... atau link GForm"
                    : "Contoh: Masjid Kampus / Aula Lt. 2"
                }
              />

              <View className="gap-2 rounded-2xl border border-line bg-surface p-4">
                <Text className="text-sm font-semibold text-ink">Waktu Mulai</Text>
                <View className="flex-row gap-2.5">
                  <Pressable
                    onPress={() => setPickerTarget("start_date")}
                    className="flex-1 flex-row items-center justify-between rounded-xl border border-line bg-canvas px-3.5 py-2.5"
                  >
                    <Text className="text-xs font-semibold text-ink">
                      {format(startsAt, "d MMM yyyy", { locale: localeId })}
                    </Text>
                    <Ionicons name="calendar-outline" size={15} color="#B8285A" />
                  </Pressable>

                  <Pressable
                    onPress={() => setPickerTarget("start_time")}
                    className="w-28 flex-row items-center justify-between rounded-xl border border-line bg-canvas px-3.5 py-2.5"
                  >
                    <Text className="text-xs font-semibold text-ink">
                      {format(startsAt, "HH:mm")}
                    </Text>
                    <Ionicons name="time-outline" size={15} color="#B8285A" />
                  </Pressable>
                </View>

                <View className="mt-2 flex-row items-center justify-between border-t border-line pt-3">
                  <Text className="text-sm font-semibold text-ink">Atur Waktu Selesai</Text>
                  <Switch
                    value={hasEndTime}
                    onValueChange={setHasEndTime}
                    trackColor={{ false: "#F2DCE4", true: "#DA417D" }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {hasEndTime ? (
                  <View className="flex-row gap-2.5">
                    <Pressable
                      onPress={() => setPickerTarget("end_date")}
                      className="flex-1 flex-row items-center justify-between rounded-xl border border-line bg-canvas px-3.5 py-2.5"
                    >
                      <Text className="text-xs font-semibold text-ink">
                        {format(endsAt, "d MMM yyyy", { locale: localeId })}
                      </Text>
                      <Ionicons name="calendar-outline" size={15} color="#B8285A" />
                    </Pressable>

                    <Pressable
                      onPress={() => setPickerTarget("end_time")}
                      className="w-28 flex-row items-center justify-between rounded-xl border border-line bg-canvas px-3.5 py-2.5"
                    >
                      <Text className="text-xs font-semibold text-ink">
                        {format(endsAt, "HH:mm")}
                      </Text>
                      <Ionicons name="time-outline" size={15} color="#B8285A" />
                    </Pressable>
                  </View>
                ) : null}

                {pickerTarget ? (
                  <View className="mt-2">
                    <DateTimePicker
                      value={activePickerDate}
                      mode={activePickerMode}
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      onChange={handlePickerChange}
                    />
                    {Platform.OS === "ios" ? (
                      <Pressable
                        onPress={() => setPickerTarget(null)}
                        className="mt-1 self-end rounded-full bg-primary-50 px-3 py-1"
                      >
                        <Text className="text-xs font-bold text-primary-700">Selesai Pilih</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
              </View>

              <TextField
                label="Deskripsi & Detail Acara"
                value={description}
                onChangeText={setDescription}
                multiline
                autoCapitalize="sentences"
                placeholder="Tuliskan ringkasan materi, syarat peserta, atau catatan tambahan..."
              />

              <View className="flex-row items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3.5">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-bold text-ink">Tayangkan ke Pengguna</Text>
                  <Text className="text-xs text-muted">
                    Jika dimatikan, acara tersimpan sebagai draft admin.
                  </Text>
                </View>
                <Switch
                  value={isPublished}
                  onValueChange={setIsPublished}
                  trackColor={{ false: "#F2DCE4", true: "#DA417D" }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Button
                title={initialEvent ? "Simpan Perubahan" : "Publikasikan Event"}
                onPress={handleSave}
                loading={submitting}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
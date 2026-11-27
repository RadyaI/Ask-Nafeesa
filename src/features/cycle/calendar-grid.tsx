import { Ionicons } from "@expo/vector-icons";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { id as localeId } from "date-fns/locale";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { DayEvaluation, DayStatus } from "./types";

interface CalendarGridProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  calendarMap: Record<string, DayEvaluation>;
}

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function getCellStyle(status?: DayStatus, isSelected?: boolean) {
  const ring = isSelected ? "border-2 border-ink" : "";

  switch (status) {
    case "haid_biyaqin":
      return {
        container: `bg-primary-600 ${ring}`,
        text: "text-white font-bold",
      };
    case "prediksi_haid":
      return {
        container: `bg-primary-50 border border-dashed border-primary-400 ${ring}`,
        text: "text-primary-700 font-semibold",
      };
    case "istihadhah":
    case "tuhr_masykuk":
    case "haid_masykuk":
      return {
        container: `bg-amber-100 border border-amber-300 ${ring}`,
        text: "text-amber-900 font-semibold",
      };
    case "nifas":
      return {
        container: `bg-primary-800 ${ring}`,
        text: "text-white font-bold",
      };
    default:
      return {
        container: `${isSelected ? "bg-primary-50 border-2 border-primary-600" : "bg-transparent"}`,
        text: isSelected ? "text-primary-700 font-bold" : "text-ink",
      };
  }
}

export function CalendarGrid({
  selectedDate,
  onSelectDate,
  calendarMap,
}: CalendarGridProps) {
  const [currentMonth, setCurrentMonth] = useState(() =>
    startOfMonth(selectedDate)
  );

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const handleSelect = (day: Date) => {
    Haptics.selectionAsync();
    onSelectDate(day);
    if (!isSameMonth(day, currentMonth)) {
      setCurrentMonth(startOfMonth(day));
    }
  };

  return (
    <View className="rounded-3xl border border-line bg-surface p-4">
      <View className="mb-4 flex-row items-center justify-between">
        <Pressable
          onPress={() => setCurrentMonth((m) => subMonths(m, 1))}
          className="h-9 w-9 items-center justify-center rounded-full bg-canvas"
        >
          <Ionicons name="chevron-back" size={18} color="#2A1F24" />
        </Pressable>

        <Text className="text-base font-bold capitalize text-ink">
          {format(currentMonth, "MMMM yyyy", { locale: localeId })}
        </Text>

        <Pressable
          onPress={() => setCurrentMonth((m) => addMonths(m, 1))}
          className="h-9 w-9 items-center justify-center rounded-full bg-canvas"
        >
          <Ionicons name="chevron-forward" size={18} color="#2A1F24" />
        </Pressable>
      </View>

      <View className="mb-2 flex-row">
        {WEEKDAYS.map((day) => (
          <View key={day} className="flex-1 items-center">
            <Text className="text-xs font-medium text-muted">{day}</Text>
          </View>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {days.map((day) => {
          const dateStr = format(day, "yyyy-MM-dd");
          const info = calendarMap[dateStr];
          const inMonth = isSameMonth(day, currentMonth);
          const selected = isSameDay(day, selectedDate);
          const today = isToday(day);
          const style = getCellStyle(info?.status, selected);

          return (
            <View key={dateStr} className="w-[14.28%] items-center py-1">
              <Pressable
                onPress={() => handleSelect(day)}
                className={`h-10 w-10 items-center justify-center rounded-full ${style.container} ${
                  !inMonth ? "opacity-35" : ""
                }`}
              >
                <Text className={`text-sm ${style.text}`}>
                  {format(day, "d")}
                </Text>
                {today && !selected ? (
                  <View className="mt-0.5 h-1 w-1 rounded-full bg-primary-600" />
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>

      <View className="mt-4 flex-row flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3">
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-2.5 rounded-full bg-primary-600" />
          <Text className="text-xs text-muted">Haid</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-2.5 rounded-full border border-dashed border-primary-400 bg-primary-50" />
          <Text className="text-xs text-muted">Perkiraan</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-2.5 rounded-full border border-amber-300 bg-amber-100" />
          <Text className="text-xs text-muted">Istihadhah / Masykuk</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className="h-2.5 w-2.5 rounded-full bg-primary-800" />
          <Text className="text-xs text-muted">Nifas</Text>
        </View>
      </View>
    </View>
  );
}
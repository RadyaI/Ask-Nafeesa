import { Text, View } from "react-native";
import { Screen } from "@/components/screen";

type Props = { title: string; note?: string; badge?: string };

export function PlaceholderScreen({ title, note, badge }: Props) {
  return (
    <Screen>
      <View className="flex-1 items-center justify-center gap-2">
        {badge ? (
          <View className="rounded-full bg-primary-700 px-3 py-1">
            <Text className="text-xs font-bold tracking-wider text-white">{badge}</Text>
          </View>
        ) : null}
        <Text className="text-2xl font-bold text-ink">{title}</Text>
        <Text className="text-center text-muted">{note ?? "Segera hadir."}</Text>
      </View>
    </Screen>
  );
}
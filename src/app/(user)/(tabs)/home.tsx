import { Text, View } from "react-native";
import { SakuraAccent } from "@/components/sakura-accent";
import { Screen } from "@/components/screen";
import { useAuth } from "@/features/auth/auth-provider";
import { CycleHomeCard } from "@/features/cycle/cycle-home-card";
import { UpcomingEventsHome } from "@/features/events/upcoming-events-home";
import { PrayerSection } from "@/features/prayer/prayer-section";

export default function HomeScreen() {
  const { profile } = useAuth();
  const name = profile?.full_name?.split(" ")[0] || "Sahabat";

  return (
    <Screen scroll>
      <View className="gap-6 py-6">
        <View className="relative overflow-hidden rounded-3xl border border-line bg-sakura-100 px-5 py-4">
          <SakuraAccent />
          <Text className="text-xs font-medium text-muted">
            Assalamu&apos;alaikum,
          </Text>
          <Text className="mt-0.5 text-3xl font-bold text-primary-700">
            {name}
          </Text>
        </View>
        <CycleHomeCard />
        <UpcomingEventsHome />
        <PrayerSection />
      </View>
    </Screen>
  );
}
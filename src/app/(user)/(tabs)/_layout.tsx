import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { colors } from "@/constants/theme";

type IconName = keyof typeof Ionicons.glyphMap;

const tab = (title: string, icon: IconName, iconActive: IconName) => ({
  title,
  tabBarIcon: ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <Ionicons name={focused ? iconActive : icon} size={size} color={color} />
  ),
});

export default function UserTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
      }}
    >
      <Tabs.Screen name="home" options={tab("Beranda", "home-outline", "home")} />
      <Tabs.Screen name="calendar" options={tab("Kalender", "calendar-outline", "calendar")} />
      <Tabs.Screen name="events" options={tab("Event", "megaphone-outline", "megaphone")} />
      <Tabs.Screen name="chat" options={tab("Konsultasi", "chatbubbles-outline", "chatbubbles")} />
      <Tabs.Screen name="profile" options={tab("Profil", "person-outline", "person")} />
    </Tabs>
  );
}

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

export default function AdminTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
      }}
    >
      <Tabs.Screen name="events" options={tab("Event", "megaphone-outline", "megaphone")} />
      <Tabs.Screen name="chats" options={tab("Konsultasi", "chatbubbles-outline", "chatbubbles")} />
      <Tabs.Screen name="users" options={tab("User", "people-outline", "people")} />
      <Tabs.Screen name="account" options={tab("Akun", "person-outline", "person")} />
    </Tabs>
  );
}
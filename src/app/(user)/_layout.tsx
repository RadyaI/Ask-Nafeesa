import React from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { BuddyFloatingBubble } from "../../features/buddy/buddy-floating-bubble";

export default function UserLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }} />
      <BuddyFloatingBubble />
    </View>
  );
}
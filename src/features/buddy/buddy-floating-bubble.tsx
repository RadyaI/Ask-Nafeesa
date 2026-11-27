import React, { useMemo, useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { usePathname } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../auth/auth-provider";
import { computeBuddyStats } from "./buddy-logic";
import { BUDDY_COLORS, MOOD_DOT_COLORS } from "./constants";
import { BuddyModal } from "./buddy-modal";
import { MochiSvg } from "./mochi-svg";
import { useBuddy } from "./use-buddy";

export function BuddyFloatingBubble() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { buddy } = useBuddy();
  const [modalVisible, setModalVisible] = useState(false);
  const scale = useSharedValue(1);

  const isChatRoute = pathname.includes("/chat");

  const stats = useMemo(() => {
    if (!buddy) {
      return null;
    }
    return computeBuddyStats(buddy);
  }, [buddy]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!session || isChatRoute) {
    return null;
  }

  const bottomOffset = Math.max(insets.bottom, 12) + 76;
  const moodColor = stats ? MOOD_DOT_COLORS[stats.mood] : BUDDY_COLORS.moodHappy;

  return (
    <>
      <Animated.View
        style={[
          {
            position: "absolute",
            right: 16,
            bottom: bottomOffset,
            zIndex: 40,
          },
          animatedStyle,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buka Mochi Sakura Companion"
          onPressIn={() => {
            scale.value = withSpring(0.92, { damping: 14, stiffness: 280 });
          }}
          onPressOut={() => {
            scale.value = withSpring(1, { damping: 12, stiffness: 240 });
          }}
          onPress={() => setModalVisible(true)}
          style={
            Platform.OS === "ios"
              ? {
                  shadowColor: BUDDY_COLORS.ink,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.12,
                  shadowRadius: 12,
                }
              : { elevation: 6 }
          }
          className="h-16 w-16 items-center justify-center rounded-full border-2 border-sakura-300 bg-surface"
        >
          <MochiSvg
            stage={stats?.stage ?? "bud"}
            mood={stats?.mood ?? "happy"}
            size={48}
            compact
          />

          <View
            style={{ backgroundColor: moodColor }}
            className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-surface"
          />
        </Pressable>
      </Animated.View>

      <BuddyModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
}
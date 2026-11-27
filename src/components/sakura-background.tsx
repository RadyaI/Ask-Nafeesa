import { useEffect } from "react";
import { Dimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

type PetalConfig = {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
};

const PETALS: PetalConfig[] = [
  { left: SCREEN_W * 0.14, size: 11, duration: 13000, delay: 0, drift: 22, opacity: 0.28 },
  { left: SCREEN_W * 0.42, size: 9, duration: 15500, delay: 2800, drift: -26, opacity: 0.22 },
  { left: SCREEN_W * 0.72, size: 12, duration: 14000, delay: 1400, drift: 18, opacity: 0.26 },
  { left: SCREEN_W * 0.86, size: 10, duration: 16500, delay: 4500, drift: -20, opacity: 0.24 },
  { left: SCREEN_W * 0.28, size: 8, duration: 14800, delay: 6200, drift: 24, opacity: 0.2 },
];

function DriftingPetal({ left, size, duration, delay, drift, opacity }: PetalConfig) {
  const progress = useSharedValue(0);
  const sway = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration, easing: Easing.linear }),
        -1,
        false
      )
    );
    sway.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: duration * 0.25, easing: Easing.inOut(Easing.sin) }),
          withTiming(-1, { duration: duration * 0.25, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [delay, duration, progress, sway]);

  const style = useAnimatedStyle(() => {
    const translateY = -30 + progress.value * (SCREEN_H + 60);
    const translateX = sway.value * drift;
    const rotate = `${sway.value * 35 + progress.value * 120}deg`;
    const fade =
      progress.value < 0.1
        ? (progress.value / 0.1) * opacity
        : progress.value > 0.85
          ? ((1 - progress.value) / 0.15) * opacity
          : opacity;

    return {
      opacity: fade,
      transform: [{ translateY }, { translateX }, { rotate }],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left,
          top: 0,
          width: size,
          height: size * 1.45,
          borderTopLeftRadius: size,
          borderBottomRightRadius: size,
          borderTopRightRadius: size * 0.25,
          borderBottomLeftRadius: size * 0.25,
          backgroundColor: "#F598B9",
        },
        style,
      ]}
    />
  );
}

export function SakuraBackground() {
  const breathe = useSharedValue(0);

  useEffect(() => {
    breathe.value = withRepeat(
      withTiming(1, { duration: 7500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, [breathe]);

  const topGlowStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + breathe.value * 0.2,
    transform: [
      { scale: 1 + breathe.value * 0.08 },
      { translateX: breathe.value * 10 },
    ],
  }));

  const bottomGlowStyle = useAnimatedStyle(() => ({
    opacity: 0.3 + (1 - breathe.value) * 0.2,
    transform: [
      { scale: 1.06 - breathe.value * 0.07 },
      { translateY: -breathe.value * 12 },
    ],
  }));

  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      <Animated.View
        style={[
          {
            position: "absolute",
            top: -80,
            right: -60,
            width: 240,
            height: 240,
            borderRadius: 120,
            backgroundColor: "#FFE0EB",
          },
          topGlowStyle,
        ]}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            bottom: 40,
            left: -70,
            width: 220,
            height: 220,
            borderRadius: 110,
            backgroundColor: "#FFE4ED",
          },
          bottomGlowStyle,
        ]}
      />
      {PETALS.map((petal, idx) => (
        <DriftingPetal key={idx} {...petal} />
      ))}
    </View>
  );
}
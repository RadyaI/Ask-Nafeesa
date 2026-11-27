import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import { BUDDY_COLORS } from "./constants";
import type { BuddyMood, BuddyStage } from "./types";

interface MochiSvgProps {
  stage: BuddyStage;
  mood: BuddyMood;
  size?: number;
  reactionTrigger?: number;
  compact?: boolean;
}

function SakuraBlossom({
  cx,
  cy,
  scale = 1,
  rotation = 0,
}: {
  cx: number;
  cy: number;
  scale?: number;
  rotation?: number;
}) {
  return (
    <G transform={`translate(${cx}, ${cy}) rotate(${rotation}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <Path
          key={angle}
          d="M0 0 C-4 -6 -6 -13 0 -16 C6 -13 4 -6 0 0 Z"
          fill={BUDDY_COLORS.sakura300}
          stroke={BUDDY_COLORS.sakura400}
          strokeWidth={0.8}
          transform={`rotate(${angle})`}
        />
      ))}
      <Circle cx={0} cy={0} r={3.2} fill={BUDDY_COLORS.primary400} />
      <Circle cx={-1} cy={-1} r={1} fill={BUDDY_COLORS.surface} />
    </G>
  );
}

export function MochiSvg({
  stage,
  mood,
  size = 148,
  reactionTrigger = 0,
  compact = false,
}: MochiSvgProps) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [isReacting, setIsReacting] = useState(false);

  const breathe = useSharedValue(0);
  const jumpY = useSharedValue(0);
  const jumpScaleX = useSharedValue(1);
  const jumpScaleY = useSharedValue(1);
  const burstProgress = useSharedValue(0);

  useEffect(() => {
    breathe.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(breathe);
    };
  }, [breathe]);

  useEffect(() => {
    if (mood === "sleepy") {
      setIsBlinking(false);
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout>;
    let resetId: ReturnType<typeof setTimeout>;

    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2200;
      timeoutId = setTimeout(() => {
        setIsBlinking(true);
        resetId = setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, delay);
    };

    scheduleBlink();

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(resetId);
    };
  }, [mood]);

  useEffect(() => {
    if (reactionTrigger <= 0) {
      return;
    }

    setIsReacting(true);
    const timer = setTimeout(() => {
      setIsReacting(false);
    }, 900);

    jumpY.value = withSequence(
      withTiming(4, { duration: 90 }),
      withSpring(-18, { damping: 9, stiffness: 220 }),
      withSpring(0, { damping: 11, stiffness: 180 }),
      withSpring(-8, { damping: 10, stiffness: 220 }),
      withSpring(0, { damping: 12, stiffness: 180 })
    );

    jumpScaleX.value = withSequence(
      withTiming(1.08, { duration: 90 }),
      withTiming(0.93, { duration: 150 }),
      withTiming(1.04, { duration: 140 }),
      withTiming(1, { duration: 180 })
    );

    jumpScaleY.value = withSequence(
      withTiming(0.92, { duration: 90 }),
      withTiming(1.09, { duration: 150 }),
      withTiming(0.96, { duration: 140 }),
      withTiming(1, { duration: 180 })
    );

    burstProgress.value = 0;
    burstProgress.value = withTiming(1, {
      duration: 850,
      easing: Easing.out(Easing.cubic),
    });

    return () => {
      clearTimeout(timer);
    };
  }, [reactionTrigger, jumpY, jumpScaleX, jumpScaleY, burstProgress]);

  const bodyAnimatedStyle = useAnimatedStyle(() => {
    const idleY = -3.2 * breathe.value;
    const idleScaleY = 1 + 0.025 * breathe.value;
    const idleScaleX = 1 - 0.018 * breathe.value;

    return {
      transform: [
        { translateY: idleY + jumpY.value },
        { scaleX: idleScaleX * jumpScaleX.value },
        { scaleY: idleScaleY * jumpScaleY.value },
      ],
    };
  });

  const shadowAnimatedStyle = useAnimatedStyle(() => {
    const scale = 1 - 0.06 * breathe.value + jumpY.value * 0.008;
    return {
      transform: [{ scaleX: Math.max(0.7, scale) }],
      opacity: 0.75 - 0.15 * breathe.value,
    };
  });

  const burstAnimatedStyle = useAnimatedStyle(() => {
    const opacity =
      burstProgress.value === 0 || burstProgress.value >= 1
        ? 0
        : burstProgress.value < 0.25
          ? burstProgress.value * 4
          : (1 - burstProgress.value) / 0.75;

    return {
      opacity,
      transform: [
        { translateY: -24 * burstProgress.value },
        { scale: 0.7 + 0.35 * burstProgress.value },
      ],
    };
  });

  const faceOffsetY = stage === "bud" ? 8 : 2;
  const effectiveMood: BuddyMood = isReacting ? "happy" : mood;

  return (
    <View
      style={{ width: size, height: size }}
      className="items-center justify-center"
    >
      {!compact && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: 4,
              width: size,
              height: size * 0.45,
            },
            burstAnimatedStyle,
          ]}
        >
          <Svg width="100%" height="100%" viewBox="0 0 160 72">
            <Path
              d="M44 46 C44 40 36 37 36 43 C36 48 44 54 44 54 C44 54 52 48 52 43 C52 37 44 40 44 46 Z"
              fill={BUDDY_COLORS.primary400}
            />
            <Path
              d="M118 42 C118 37 111 35 111 40 C111 44 118 49 118 49 C118 49 125 44 125 40 C125 35 118 37 118 42 Z"
              fill={BUDDY_COLORS.sakura400}
            />
            <Ellipse
              cx={82}
              cy={26}
              rx={5}
              ry={3}
              transform="rotate(-24 82 26)"
              fill={BUDDY_COLORS.sakura300}
            />
          </Svg>
        </Animated.View>
      )}

      {!compact && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              bottom: size * 0.06,
              width: size * 0.56,
              height: size * 0.11,
              borderRadius: 999,
              backgroundColor: BUDDY_COLORS.line,
            },
            shadowAnimatedStyle,
          ]}
        />
      )}

      <Animated.View style={[{ width: size, height: size }, bodyAnimatedStyle]}>
        <Svg width={size} height={size} viewBox="0 0 160 160">
          <Defs>
            <LinearGradient id="mochiBodyGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="70%" stopColor="#FFF5F8" />
              <Stop offset="100%" stopColor="#FFE5EF" />
            </LinearGradient>
            <LinearGradient id="earInnerGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FFD3E3" />
              <Stop offset="100%" stopColor="#FFB8D1" />
            </LinearGradient>
          </Defs>

          {stage !== "bud" && (
            <G>
              <Path
                d="M46 68 C36 32 54 20 66 36 C71 44 70 58 68 66 Z"
                fill="url(#mochiBodyGrad)"
                stroke={BUDDY_COLORS.sakura400}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
              <Path
                d="M50 61 C44 39 55 31 62 42 C65 48 64 56 62 62 Z"
                fill="url(#earInnerGrad)"
              />
              <Path
                d="M114 68 C124 32 106 20 94 36 C89 44 90 58 92 66 Z"
                fill="url(#mochiBodyGrad)"
                stroke={BUDDY_COLORS.sakura400}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
              <Path
                d="M110 61 C116 39 105 31 98 42 C95 48 96 56 98 62 Z"
                fill="url(#earInnerGrad)"
              />
            </G>
          )}

          {stage === "bud" ? (
            <G>
              <Path
                d="M80 44 C108 44 126 70 126 98 C126 124 106 136 80 136 C54 136 34 124 34 98 C34 70 52 44 80 44 Z"
                fill="url(#mochiBodyGrad)"
                stroke={BUDDY_COLORS.sakura400}
                strokeWidth={2.4}
              />
              <Path
                d="M78 44 C76 34 70 29 64 31 C68 38 73 43 78 44 Z"
                fill={BUDDY_COLORS.leafSoft}
              />
              <Path
                d="M81 44 C82 32 91 25 97 30 C94 39 88 43 81 44 Z"
                fill={BUDDY_COLORS.sakura300}
                stroke={BUDDY_COLORS.sakura400}
                strokeWidth={1.2}
              />
              <Circle cx={80} cy={43} r={4.2} fill={BUDDY_COLORS.sakura400} />
            </G>
          ) : (
            <G>
              <Path
                d="M80 54 C114 54 134 76 134 104 C134 128 112 138 80 138 C48 138 26 128 26 104 C26 76 46 54 80 54 Z"
                fill="url(#mochiBodyGrad)"
                stroke={BUDDY_COLORS.sakura400}
                strokeWidth={2.4}
              />
              <Ellipse
                cx={60}
                cy={124}
                rx={10}
                ry={6.5}
                fill={BUDDY_COLORS.surface}
                stroke={BUDDY_COLORS.sakura300}
                strokeWidth={1.6}
              />
              <Ellipse
                cx={100}
                cy={124}
                rx={10}
                ry={6.5}
                fill={BUDDY_COLORS.surface}
                stroke={BUDDY_COLORS.sakura300}
                strokeWidth={1.6}
              />
            </G>
          )}

          {stage === "little" && (
            <SakuraBlossom cx={52} cy={62} scale={0.72} rotation={-18} />
          )}

          {stage === "sakura" && (
            <G>
              <Path
                d="M54 60 Q80 48 106 60"
                fill="none"
                stroke={BUDDY_COLORS.leafSoft}
                strokeWidth={2.6}
                strokeLinecap="round"
              />
              <SakuraBlossom cx={59} cy={58} scale={0.68} rotation={-14} />
              <SakuraBlossom cx={101} cy={58} scale={0.68} rotation={16} />
              <SakuraBlossom cx={80} cy={52} scale={0.92} rotation={0} />
              <Path
                d="M66 132 Q80 138 94 132"
                fill="none"
                stroke={BUDDY_COLORS.primary300}
                strokeWidth={3.2}
                strokeLinecap="round"
              />
            </G>
          )}

          <G transform={`translate(0, ${faceOffsetY})`}>
            <Ellipse
              cx={54}
              cy={99}
              rx={8.5}
              ry={5}
              fill={BUDDY_COLORS.sakura300}
              opacity={0.78}
            />
            <Ellipse
              cx={106}
              cy={99}
              rx={8.5}
              ry={5}
              fill={BUDDY_COLORS.sakura300}
              opacity={0.78}
            />

            {effectiveMood === "sleepy" ? (
              <G>
                <Path
                  d="M56 89 Q63 95 70 89"
                  fill="none"
                  stroke={BUDDY_COLORS.ink}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                />
                <Path
                  d="M90 89 Q97 95 104 89"
                  fill="none"
                  stroke={BUDDY_COLORS.ink}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                />
                <Ellipse
                  cx={80}
                  cy={101}
                  rx={3.2}
                  ry={2.2}
                  fill={BUDDY_COLORS.sakura400}
                />
              </G>
            ) : isReacting || isBlinking ? (
              <G>
                <Path
                  d="M56 91 Q63 83 70 91"
                  fill="none"
                  stroke={BUDDY_COLORS.ink}
                  strokeWidth={2.8}
                  strokeLinecap="round"
                />
                <Path
                  d="M90 91 Q97 83 104 91"
                  fill="none"
                  stroke={BUDDY_COLORS.ink}
                  strokeWidth={2.8}
                  strokeLinecap="round"
                />
                <Path
                  d="M73 99 Q76.5 104 80 99 Q83.5 104 87 99"
                  fill="none"
                  stroke={BUDDY_COLORS.ink}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              </G>
            ) : effectiveMood === "hungry" ? (
              <G>
                <Circle cx={63} cy={89} r={5.4} fill={BUDDY_COLORS.ink} />
                <Circle cx={61.2} cy={87} r={1.8} fill={BUDDY_COLORS.surface} />
                <Circle cx={97} cy={89} r={5.4} fill={BUDDY_COLORS.ink} />
                <Circle cx={95.2} cy={87} r={1.8} fill={BUDDY_COLORS.surface} />
                <Path
                  d="M56 81 Q62 84 68 82"
                  fill="none"
                  stroke={BUDDY_COLORS.muted}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
                <Path
                  d="M104 81 Q98 84 92 82"
                  fill="none"
                  stroke={BUDDY_COLORS.muted}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
                <Circle
                  cx={80}
                  cy={101}
                  r={3.5}
                  fill={BUDDY_COLORS.sakura300}
                  stroke={BUDDY_COLORS.ink}
                  strokeWidth={1.8}
                />
              </G>
            ) : (
              <G>
                <Circle cx={63} cy={88} r={5.8} fill={BUDDY_COLORS.ink} />
                <Circle cx={61} cy={86} r={2.1} fill={BUDDY_COLORS.surface} />
                <Circle cx={65} cy={90.5} r={1} fill={BUDDY_COLORS.surface} />
                <Circle cx={97} cy={88} r={5.8} fill={BUDDY_COLORS.ink} />
                <Circle cx={95} cy={86} r={2.1} fill={BUDDY_COLORS.surface} />
                <Circle cx={99} cy={90.5} r={1} fill={BUDDY_COLORS.surface} />
                <Path
                  d="M73 99 Q76.5 103.5 80 99 Q83.5 103.5 87 99"
                  fill="none"
                  stroke={BUDDY_COLORS.ink}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              </G>
            )}
          </G>

          {!compact && effectiveMood === "sleepy" && (
            <G>
              <SvgText
                x={124}
                y={48}
                fontSize={13}
                fontWeight="700"
                fill={BUDDY_COLORS.moodSleepy}
              >
                z
              </SvgText>
              <SvgText
                x={134}
                y={36}
                fontSize={16}
                fontWeight="700"
                fill={BUDDY_COLORS.moodSleepy}
                opacity={0.75}
              >
                Z
              </SvgText>
            </G>
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}
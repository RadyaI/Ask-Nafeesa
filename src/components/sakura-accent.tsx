import { View } from "react-native";

const PETAL_ANGLES = ["0deg", "72deg", "144deg", "216deg", "288deg"];

export function SakuraAccent() {
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      <View className="absolute -right-4 -top-4 h-28 w-28 items-center justify-center">
        {PETAL_ANGLES.map((angle) => (
          <View
            key={angle}
            style={{ transform: [{ rotate: angle }, { translateY: -18 }] }}
            className="absolute h-11 w-8 rounded-bl-sm rounded-br-full rounded-tl-full rounded-tr-full bg-sakura-200/75"
          />
        ))}
        <View className="h-3.5 w-3.5 rounded-full bg-primary-300/60" />
      </View>

      <View
        style={{ transform: [{ rotate: "35deg" }] }}
        className="absolute right-24 top-4 h-4 w-2.5 rounded-bl-none rounded-br-full rounded-tl-full rounded-tr-full bg-sakura-300/55"
      />
      <View
        style={{ transform: [{ rotate: "-25deg" }] }}
        className="absolute bottom-3 right-16 h-3.5 w-2 rounded-bl-none rounded-br-full rounded-tl-full rounded-tr-full bg-primary-200/55"
      />
    </View>
  );
}
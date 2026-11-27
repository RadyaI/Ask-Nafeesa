import { ActivityIndicator, Pressable, Text } from "react-native";

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "ghost";
  loading?: boolean;
  disabled?: boolean;
};

const container = {
  primary: "bg-primary-600 active:bg-primary-700",
  outline: "border border-primary-600 bg-transparent active:bg-primary-50",
  ghost: "bg-transparent active:bg-primary-50",
};
const label = {
  primary: "text-white",
  outline: "text-primary-600",
  ghost: "text-primary-600",
};

export function Button({ title, onPress, variant = "primary", loading, disabled }: Props) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      className={`h-12 flex-row items-center justify-center rounded-2xl px-5 ${container[variant]} ${
        isDisabled ? "opacity-60" : ""
      }`}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#fff" : "#B8285A"} />
      ) : (
        <Text className={`text-base font-semibold ${label[variant]}`}>{title}</Text>
      )}
    </Pressable>
  );
}

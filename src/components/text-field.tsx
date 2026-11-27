import { Text, TextInput, View, type TextInputProps } from "react-native";

type Props = TextInputProps & {
  label: string;
  error?: string | null;
};

export function TextField({ label, error, multiline, ...props }: Props) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <TextInput
        placeholderTextColor="#B5A8AE"
        autoCapitalize="none"
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        className={`rounded-2xl border bg-surface px-4 text-base text-ink ${
          multiline ? "min-h-[104px] py-3" : "h-12"
        } ${error ? "border-red-500" : "border-line"}`}
        {...props}
      />
      {error ? <Text className="text-xs text-red-600">{error}</Text> : null}
    </View>
  );
}
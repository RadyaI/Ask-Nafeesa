import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SakuraBackground } from "./sakura-background";

type Props = {
  children: ReactNode;
  scroll?: boolean;
  edges?: ("top" | "bottom" | "left" | "right")[];
  animated?: boolean;
};

export function Screen({
  children,
  scroll = false,
  edges = ["top", "left", "right"],
  animated = true,
}: Props) {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={edges} className="bg-canvas">
      {animated ? <SakuraBackground /> : null}
      {scroll ? (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1 }}
            className="px-6"
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View className="flex-1 px-6">{children}</View>
      )}
    </SafeAreaView>
  );
}
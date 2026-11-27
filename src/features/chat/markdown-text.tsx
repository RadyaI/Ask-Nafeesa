import { Fragment } from "react";
import { Text, View } from "react-native";

interface MarkdownTextProps {
  content: string;
  baseColorClass?: string;
}

function renderInline(text: string, baseColorClass: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <Text key={idx} className={`font-bold ${baseColorClass}`}>
          {token.slice(2, -2)}
        </Text>
      );
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return (
        <Text key={idx} className={`italic ${baseColorClass}`}>
          {token.slice(1, -1)}
        </Text>
      );
    }
    return <Fragment key={idx}>{token}</Fragment>;
  });
}

export function MarkdownText({
  content,
  baseColorClass = "text-ink",
}: MarkdownTextProps) {
  const cleaned = content.replace(/\[\[ESCALATE\]\]/g, "").trim();
  const lines = cleaned.split(/\r?\n/);

  return (
    <View className="gap-1.5">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <View key={index} className="h-1" />;
        }

        const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
          return (
            <Text
              key={index}
              className={`mt-1 text-sm font-bold leading-snug ${baseColorClass}`}
            >
              {renderInline(headingMatch[1], baseColorClass)}
            </Text>
          );
        }

        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <View key={index} className="flex-row items-start gap-2 pl-1">
              <Text className="text-sm font-bold leading-relaxed text-primary-600">
                •
              </Text>
              <Text className={`flex-1 text-sm leading-relaxed ${baseColorClass}`}>
                {renderInline(bulletMatch[1], baseColorClass)}
              </Text>
            </View>
          );
        }

        const numberedMatch = line.match(/^(\d+[.)])\s+(.+)$/);
        if (numberedMatch) {
          return (
            <View key={index} className="flex-row items-start gap-2 pl-1">
              <Text className="text-sm font-bold leading-relaxed text-primary-700">
                {numberedMatch[1]}
              </Text>
              <Text className={`flex-1 text-sm leading-relaxed ${baseColorClass}`}>
                {renderInline(numberedMatch[2], baseColorClass)}
              </Text>
            </View>
          );
        }

        return (
          <Text key={index} className={`text-sm leading-relaxed ${baseColorClass}`}>
            {renderInline(line, baseColorClass)}
          </Text>
        );
      })}
    </View>
  );
}
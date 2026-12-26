import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { usePendingQuestion } from "@/store/pending";
import { closeScreen } from "@/lib/screens";

/** Asks before something is removed. Open it with `confirm()`. */
export default function ConfirmSheet() {
  const accent = useThemeColor("accent");
  const question = usePendingQuestion((s) => s.question);
  if (!question) return null;

  const button = "flex-1 h-12 rounded-full items-center justify-center";
  return (
    <View className="px-6 pt-8 pb-safe-offset-4 items-center">
      <View className="w-14 h-14 rounded-full bg-accent/15 items-center justify-center mb-4">
        <Ionicons name="trash-outline" size={24} color={accent} />
      </View>
      <Text className="text-foreground text-xl font-bold text-center">{question.title}</Text>
      <Text numberOfLines={2} className="text-muted text-sm font-regular text-center mt-1.5">
        {question.text}
      </Text>

      <View className="flex-row gap-3 mt-7">
        <TouchableOpacity
          onPress={() => closeScreen()}
          activeOpacity={0.8}
          accessibilityRole="button"
          className={`${button} bg-white/10`}
        >
          <Text className="text-foreground text-[15px] font-semibold">Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            closeScreen();
            question.onConfirm();
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          className={`${button} bg-accent`}
        >
          <Text className="text-accent-foreground text-[15px] font-semibold">{question.action}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

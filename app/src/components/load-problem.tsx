import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { startPlayback } from "@/lib/nav";
import { useDownloadsStore } from "@/store/downloads";

/** Plays everything that is saved on the phone. Shows nothing when that is nothing. */
export function PlayDownloads({ className = "" }: { className?: string }) {
  const any = useDownloadsStore((s) => Object.keys(s.items).length > 0);
  if (!any) return null;
  return (
    <TouchableOpacity
      onPress={() => {
        const saved = Object.values(useDownloadsStore.getState().items);
        const tracks = saved.reverse().map((d) => d.track);
        startPlayback(tracks[0], tracks);
      }}
      activeOpacity={0.8}
      accessibilityRole="button"
      className={`h-11 px-5 rounded-full bg-white/10 flex-row items-center justify-center gap-2 ${className}`}
    >
      <Ionicons name="play" size={15} color="#fff" />
      <Text className="text-foreground text-sm font-semibold">Play downloads</Text>
    </TouchableOpacity>
  );
}

/** Shown in place of something that couldn't be loaded. */
export function LoadProblem({ title, text, onRetry }: { title: string; text: string; onRetry?: () => void }) {
  const muted = useThemeColor("muted");
  return (
    <View className="items-center pt-16 px-8">
      <View className="w-20 h-20 rounded-full bg-white/10 items-center justify-center mb-4">
        <Ionicons name="cloud-offline-outline" size={34} color={muted} />
      </View>
      <Text className="text-foreground text-lg font-bold text-center">{title}</Text>
      <Text className="text-muted text-sm font-regular text-center mt-1.5">{text}</Text>
      <View className="flex-row gap-3 mt-6">
        {onRetry && (
          <TouchableOpacity
            onPress={onRetry}
            activeOpacity={0.8}
            accessibilityRole="button"
            className="h-11 px-6 rounded-full bg-accent items-center justify-center"
          >
            <Text className="text-accent-foreground text-sm font-semibold">Try again</Text>
          </TouchableOpacity>
        )}
        <PlayDownloads />
      </View>
    </View>
  );
}

import { Text, TouchableOpacity, View } from "react-native";

/** Shown in place of the whole app when drawing it fails, so it can't rely on any of the app's providers. */
export function CrashScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <View className="flex-1 bg-background items-center justify-center px-8">
      <Text className="text-foreground text-lg font-bold text-center">Something went wrong</Text>
      <Text className="text-muted text-sm font-regular text-center mt-1.5">
        Mini Music ran into a problem. Your playlists and downloads are still on this phone.
      </Text>
      <TouchableOpacity
        onPress={onRetry}
        activeOpacity={0.8}
        accessibilityRole="button"
        className="h-11 px-6 mt-6 rounded-full bg-accent items-center justify-center"
      >
        <Text className="text-accent-foreground text-sm font-semibold">Try again</Text>
      </TouchableOpacity>
    </View>
  );
}

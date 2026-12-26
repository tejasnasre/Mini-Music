import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";

import { DownloadAllButton } from "@/components/download";
import { startPlayback } from "@/lib/nav";
import type { Track } from "@/types/track";

/** "Play all" and "Download all" for an album, a playlist or the favorites. */
export function ListActions({ tracks }: { tracks: Track[] }) {
  return (
    <View className="flex-row justify-center gap-3">
      <TouchableOpacity
        disabled={!tracks.length}
        onPress={() => startPlayback(tracks[0], tracks)}
        activeOpacity={0.8}
        accessibilityRole="button"
        className="flex-row items-center bg-accent rounded-full px-6 py-3"
      >
        <Ionicons name="play" size={18} color="#000" />
        <Text className="text-accent-foreground font-bold ml-2">Play all</Text>
      </TouchableOpacity>
      <DownloadAllButton tracks={tracks} />
    </View>
  );
}

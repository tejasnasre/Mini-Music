import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { downloadSongs } from "@/lib/downloads";
import { countSongs, formatSize } from "@/lib/format";
import { closeScreen } from "@/lib/screens";
import { usePendingDownloads } from "@/store/pending";
import { QUALITIES } from "@/store/settings";

/** Lists the audio qualities with the size each one comes to. */
export default function DownloadSheet() {
  const muted = useThemeColor("muted");
  const tracks = usePendingDownloads((s) => s.tracks);
  const seconds = tracks.reduce((sum, t) => sum + t.duration, 0);

  return (
    <View className="px-6 pt-6 pb-safe-offset-4">
      <Text className="text-foreground text-xl font-bold">Download quality</Text>
      <Text numberOfLines={1} className="text-muted text-sm font-regular mt-1 mb-3">
        {tracks.length === 1 ? tracks[0].title : countSongs(tracks.length)}
      </Text>

      {QUALITIES.map((quality) => (
        <TouchableOpacity
          key={quality}
          onPress={() => {
            closeScreen();
            void downloadSongs(tracks, quality);
          }}
          activeOpacity={0.7}
          accessibilityRole="button"
          className="flex-row items-center h-14"
        >
          <Ionicons name="download-outline" size={20} color={muted} />
          <Text className="text-foreground text-[15px] font-medium ml-4">
            {quality.replace("kbps", " kbps")}
          </Text>
          {quality === "320kbps" && (
            <View className="ml-2 rounded-md bg-warning px-1.5 py-0.5">
              <Text className="text-warning-foreground text-[10px] font-bold">HQ</Text>
            </View>
          )}
          <Text className="flex-1 text-right text-muted text-sm font-regular">
            about {formatSize((seconds * parseInt(quality, 10) * 1000) / 8)}
          </Text>
        </TouchableOpacity>
      ))}
      <Text className="text-muted text-xs font-regular mt-2">
        Set a default in Settings to skip this step.
      </Text>
    </View>
  );
}

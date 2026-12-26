import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { StatusBar } from "expo-status-bar";

import { confirmRemoveDownload } from "@/components/download";
import { List } from "@/components/lists";
import { Empty, Header, IconButton, TrackItem } from "@/components/ui";
import { cancelDownloads } from "@/lib/downloads";
import { countSongs, formatSize } from "@/lib/format";
import { startPlayback } from "@/lib/nav";
import { useDownloadsStore } from "@/store/downloads";

export default function DownloadsScreen() {
  const jobs = useDownloadsStore((s) => s.jobs);
  const items = useDownloadsStore((s) => s.items);
  const saved = Object.values(items).reverse();
  const tracks = saved.map((d) => d.track);
  const bytes = saved.reduce((sum, d) => sum + d.size, 0);

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <Header
        title="Downloads"
        subtitle={saved.length ? `${countSongs(saved.length)} · ${formatSize(bytes)}` : undefined}
      />
      <List
        data={saved}
        keyExtractor={(d) => d.track.id}
        estimatedItemSize={78}
        ListHeaderComponent={
          jobs.length > 0 ? (
            <View className="flex-row items-center mb-4 rounded-2xl bg-white/10 p-4">
              <ActivityIndicator size="small" color="#fff" />
              <View className="flex-1 mx-3">
                <Text numberOfLines={1} className="text-foreground text-sm font-semibold">
                  {jobs[0].track.title}
                </Text>
                <Text className="text-muted text-xs font-regular mt-0.5">
                  {jobs.length > 1 ? `${countSongs(jobs.length - 1)} waiting` : "Downloading"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={cancelDownloads}
                accessibilityRole="button"
                className="rounded-full bg-white/10 px-4 py-2"
              >
                <Text className="text-foreground text-xs font-semibold">Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        ListEmptyComponent={
          jobs.length === 0 ? (
            <Empty
              icon="download-outline"
              text="Nothing downloaded yet. Use the download button in the player or on an album to play songs offline."
            />
          ) : null
        }
        renderItem={({ item: d }) => (
          <TrackItem
            track={d.track}
            detail={`${d.quality.replace("kbps", " kbps")} · ${formatSize(d.size)}`}
            onPress={() => startPlayback(d.track, tracks)}
            right={
              <IconButton
                icon="trash-outline"
                label={`Remove ${d.track.title} from downloads`}
                size={18}
                color="#8b8e95"
                className="w-9 h-11 items-center justify-center"
                onPress={() => confirmRemoveDownload(d.track)}
              />
            }
          />
        )}
      />
    </View>
  );
}

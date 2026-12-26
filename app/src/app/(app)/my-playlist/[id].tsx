import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams } from "expo-router";
import { useThemeColor } from "heroui-native/hooks";

import { usePlaylistsStore } from "@/store/playlists";
import { countSongs } from "@/lib/format";
import { startPlayback } from "@/lib/nav";
import { List } from "@/components/lists";
import { ListActions } from "@/components/list-actions";
import { Empty, Header, IconButton, SongMenuButton, TrackItem } from "@/components/ui";

export default function MyPlaylistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const muted = useThemeColor("muted");
  const playlist = usePlaylistsStore((s) => s.playlists.find((p) => p.id === id));
  const removeTrack = usePlaylistsStore((s) => s.removeTrack);

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="auto" />
      <Header title={playlist?.name ?? "Playlist"} subtitle={countSongs(playlist?.tracks.length ?? 0)} />
      <List
        data={playlist?.tracks ?? []}
        keyExtractor={(t) => t.id}
        estimatedItemSize={78}
        ListEmptyComponent={
          <Empty icon="musical-notes" text="Empty. Use the + button in the player to add songs." />
        }
        ListHeaderComponent={
          playlist?.tracks.length ? (
            <View className="mb-4">
              <ListActions tracks={playlist.tracks} />
            </View>
          ) : null
        }
        renderItem={({ item: t }) => (
          <TrackItem
            track={t}
            onPress={() => startPlayback(t, playlist?.tracks ?? [t])}
            right={
              <>
                <SongMenuButton track={t} />
                <IconButton
                  icon="close"
                  label={`Remove ${t.title} from this playlist`}
                  size={18}
                  color={muted}
                  className="w-9 h-11 items-center justify-center"
                  onPress={() => removeTrack(id, t.id)}
                />
              </>
            }
          />
        )}
      />
    </View>
  );
}

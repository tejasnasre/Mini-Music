import { View, Text, Pressable, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { List } from "@/components/lists";
import { ListActions } from "@/components/list-actions";
import { RowCover, SongMenuButton } from "@/components/ui";
import { useFavoritesStore } from "@/store/favorites";
import { startPlayback } from "@/lib/nav";
import { useNeedsInternet } from "@/lib/network";
import { closeScreen } from "@/lib/screens";
import type { Track } from "@/types/track";

function FavoriteRow({
  track,
  onPlay,
  onRemove,
}: {
  track: Track;
  onPlay: () => void;
  onRemove: () => void;
}) {
  const mutedColor = useThemeColor("muted");
  const needsInternet = useNeedsInternet(track.id);

  return (
    <Pressable
      onPress={onPlay}
      style={{ opacity: needsInternet ? 0.4 : 1 }}
      className="mb-3 rounded-3xl bg-white/10 p-3"
    >
      <View className="flex-row items-center">
        <RowCover uri={track.cover_image} size={64} radius={16} />

        <View className="flex-1 ml-4">
          <Text numberOfLines={1} className="text-foreground text-base font-bold">
            {track.title}
          </Text>
          <Text numberOfLines={1} className="text-muted text-xs mt-1 font-regular">
            {track.artists.map((a) => a.name).join(", ")}
          </Text>
          <View className="flex-row items-center gap-2 mt-2">
            <Text className="text-muted text-[11px] font-semibold">{track.genre?.[0] ?? "Music"}</Text>
            <View className="w-1 h-1 rounded-full bg-muted opacity-50" />
            <Text className="text-muted text-[11px] font-semibold">{track.duration_formatted}</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation?.();
            onRemove();
          }}
          className="w-11 h-11 rounded-full bg-background items-center justify-center ml-2"
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${track.title} from favorites`}
        >
          <Ionicons name="heart" size={22} color="#d66666" />
        </TouchableOpacity>

        <SongMenuButton track={track} color={mutedColor} />
      </View>
    </Pressable>
  );
}

export default function FavoritesScreen() {
  const tracksMap = useFavoritesStore((s) => s.tracks);
  const { removeFavorite } = useFavoritesStore.getState();
  const mutedColor = useThemeColor("muted");
  const favorites = Object.values(tracksMap);

  const playFavorite = (track: Track) => {
    startPlayback(track, favorites);
  };

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="auto" />

      <View className="flex-row items-center justify-between px-6 pt-safe-offset-2 pb-5">
        <View className="w-11 h-11" />

        <View className="items-center">
          <Text className="text-foreground text-lg font-bold">Favorites</Text>
          <Text className="text-muted text-xs font-regular mt-0.5">
            {favorites.length} saved {favorites.length === 1 ? "track" : "tracks"}
          </Text>
        </View>

        <View className="w-11 h-11 rounded-full bg-white/10 items-center justify-center">
          <Ionicons name="heart" size={21} color="#d66666" />
        </View>
      </View>

      {favorites.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8 pb-safe-offset-8">
          <View className="w-24 h-24 rounded-full bg-white/10 items-center justify-center mb-5">
            <Ionicons name="heart-outline" size={42} color={mutedColor} />
          </View>
          <Text className="text-foreground text-xl font-bold">No favorites yet</Text>
          <Text className="text-muted text-sm font-regular text-center mt-2 leading-5">
            Tap the heart icon on the player to save songs here for quick access.
          </Text>
          <TouchableOpacity onPress={() => closeScreen()} className="mt-8 bg-accent px-6 py-3 rounded-2xl">
            <Text className="text-accent-foreground text-sm font-bold">Discover music</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <List
          data={favorites}
          keyExtractor={(t) => t.id}
          estimatedItemSize={100}
          ListHeaderComponent={
            <View className="mb-4">
              <ListActions tracks={favorites} />
            </View>
          }
          renderItem={({ item }) => (
            <FavoriteRow
              track={item}
              onPlay={() => playFavorite(item)}
              onRemove={() => removeFavorite(item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";

import { RowCover } from "@/components/ui";
import { confirmRemoveDownload, useDownloadState } from "@/components/download";
import { openAddToPlaylist, openArtist, openCollection, startDownload } from "@/lib/nav";
import { closeScreen } from "@/lib/screens";
import { useFavoritesStore } from "@/store/favorites";
import { usePendingTrack } from "@/store/pending";
import type { Track } from "@/types/track";

function MenuRow({
  icon,
  label,
  color = "#fff",
  disabled = false,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  color?: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={() => {
        closeScreen();
        onPress();
      }}
      activeOpacity={0.7}
      accessibilityRole="button"
      className="flex-row items-center h-14"
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Ionicons name={icon} size={22} color={color} />
      <Text numberOfLines={1} className="flex-1 text-foreground text-[15px] font-medium ml-4">
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function SongMenu({ track }: { track: Track }) {
  const liked = useFavoritesStore((s) => Boolean(s.tracks[track.id]));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const download = useDownloadState(track.id);
  const { album_id } = track;

  return (
    <View className="px-6 pt-6 pb-safe-offset-4">
      <View className="flex-row items-center mb-3">
        <RowCover uri={track.cover_image} size={52} />
        <View className="flex-1 ml-3">
          <Text numberOfLines={1} className="text-foreground text-base font-bold">
            {track.title}
          </Text>
          <Text numberOfLines={1} className="text-muted text-xs font-regular mt-0.5">
            {track.artists.map((a) => a.name).join(", ")}
          </Text>
        </View>
      </View>

      <MenuRow
        icon={liked ? "heart" : "heart-outline"}
        color={liked ? "#d66666" : "#fff"}
        label={liked ? "Remove from favorites" : "Add to favorites"}
        onPress={() => toggleFavorite(track)}
      />
      <MenuRow
        icon="add-circle-outline"
        label="Add to playlist"
        onPress={() => openAddToPlaylist(track)}
      />
      {download === "saved" ? (
        <MenuRow
          icon="checkmark-circle"
          color="#ebc173"
          label="Remove download"
          onPress={() => confirmRemoveDownload(track)}
        />
      ) : (
        <MenuRow
          icon="download-outline"
          label={download === "waiting" ? "Downloading…" : "Download"}
          disabled={download === "waiting"}
          onPress={() => startDownload([track])}
        />
      )}
      {album_id ? (
        <MenuRow
          icon="disc-outline"
          label="Go to album"
          onPress={() => openCollection({ kind: "album", id: album_id })}
        />
      ) : null}
      {track.artists.slice(0, 2).map((a) =>
        a.id ? (
          <MenuRow
            key={a.id}
            icon="person-outline"
            label={`Go to ${a.name}`}
            onPress={() => openArtist(a)}
          />
        ) : null,
      )}
    </View>
  );
}

export default function SongMenuSheet() {
  const track = usePendingTrack((s) => s.track);
  return track ? <SongMenu track={track} /> : null;
}

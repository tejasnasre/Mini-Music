import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";

import { IconButton } from "@/components/ui";
import { removeDownload } from "@/lib/downloads";
import { startDownload } from "@/lib/nav";
import { openScreen } from "@/lib/screens";
import { useDownloadsStore } from "@/store/downloads";
import { confirm } from "@/store/pending";
import type { Track } from "@/types/track";

export function useDownloadState(id: string): "none" | "waiting" | "saved" {
  return useDownloadsStore((s) =>
    s.items[id] ? "saved" : s.jobs.some((j) => j.track.id === id) ? "waiting" : "none",
  );
}

export function confirmRemoveDownload(track: Track) {
  confirm({
    title: "Remove download?",
    text: track.title,
    action: "Remove",
    onConfirm: () => removeDownload(track.id),
  });
}

export function DownloadButton({ track }: { track: Track }) {
  const state = useDownloadState(track.id);
  if (state === "waiting") {
    return (
      <View
        className="w-11 h-11 items-center justify-center"
        accessible
        accessibilityLabel={`Downloading ${track.title}`}
      >
        <ActivityIndicator size="small" color="#fff" />
      </View>
    );
  }
  return state === "saved" ? (
    <IconButton
      icon="checkmark-circle"
      label="Remove download"
      size={26}
      color="#ebc173"
      onPress={() => confirmRemoveDownload(track)}
    />
  ) : (
    <IconButton
      icon="download-outline"
      label="Download"
      size={25}
      color="#ffffffcc"
      onPress={() => startDownload([track])}
    />
  );
}

/** Downloads a whole list, or shows how far that has come. */
export function DownloadAllButton({ tracks }: { tracks: Track[] }) {
  const items = useDownloadsStore((s) => s.items);
  const jobs = useDownloadsStore((s) => s.jobs);
  const ids = new Set(tracks.map((t) => t.id));
  const waiting = jobs.filter((j) => ids.has(j.track.id)).length;
  const saved = tracks.filter((t) => items[t.id]).length;
  const done = saved === tracks.length;

  return (
    <TouchableOpacity
      disabled={!tracks.length || done}
      onPress={() => (waiting ? openScreen("/(app)/downloads") : startDownload(tracks))}
      activeOpacity={0.8}
      accessibilityRole="button"
      className="flex-row items-center rounded-full bg-white/10 px-5 py-3"
    >
      {waiting ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <Ionicons
          name={done ? "checkmark-circle" : "download-outline"}
          size={18}
          color={done ? "#ebc173" : "#fff"}
        />
      )}
      <Text className="text-foreground font-bold ml-2">
        {waiting ? `${saved} of ${tracks.length}` : done ? "Downloaded" : "Download all"}
      </Text>
    </TouchableOpacity>
  );
}

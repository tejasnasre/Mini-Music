import { useEffect, useRef } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import type { LegendListRef } from "@legendapp/list/react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { List } from "@/components/lists";
import { RowCover, SongMenuButton } from "@/components/ui";
import { useNeedsInternet } from "@/lib/network";
import { usePlayerStore } from "@/store/player";
import { useSettingsStore } from "@/store/settings";
import type { Track } from "@/types/track";

function QueueRow({ track, index }: { track: Track; index: number }) {
  const on = usePlayerStore((s) => s.currentTrack?.id === track.id);
  const needsInternet = useNeedsInternet(track.id);
  return (
    <Pressable
      onPress={() => usePlayerStore.getState().playIndex(index)}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={{ opacity: needsInternet ? 0.4 : 1 }}
      className={`flex-row items-center rounded-2xl p-2 ${on ? "bg-white/15" : ""}`}
    >
      <RowCover uri={track.cover_image} size={48} />
      <View className="flex-1 mx-3">
        <Text numberOfLines={1} className="text-white text-sm font-semibold">
          {track.title}
        </Text>
        <Text numberOfLines={1} className="text-white/60 text-xs font-regular mt-0.5">
          {track.artists.map((a) => a.name).join(", ")}
        </Text>
      </View>
      {on ? (
        <Ionicons name="volume-high" size={16} color="#fff" />
      ) : (
        <Text className="text-white/60 text-xs font-regular">{track.duration_formatted}</Text>
      )}
      <SongMenuButton track={track} color="#ffffff99" />
    </Pressable>
  );
}

export function QueuePane() {
  const accent = useThemeColor("accent");
  const queue = usePlayerStore((s) => s.queue);
  const autoAdd = useSettingsStore((s) => s.autoAddSimilar);
  // Keep the playing song in view, with the one before it above
  const top = usePlayerStore((s) =>
    Math.max(s.queue.findIndex((t) => t.id === s.currentTrack?.id) - 1, 0),
  );
  const list = useRef<LegendListRef>(null);
  const shown = useRef(top);
  useEffect(() => {
    if (shown.current === top) return;
    shown.current = top;
    void list.current?.scrollToIndex({ index: top, animated: true });
  }, [top]);

  return (
    <View className="flex-1 mb-4">
      <View className="mx-5 mb-2 rounded-2xl bg-white/10 px-4 py-2 flex-row items-center">
        <Text className="flex-1 text-white text-sm font-medium">Auto add similar songs to queue</Text>
        <Switch
          value={autoAdd}
          onValueChange={(autoAddSimilar) => {
            useSettingsStore.setState({ autoAddSimilar });
            if (autoAddSimilar) void usePlayerStore.getState().addSimilar();
          }}
          accessibilityLabel="Auto add similar songs to queue"
          trackColor={{ true: accent, false: "#666a75" }}
          thumbColor="#ffffff"
        />
      </View>

      <List
        ref={list}
        data={queue}
        keyExtractor={(t) => t.id}
        estimatedItemSize={64}
        initialScrollIndex={top}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 0 }}
        renderItem={({ item, index }) => <QueueRow track={item} index={index} />}
      />
    </View>
  );
}

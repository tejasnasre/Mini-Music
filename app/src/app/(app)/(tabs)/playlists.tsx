import { View, Text, TextInput, Pressable, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { countSongs } from "@/lib/format";
import { openScreen } from "@/lib/screens";
import { useDownloadsStore } from "@/store/downloads";
import { confirm } from "@/store/pending";
import { usePlaylistsStore } from "@/store/playlists";
import { List } from "@/components/lists";
import { Empty, Header } from "@/components/ui";

export default function PlaylistsScreen() {
  const accent = useThemeColor("accent");
  const muted = useThemeColor("muted");
  const playlists = usePlaylistsStore((s) => s.playlists);
  const { create, remove } = usePlaylistsStore.getState();
  const downloads = useDownloadsStore((s) => Object.keys(s.items).length);
  const waiting = useDownloadsStore((s) => s.jobs.length);
  const [name, setName] = useState("");

  const add = () => {
    if (!name.trim()) return;
    create(name);
    setName("");
  };

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="auto" />
      <Header tab title="Playlists" subtitle={`${playlists.length} created`} />
      <View className="mx-6 mb-4 flex-row items-center gap-2">
        <TextInput
          value={name}
          onChangeText={setName}
          onSubmitEditing={add}
          placeholder="New playlist name"
          placeholderTextColor={muted}
          className="flex-1 h-12 rounded-full bg-white/10 px-5 text-foreground"
        />
        <TouchableOpacity
          onPress={add}
          className="w-12 h-12 rounded-full bg-accent items-center justify-center"
        >
          <Ionicons name="add" size={24} color="#000" />
        </TouchableOpacity>
      </View>
      <List
        data={playlists}
        keyExtractor={(p) => p.id}
        estimatedItemSize={78}
        ListHeaderComponent={
          <Pressable
            onPress={() => openScreen("/(app)/downloads")}
            accessibilityRole="button"
            className="flex-row items-center mb-2.5 rounded-2xl bg-white/10 p-4"
          >
            <Ionicons name="download-outline" size={22} color={accent} />
            <View className="flex-1 ml-3">
              <Text className="text-foreground font-semibold">Downloads</Text>
              <Text className="text-muted text-xs font-regular">
                {countSongs(downloads)}
                {waiting ? ` · ${waiting} downloading` : ""}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={muted} />
          </Pressable>
        }
        ListEmptyComponent={<Empty icon="list" text="No playlists yet. Create one above." />}
        ListFooterComponent={
          playlists.length > 0 ? (
            <Text className="text-muted text-[11px] text-center mt-2">
              Long-press a playlist to delete it
            </Text>
          ) : null
        }
        renderItem={({ item: p }) => (
          <Pressable
            onPress={() => openScreen({ pathname: "/(app)/my-playlist/[id]", params: { id: p.id } })}
            onLongPress={() =>
              confirm({
                title: "Delete playlist?",
                text: p.name,
                action: "Delete",
                onConfirm: () => remove(p.id),
              })
            }
            className="flex-row items-center mb-2.5 rounded-2xl bg-white/10 p-4"
          >
            <Ionicons name="musical-notes" size={22} color={accent} />
            <View className="flex-1 ml-3">
              <Text className="text-foreground font-semibold">{p.name}</Text>
              <Text className="text-muted text-xs font-regular">
                {p.tracks.length} {p.tracks.length === 1 ? "song" : "songs"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={muted} />
          </Pressable>
        )}
      />
    </View>
  );
}

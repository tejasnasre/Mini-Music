import {
  View,
  Text,
  Pressable,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";

import { List } from "@/components/lists";
import { RowCover } from "@/components/ui";
import { usePlaylistsStore } from "@/store/playlists";
import { usePlayerStore } from "@/store/player";
import { useFavoritesStore } from "@/store/favorites";
import { usePendingTrack } from "@/store/pending";
import { closeScreen } from "@/lib/screens";

export default function AddToPlaylist() {
  const { trackId } = useLocalSearchParams<{ trackId: string }>();
  const accent = useThemeColor("accent");
  const muted = useThemeColor("muted");
  const pending = usePendingTrack((s) => s.track);
  const inQueue = usePlayerStore((s) => s.trackMap[trackId ?? ""]);
  const fav = useFavoritesStore((s) => s.tracks[trackId ?? ""]);
  const track = pending && pending.id === trackId ? pending : (inQueue ?? fav);

  const playlists = usePlaylistsStore((s) => s.playlists);
  const create = usePlaylistsStore((s) => s.create);
  const addTrack = usePlaylistsStore((s) => s.addTrack);
  const removeTrack = usePlaylistsStore((s) => s.removeTrack);
  const [name, setName] = useState("");

  const createAndAdd = () => {
    if (!name.trim() || !track) return;
    addTrack(create(name), track);
    setName("");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-background"
    >
      <View className="items-center pt-safe-offset-2">
        <View className="w-10 h-1 rounded-full bg-white/25" />
      </View>

      <View className="flex-row items-center px-6 pt-5 pb-4">
        {track ? <RowCover uri={track.cover_image} size={52} /> : null}
        <View className="flex-1 ml-3">
          <Text className="text-foreground text-xl font-bold">Add to playlist</Text>
          <Text numberOfLines={1} className="text-muted text-xs font-regular mt-0.5">
            {track?.title ?? "Song unavailable"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => closeScreen()}
          className="h-9 px-4 rounded-full bg-white/10 items-center justify-center"
        >
          <Text className="text-foreground text-xs font-semibold">Done</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-row items-center gap-2 px-6 mb-4">
        <TextInput
          value={name}
          onChangeText={setName}
          onSubmitEditing={createAndAdd}
          placeholder="Create new playlist"
          placeholderTextColor={muted}
          returnKeyType="done"
          className="flex-1 h-12 rounded-full bg-white/10 px-5 text-foreground"
        />
        <TouchableOpacity
          onPress={createAndAdd}
          disabled={!name.trim() || !track}
          className={`w-12 h-12 rounded-full items-center justify-center ${name.trim() ? "bg-accent" : "bg-white/10"}`}
        >
          <Ionicons name="add" size={24} color={name.trim() ? "#fff" : muted} />
        </TouchableOpacity>
      </View>

      <List
        data={playlists}
        keyExtractor={(p) => p.id}
        estimatedItemSize={78}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 64 }}
        ListEmptyComponent={
          <View className="items-center pt-12 px-6">
            <View className="w-16 h-16 rounded-full bg-white/10 items-center justify-center mb-3">
              <Ionicons name="albums-outline" size={28} color={muted} />
            </View>
            <Text className="text-foreground text-base font-bold">No playlists yet</Text>
            <Text className="text-muted text-sm font-regular text-center mt-1">
              Name one above to create it and add this song.
            </Text>
          </View>
        }
        renderItem={({ item: p }) => {
          const has = p.tracks.some((t) => t.id === trackId);
          return (
            <Pressable
              onPress={() => {
                if (!track) return;
                if (has) removeTrack(p.id, track.id);
                else addTrack(p.id, track);
              }}
              className="flex-row items-center mb-2.5 rounded-2xl bg-white/10 p-4"
            >
              <View className="flex-1">
                <Text numberOfLines={1} className="text-foreground font-semibold">
                  {p.name}
                </Text>
                <Text className="text-muted text-xs font-regular mt-0.5">
                  {p.tracks.length} {p.tracks.length === 1 ? "song" : "songs"}
                </Text>
              </View>
              <Ionicons
                name={has ? "checkmark-circle" : "add-circle-outline"}
                size={24}
                color={has ? accent : muted}
              />
            </Pressable>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

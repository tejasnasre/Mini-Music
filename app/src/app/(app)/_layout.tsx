import { View, Text, Pressable, TouchableOpacity } from "react-native";
import { Stack, router, useSegments } from "expo-router";
import { useIsPlaying } from "@rntp/player";
import type { LucideIcon } from "lucide-react-native";
// One file per icon: the package's main entry would bundle every Lucide icon
import Compass from "lucide-react-native/icons/compass";
import Heart from "lucide-react-native/icons/heart";
import ListMusic from "lucide-react-native/icons/list-music";
import Search from "lucide-react-native/icons/search";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useRef, useState, type ComponentRef } from "react";
import { BlurTargetProvider, BlurTargetView, Glass, IconButton, RowCover } from "@/components/ui";
import { usePlaybackProgress } from "@/lib/progress";
import { openScreen } from "@/lib/screens";
import { useFavoritesStore } from "@/store/favorites";
import { useCanSkip, usePlayerStore } from "@/store/player";
import type { Track } from "@/types/track";

const TABS: { name: string; label: string; href: string; Icon: LucideIcon }[] = [
  { name: "index", label: "Discover", href: "/(app)/(tabs)", Icon: Compass },
  { name: "search", label: "Search", href: "/(app)/(tabs)/search", Icon: Search },
  { name: "favorites", label: "Favorites", href: "/(app)/(tabs)/favorites", Icon: Heart },
  { name: "playlists", label: "Playlists", href: "/(app)/(tabs)/playlists", Icon: ListMusic },
];

/** Screens that take over the whole display. */
const FULL_SCREEN = ["player", "add-to-playlist"];

function ProgressLine({ track }: { track: Track }) {
  const { position, duration } = usePlaybackProgress(1);
  // Android reports a negative length until it knows the real one
  const total = duration > 0 ? duration : track.duration;
  const played = total > 0 ? Math.min(position / total, 1) : 0;
  return (
    <View className="absolute top-0 left-0 right-0 h-0.5 bg-white/15">
      <View className="h-0.5 bg-accent" style={{ width: `${played * 100}%` }} />
    </View>
  );
}

function MiniPlayer({ track }: { track: Track }) {
  const { togglePlay, skipToNext, skipToPrevious } = usePlayerStore.getState();
  const canSkip = useCanSkip();
  const isPlaying = useIsPlaying();
  const liked = useFavoritesStore((s) => Boolean(s.tracks[track.id]));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const button = "w-9 h-11 items-center justify-center";

  return (
    <Pressable
      onPress={() => openScreen("/(app)/player")}
      className="mx-3 mt-2.5 h-[62px] rounded-2xl bg-white/10 flex-row items-center pl-2 pr-2 overflow-hidden"
    >
      <ProgressLine track={track} />
      <RowCover uri={track.cover_image} size={48} />
      <View className="flex-1 mx-3">
        <Text numberOfLines={1} className="text-white text-sm font-medium">
          {track.title}
        </Text>
        <Text numberOfLines={1} className="text-white/60 text-xs font-regular mt-0.5">
          {track.artists.map((a) => a.name).join(", ")}
        </Text>
      </View>
      <IconButton
        icon={liked ? "heart" : "heart-outline"}
        label={liked ? "Remove from favorites" : "Add to favorites"}
        size={20}
        className={button}
        onPress={() => toggleFavorite(track)}
      />
      <IconButton
        icon="play-skip-back"
        label="Previous song"
        size={20}
        className={button}
        disabled={!canSkip.previous}
        onPress={() => void skipToPrevious()}
      />
      <IconButton
        icon={isPlaying ? "pause" : "play"}
        label={isPlaying ? "Pause" : "Play"}
        size={24}
        className={button}
        onPress={() => void togglePlay()}
      />
      <IconButton
        icon="play-skip-forward"
        label="Next song"
        size={20}
        className={button}
        disabled={!canSkip.next}
        onPress={() => void skipToNext()}
      />
    </Pressable>
  );
}

/** Mini player on every screen, with the tabs under it on the main ones. */
function BottomBar({ route }: { route: string }) {
  const insets = useSafeAreaInsets();
  const track = usePlayerStore((s) => s.currentTrack);
  const showTabs = TABS.some((t) => t.name === route);
  if (FULL_SCREEN.includes(route) || (!showTabs && !track)) return null;

  return (
    <Glass
      intensity={60}
      tint="rgba(35,38,44,0.55)"
      style={{ position: "absolute", bottom: 0, left: 0, right: 0, paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {track && <MiniPlayer track={track} />}
      {showTabs && (
        <View className="flex-row items-center justify-around pt-1.5 pb-0.5">
          {TABS.map((t) => {
            const on = route === t.name;
            return (
              <TouchableOpacity
                key={t.name}
                onPress={() => !on && router.navigate(t.href as never)}
                activeOpacity={0.7}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: on }}
                className="w-16 h-11 items-center justify-center"
              >
                <t.Icon size={26} strokeWidth={on ? 2.5 : 2} color={on ? "#ffffff" : "#8b8e95"} />
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </Glass>
  );
}

/** Name of the open screen. A sheet from the root stack leaves it on the screen underneath. */
function useRoute(): string {
  const segments = useSegments() as string[];
  const [route, setRoute] = useState("index");
  // artist/[id] and the like are named by their folder
  const [, name = "index", tab = "index"] = segments;
  const now = segments[0] !== "(app)" ? route : name === "(tabs)" ? tab : name;
  if (now !== route) setRoute(now);
  return now;
}

export default function AppLayout() {
  const route = useRoute();
  const blurTarget = useRef<ComponentRef<typeof View>>(null);

  return (
    <BlurTargetProvider value={blurTarget}>
    <View className="flex-1 bg-background">
      <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
      <BlurTargetProvider value={null}>
      <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="artist/[id]" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="downloads" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="whats-new" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="about" options={{ animation: "slide_from_right" }} />
        <Stack.Screen
          name="add-to-playlist"
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
        <Stack.Screen
          name="player"
          options={{ presentation: "modal", animation: "slide_from_bottom", gestureEnabled: true }}
        />
      </Stack>
      </BlurTargetProvider>
      </BlurTargetView>
      <BottomBar route={route} />
    </View>
    </BlurTargetProvider>
  );
}

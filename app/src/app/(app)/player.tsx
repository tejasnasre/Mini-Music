import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  Platform,
} from "react-native";
import { VolumeManager } from "react-native-volume-manager";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import TrackPlayer, { useActiveMediaItem } from "@rntp/player";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { Slider } from "heroui-native/slider";
import { useThemeColor } from "heroui-native/hooks";

import { DownloadButton } from "@/components/download";
import { Controls } from "@/components/player/controls";
import { SwipeableCover } from "@/components/player/cover";
import { LyricsPane } from "@/components/player/lyrics";
import { QueuePane } from "@/components/player/queue";
import { GradientBackground, IconButton } from "@/components/ui";
import { openAddToPlaylist, openArtist, openSongMenu } from "@/lib/nav";
import { api } from "@/lib/api";
import { smallCover } from "@/lib/format";
import { closeScreen } from "@/lib/screens";
import { useFavoritesStore } from "@/store/favorites";
import { usePlayerStore } from "@/store/player";
import { useSettingsStore, type PlayerTab } from "@/store/settings";
import type { Track } from "@/types/track";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

function volumeIcon(v: number): IoniconName {
  if (v === 0) return "volume-off";
  if (v < 0.35) return "volume-low";
  if (v < 0.7) return "volume-medium";
  return "volume-high";
}

function ControlsPanel({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [volume, setVolumeState] = useState(1);
  const draggingRef = useRef(false);
  const foregroundColor = useThemeColor("foreground");
  const mutedColor = useThemeColor("muted");

  useEffect(() => {
    if (!visible) return;

    let mounted = true;

    const syncVolume = async () => {
      try {
        if (Platform.OS === "web") {
          setVolumeState(TrackPlayer.getVolume());
          return;
        }

        TrackPlayer.setVolume(1);
        await VolumeManager.showNativeVolumeUI({ enabled: false });
        const { volume } = await VolumeManager.getVolume();
        if (mounted) setVolumeState(volume);
      } catch {
        if (mounted) setVolumeState(1);
      }
    };

    void syncVolume();

    const subscription =
      Platform.OS !== "web"
        ? VolumeManager.addVolumeListener(({ volume }) => {
            if (mounted && !draggingRef.current) setVolumeState(volume);
          })
        : null;

    return () => {
      mounted = false;
      subscription?.remove();
      if (Platform.OS !== "web") {
        void VolumeManager.showNativeVolumeUI({ enabled: true });
      }
    };
  }, [visible]);

  if (!visible) return null;

  const applyVolume = (v: number) => {
    const clamped = Math.max(0, Math.min(v, 1));
    setVolumeState(clamped);
    if (Platform.OS === "web") {
      TrackPlayer.setVolume(clamped);
    } else {
      void VolumeManager.setVolume(clamped);
    }
  };

  const handleSliderChange = (value: number | number[]) => {
    draggingRef.current = true;
    applyVolume((value as number) / 100);
  };

  const handleSliderChangeEnd = (value: number | number[]) => {
    draggingRef.current = false;
    applyVolume((value as number) / 100);
  };

  return (
    <View className="absolute inset-0 justify-end">
      <Pressable onPress={onClose} className="absolute inset-0 bg-black/60" />

      <View className="max-h-[78%] rounded-t-[30px] bg-overlay px-6 pt-4 pb-safe-offset-5">
        <View className="items-center mb-5">
          <View className="w-10 h-1 rounded-full bg-field-background" />
        </View>

        <View className="flex-row items-center justify-between mb-5">
          <Text className="text-foreground text-lg font-bold">Controls</Text>
          <TouchableOpacity
            onPress={onClose}
            className="w-9 h-9 rounded-full bg-field-background items-center justify-center"
          >
            <Ionicons name="close" size={18} color={foregroundColor} />
          </TouchableOpacity>
        </View>

        <View className="rounded-3xl bg-background p-4 mb-4">
          <View className="flex-row items-center gap-3">
            <Ionicons name={volumeIcon(volume)} size={22} color={mutedColor} />
            <View className="flex-1 py-1">
              <Slider
                value={Math.round(volume * 100)}
                minValue={0}
                maxValue={100}
                step={1}
                onChange={handleSliderChange}
                onChangeEnd={handleSliderChangeEnd}
              >
                <Slider.Track className="h-1.5 rounded-full bg-muted/30">
                  <Slider.Fill className="rounded-full bg-accent" />
                  <Slider.Thumb
                    classNames={{
                      thumbContainer: "size-4 rounded-full bg-accent",
                      thumbKnob: "size-2 rounded-full bg-accent",
                    }}
                  />
                </Slider.Track>
              </Slider>
            </View>
            <TouchableOpacity
              onPress={() => applyVolume(volume === 0 ? 1 : 0)}
              className="w-10 h-10 rounded-full bg-field-background items-center justify-center"
            >
              <Ionicons
                name={volume === 0 ? "volume-off" : "volume-high"}
                size={19}
                color={volume === 0 ? "#ebc173" : mutedColor}
              />
            </TouchableOpacity>
          </View>
          <View className="flex-row justify-between px-1">
            <Text className="text-muted text-xs font-regular">Sound</Text>
            <Text className="text-muted text-xs font-semibold">
              {Math.round(volume * 100)}%
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const TABS: { key: PlayerTab; label: string }[] = [
  { key: "song", label: "Song" },
  { key: "lyrics", label: "Lyrics" },
  { key: "queue", label: "Queue" },
];

function TabSwitch({ selected }: { selected: PlayerTab }) {
  return (
    <View className="flex-row rounded-full bg-white/10 p-1">
      {TABS.map(({ key, label }) => (
        <Pressable
          key={key}
          onPress={() => useSettingsStore.setState({ playerTab: key })}
          accessibilityRole="tab"
          accessibilityState={{ selected: key === selected }}
          className={`h-9 px-4 rounded-full items-center justify-center ${key === selected ? "bg-white/20" : ""}`}
        >
          <Text className={`text-[13px] font-semibold ${key === selected ? "text-white" : "text-white/60"}`}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function SongPane({ track, onVolume }: { track: Track; onVolume: () => void }) {
  return (
    <View className="flex-1 px-6 pt-2">
      <SwipeableCover id={track.id} uri={track.cover_image} />

      <View className="mt-5 px-2 items-center">
        <Text
          numberOfLines={2}
          className="text-white text-2xl font-medium text-center"
        >
          {track.title}
        </Text>
        <View className="flex-row flex-wrap justify-center mt-1.5">
          {track.artists.map((a, i) => (
            <Pressable
              key={`${track.id}-${a.name}`}
              onPress={() => openArtist(a)}
            >
              <Text
                numberOfLines={1}
                className="text-white/60 text-sm font-regular"
              >
                {a.name}
                {i < track.artists.length - 1 ? ", " : ""}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="flex-row items-center justify-center gap-8 my-3">
        <IconButton
          icon="add-circle-outline"
          label="Add to playlist"
          size={26}
          color="#ffffffcc"
          onPress={() => openAddToPlaylist(track)}
        />
        <DownloadButton track={track} />
        <IconButton
          icon="volume-high-outline"
          label="Volume"
          size={24}
          color="#ffffffcc"
          onPress={onVolume}
        />
        <IconButton
          icon="ellipsis-horizontal"
          label="More options"
          size={24}
          color="#ffffffcc"
          onPress={() => openSongMenu(track)}
        />
      </View>
    </View>
  );
}

export default function PlayerScreen() {
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const tab = useSettingsStore((s) => s.playerTab);
  const [showControls, setShowControls] = useState(false);
  const [loaded, setLoaded] = useState<Track | null>(null);

  const activeItem = useActiveMediaItem();
  const accentColor = useThemeColor("accent");

  const id = activeItem?.mediaId;
  const queued = usePlayerStore((s) => (id ? s.trackMap[id] : s.currentTrack));
  const favorite = useFavoritesStore((s) => (id ? s.tracks[id] : undefined));
  const known = queued ?? favorite;
  const track = known ?? (loaded?.id === id ? loaded : null);
  const isFavorite = useFavoritesStore((s) => Boolean(track && s.tracks[track.id]));

  // After the app was closed while music kept playing, only the player knows the song
  const unknownId = known ? undefined : id;
  useEffect(() => {
    if (!unknownId) return;
    let current = true;
    api.getTrack(unknownId).then(
      ({ track }) => {
        if (current) setLoaded(track);
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, [unknownId]);

  if (!track) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-8">
        <StatusBar style="auto" />
        <View className="w-20 h-20 rounded-full bg-field-background items-center justify-center">
          <Ionicons name="musical-notes" size={36} color={accentColor} />
        </View>
        <Text className="text-foreground text-xl font-bold mt-5">
          Nothing playing
        </Text>
        <Text className="text-muted text-sm mt-2 font-regular text-center">
          Pick a track from the home screen to start listening.
        </Text>
        <TouchableOpacity
          onPress={() => closeScreen()}
          className="mt-8 bg-accent px-6 py-3 rounded-2xl flex-row items-center gap-2"
        >
          <Ionicons name="chevron-back" size={18} color="#000" />
          <Text className="text-accent-foreground text-sm font-bold">Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <Image
        source={{ uri: smallCover(track.cover_image) }}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        contentFit="cover"
        blurRadius={21}
        transition={500}
      />
      {/* Dark enough for white text on a white cover */}
      <GradientBackground colors={["#00000080", "#00000073", "#00000099"]} />

      <View className="flex-row items-center justify-between px-5 pt-safe-offset-2 pb-3">
        <IconButton
          icon="chevron-down"
          label="Close player"
          size={26}
          onPress={() => closeScreen()}
        />
        <TabSwitch selected={tab} />
        <IconButton
          icon={isFavorite ? "heart" : "heart-outline"}
          label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          size={26}
          onPress={() => toggleFavorite(track)}
        />
      </View>

      {tab === "song" && <SongPane track={track} onVolume={() => setShowControls(true)} />}
      {tab === "lyrics" && <LyricsPane key={track.id} track={track} />}
      {tab === "queue" && <QueuePane />}

      <Controls track={track} />

      <ControlsPanel
        visible={showControls}
        onClose={() => setShowControls(false)}
      />
    </View>
  );
}

import { createContext, useContext, useEffect, useState, type ComponentRef, type RefObject } from "react";
import { Platform, Pressable, Text, TouchableOpacity, View } from "react-native";
import { BlurTargetView, BlurView } from "expo-blur";
import { Image } from "expo-image";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { useThemeColor } from "heroui-native/hooks";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import type { Track } from "@/types/track";
import { smallCover } from "@/lib/format";
import { openArtist, openSongMenu } from "@/lib/nav";
import { useNeedsInternet } from "@/lib/network";
import { closeScreen } from "@/lib/screens";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Round button with only an icon; `label` is what screen readers say. */
export function IconButton({
  icon,
  label,
  onPress,
  color = "#fff",
  size = 22,
  disabled = false,
  selected,
  className = "w-11 h-11 rounded-full items-center justify-center",
  children,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
  disabled?: boolean;
  selected?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
      className={className}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
    >
      <Ionicons name={icon} size={size} color={color} style={{ opacity: disabled ? 0.35 : 1 }} />
      {children}
    </TouchableOpacity>
  );
}

/** Fade for covers that had to be downloaded; ones already on the phone show at once. */
export const FADE_IN = { duration: 200, skipOnCacheHit: "all" } as const;

/** Small cover for a row. Safe in lists that reuse their rows: the old cover never shows on a new song. */
export function RowCover({ uri, size, radius = 10 }: { uri: string; size: number; radius?: number }) {
  return (
    <Image
      source={{ uri: smallCover(uri) }}
      recyclingKey={uri}
      cachePolicy="memory-disk"
      style={{ width: size, height: size, borderRadius: radius, backgroundColor: "#8884" }}
      contentFit="cover"
    />
  );
}

/** "…" button that opens the menu for a song. */
export function SongMenuButton({ track, color = "#8b8e95" }: { track: Track; color?: string }) {
  return (
    <IconButton
      icon="ellipsis-vertical"
      label={`More options for ${track.title}`}
      size={18}
      color={color}
      className="w-9 h-11 items-center justify-center"
      onPress={() => openSongMenu(track)}
    />
  );
}

export function Header({
  title,
  subtitle,
  right,
  tab = false,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  /** One of the main tabs, which have nothing to go back to */
  tab?: boolean;
}) {
  const accent = useThemeColor("accent");
  return (
    <View className="flex-row items-center justify-between px-6 pt-safe-offset-2 pb-4">
      {tab ? (
        <View className="w-11 h-11" />
      ) : (
        <IconButton
          icon="chevron-back"
          label="Back"
          size={24}
          color={accent}
          onPress={() => closeScreen()}
          className="w-11 h-11 rounded-full bg-white/10 items-center justify-center"
        />
      )}
      <View className="items-center flex-1 px-3">
        <Text numberOfLines={1} className="text-foreground text-lg font-bold">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-muted text-xs font-regular mt-0.5">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="w-11 h-11 items-center justify-center">{right}</View>
    </View>
  );
}

export function TrackItem({
  track,
  onPress,
  detail,
  right,
}: {
  track: Track;
  onPress: () => void;
  /** Shown after the duration */
  detail?: string;
  right?: React.ReactNode;
}) {
  const needsInternet = useNeedsInternet(track.id);
  return (
    <Pressable
      onPress={onPress}
      style={{ opacity: needsInternet ? 0.4 : 1 }}
      className="flex-row items-center mb-2.5 rounded-2xl bg-white/10 p-2.5"
    >
      <RowCover uri={track.cover_image} size={48} />
      <View className="flex-1 ml-3">
        <Text numberOfLines={1} className="text-foreground text-sm font-semibold">
          {track.title}
        </Text>
        <Pressable
          onPress={() => openArtist(track.artists[0] ?? { name: "" })}
          className="flex-row mt-0.5"
        >
          <Text numberOfLines={1} className="shrink text-muted text-xs font-regular">
            {track.artists.slice(0, 2).map((a) => a.name).join(", ") || "Unknown"}
          </Text>
          <Text className="text-muted text-xs font-regular">
            {` · ${track.duration_formatted}${detail ? ` · ${detail}` : ""}`}
          </Text>
        </Pressable>
      </View>
      {right}
    </Pressable>
  );
}

export function CoverCard({
  image,
  title,
  subtitle,
  onPress,
  size = 140,
  round = false,
  badge,
  trackId,
}: {
  image: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  size?: number;
  round?: boolean;
  /** Small label on the cover's corner */
  badge?: string;
  /** Set for a song, which fades when it can't play without internet */
  trackId?: string;
}) {
  const needsInternet = useNeedsInternet(trackId);
  return (
    <Pressable onPress={onPress} style={{ width: size, opacity: needsInternet ? 0.4 : 1 }}>
      <Image
        source={{ uri: image }}
        recyclingKey={image}
        cachePolicy="memory-disk"
        style={{
          width: size,
          height: size,
          borderRadius: round ? size / 2 : 14,
          backgroundColor: "#8884",
        }}
        contentFit="cover"
        transition={FADE_IN}
      />
      {badge ? (
        <View className="absolute top-2 left-2 min-w-7 h-7 px-2 rounded-full bg-black/60 items-center justify-center">
          <Text className="text-white text-xs font-bold">{badge}</Text>
        </View>
      ) : null}
      <Text numberOfLines={1} className="text-foreground text-[13px] font-bold mt-2">
        {title}
      </Text>
      {subtitle ? (
        <Text numberOfLines={1} className="text-muted text-[11px] font-regular mt-0.5">
          {subtitle}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  const muted = useThemeColor("muted");
  return (
    <View className="items-center py-16 px-8">
      <Ionicons name={icon} size={40} color={muted} />
      <Text className="text-muted text-sm font-regular text-center mt-3">{text}</Text>
    </View>
  );
}

/** Vertical gradient fill (no extra native dependency; built on react-native-svg). */
export function GradientBackground({
  colors,
  style,
}: {
  colors: string[];
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
}) {
  return (
    <View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            {colors.map((c, i) => (
              <Stop
                key={i}
                offset={i / (colors.length - 1)}
                stopColor={c.slice(0, 7)}
                stopOpacity={c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#g)" />
      </Svg>
    </View>
  );
}

/** Android needs a BlurTargetView ref (the content to blur); iOS ignores it. */
const BlurTargetContext = createContext<RefObject<ComponentRef<typeof View> | null> | null>(null);
export const BlurTargetProvider = BlurTargetContext.Provider;
export { BlurTargetView };

/** Frosted-glass surface using expo-blur's BlurView. */
export function Glass({
  children,
  style,
  intensity = 40,
  tint = "rgba(255,255,255,0.08)",
}: {
  children?: React.ReactNode;
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
  className?: string;
  tintColor?: string;
  intensity?: number;
  tint?: string;
}) {
  const target = useContext(BlurTargetContext);
  // expo-blur 58.0 drops the blur strength when it connects to its target, just
  // after mounting. A slightly different strength one frame later sets it again.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  // Android: a BlurView nested inside its own blur target makes the renderer
  // draw the target into itself -> infinite RenderNode recursion (native
  // stack overflow). Inside the target there is no valid target, so degrade
  // to a plain translucent surface.
  if (Platform.OS === "android" && !target) {
    return <View style={[{ overflow: "hidden", backgroundColor: tint }, style]}>{children}</View>;
  }
  return (
    <BlurView
      tint="systemThinMaterialDark"
      intensity={settled ? intensity : intensity - 1}
      // Below Android 12 live blur is slow, so those phones get the plain tint
      blurMethod={Platform.OS === "android" ? "dimezisBlurViewSdk31Plus" : undefined}
      blurTarget={target ?? undefined}
      style={[{ overflow: "hidden", backgroundColor: tint }, style]}
    >
      {children}
    </BlurView>
  );
}

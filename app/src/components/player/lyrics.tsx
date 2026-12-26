import { memo, useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";

import { getLyrics, LyricsBusyError, parseLrc, type LyricLine, type Lyrics } from "@/lib/lyrics";
import { seekTo, usePlaybackProgress } from "@/lib/progress";
import { RowCover } from "@/components/ui";
import { LyricsSkeleton } from "@/components/skeletons";
import type { Track } from "@/types/track";

/** How long the list stays where the listener scrolled it before it follows the song again. */
const HOLD_MS = 2500;

/** One line. Memoised, so a new line redraws only itself and the one before it. */
const Line = memo(function Line({
  text,
  active,
  index,
  onPress,
  onMiddle,
}: {
  text: string;
  active: boolean;
  index: number;
  onPress: (index: number) => void;
  onMiddle: (index: number, middle: number) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress(index)}
      onLayout={({ nativeEvent: { layout } }) => onMiddle(index, layout.y + layout.height / 2)}
      className="py-2.5"
    >
      <Text className={`text-2xl font-bold leading-8 ${active ? "text-white" : "text-white/40"}`}>
        {text || "♪"}
      </Text>
    </Pressable>
  );
});

function SyncedLyrics({ lines }: { lines: LyricLine[] }) {
  const { position } = usePlaybackProgress(0.25);
  let active = -1;
  while (active + 1 < lines.length && lines[active + 1].time <= position) active++;

  const [height, setHeight] = useState(0);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  /** Middle of each line, measured from the first one. */
  const middles = useRef<number[]>([]);
  const heldUntil = useRef(0);

  const centre = (index: number, animated: boolean) => {
    // The padding above the first line is half the list's height, so a line's
    // own middle is exactly how far to scroll.
    if (middles.current[index] !== undefined) {
      list.current?.scrollTo({ y: middles.current[index], animated });
    }
  };

  useEffect(() => {
    if (active >= 0 && Date.now() > heldUntil.current) centre(active, true);
  }, [active]);

  const jump = useCallback(
    (index: number) => {
      heldUntil.current = 0;
      seekTo(lines[index].time);
    },
    [lines],
  );
  const setMiddle = useCallback((index: number, middle: number) => {
    middles.current[index] = middle;
  }, []);

  const hold = () => {
    heldUntil.current = Date.now() + HOLD_MS;
  };

  return (
    <ScrollView
      ref={list}
      showsVerticalScrollIndicator={false}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      onContentSizeChange={() => centre(Math.max(active, 0), false)}
      onScrollBeginDrag={() => {
        heldUntil.current = Infinity;
      }}
      onScrollEndDrag={hold}
      onMomentumScrollEnd={() => {
        // Also fires after the list has scrolled itself; only a drag may hold it
        if (heldUntil.current > Date.now()) hold();
      }}
      contentContainerStyle={{ paddingVertical: height / 2, paddingHorizontal: 28 }}
    >
      <View>
        {lines.map((line, i) => (
          <Line
            key={i}
            index={i}
            text={line.text}
            active={i === active}
            onPress={jump}
            onMiddle={setMiddle}
          />
        ))}
      </View>
    </ScrollView>
  );
}

function Message({
  icon,
  text,
  onRetry,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  text: string;
  onRetry?: () => void;
}) {
  return (
    <View className="flex-1 items-center justify-center px-10">
      <Ionicons name={icon} size={40} color="#ffffff99" />
      <Text className="text-white/80 text-base font-medium text-center mt-4">{text}</Text>
      {onRetry && (
        <TouchableOpacity
          onPress={onRetry}
          accessibilityRole="button"
          className="mt-5 rounded-full bg-white/15 px-6 py-2.5"
        >
          <Text className="text-white text-sm font-semibold">Try again</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function LyricsBody({ lyrics }: { lyrics: Lyrics | null }) {
  const lines = lyrics?.synced ? parseLrc(lyrics.synced) : [];
  if (lines.length) return <SyncedLyrics lines={lines} />;
  if (lyrics?.plain) {
    return (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="px-7 py-4">
        <Text className="text-white/90 text-lg font-medium leading-8">{lyrics.plain}</Text>
      </ScrollView>
    );
  }
  if (lyrics?.instrumental) {
    return <Message icon="musical-notes-outline" text="This song is instrumental." />;
  }
  return <Message icon="mic-off-outline" text="No lyrics found for this song." />;
}

type State = { lyrics: Lyrics | null } | { error: string } | "loading";

/** Give it the song's id as `key`, so a new song starts from a clean state. */
export function LyricsPane({ track }: { track: Track }) {
  const [state, setState] = useState<State>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    getLyrics(track).then(
      (lyrics) => {
        if (current) setState({ lyrics });
      },
      (err: unknown) => {
        if (!current) return;
        const busy = err instanceof LyricsBusyError;
        setState({
          error: busy
            ? "The lyrics service is busy. Wait a moment and try again."
            : "Couldn't load the lyrics. Please check your internet connection.",
        });
      },
    );
    return () => {
      current = false;
    };
  }, [track, attempt]);

  return (
    <View className="flex-1 mb-4">
      <View className="flex-row items-center px-7 pb-3">
        <RowCover uri={track.cover_image} size={44} />
        <View className="flex-1 ml-3">
          <Text numberOfLines={1} className="text-white text-base font-semibold">
            {track.title}
          </Text>
          <Text numberOfLines={1} className="text-white/60 text-xs font-regular mt-0.5">
            {track.artists.map((a) => a.name).join(", ")}
          </Text>
        </View>
      </View>

      {state === "loading" ? (
        <LyricsSkeleton />
      ) : "error" in state ? (
        <Message
          icon="cloud-offline-outline"
          text={state.error}
          onRetry={() => {
            setState("loading");
            setAttempt((n) => n + 1);
          }}
        />
      ) : (
        <>
          <LyricsBody lyrics={state.lyrics} />
          {state.lyrics && !state.lyrics.instrumental && (
            <Text className="text-white/40 text-[11px] font-regular text-center pt-2">
              Lyrics from LRCLIB
            </Text>
          )}
        </>
      )}
    </View>
  );
}

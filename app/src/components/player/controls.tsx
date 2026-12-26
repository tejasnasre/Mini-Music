import { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useIsPlaying } from "@rntp/player";
import { Ionicons } from "@react-native-vector-icons/ionicons/static";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { IconButton } from "@/components/ui";
import { formatTime } from "@/lib/format";
import { seekTo, usePlaybackProgress } from "@/lib/progress";
import { useCanSkip, usePlayerStore } from "@/store/player";
import type { Track } from "@/types/track";

const ON = "#ebc173";

function SeekBar({ track }: { track: Track }) {
  const progress = usePlaybackProgress(0.5);
  // Android reports a negative length until it knows the real one
  const duration = progress.duration > 0 ? progress.duration : track.duration || 1;
  // Where the thumb was dragged to. Held for a moment after a seek, until the
  // reported position has caught up, so the thumb doesn't jump back.
  const [target, setTarget] = useState<number | null>(null);
  const [released, setReleased] = useState(false);
  useEffect(() => {
    if (!released) return;
    const timer = setTimeout(() => setTarget(null), 700);
    return () => clearTimeout(timer);
  }, [released, target]);
  const [width, setWidth] = useState(1);

  const position = target ?? Math.min(progress.position, duration);
  const left = (position / duration) * width;

  const drag = (seconds: number) => {
    setReleased(false);
    setTarget(seconds);
  };
  const seek = (seconds: number) => {
    const to = Math.max(0, Math.min(seconds, duration));
    setTarget(to);
    setReleased(true);
    seekTo(to);
  };

  // Both work from anywhere on the bar, not only from the thumb.
  const secondsAt = (x: number) => Math.max(0, Math.min(x / width, 1)) * duration;
  const slide = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .onStart((e) => drag(secondsAt(e.x)))
    .onUpdate((e) => drag(secondsAt(e.x)))
    .onEnd((e) => seek(secondsAt(e.x)));
  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((e) => seek(secondsAt(e.x)));

  return (
    <View>
      <GestureDetector gesture={Gesture.Race(slide, tap)}>
        <View
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Song position"
          accessibilityValue={{ text: `${formatTime(position)} of ${formatTime(duration)}` }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) =>
            seek(position + (e.nativeEvent.actionName === "increment" ? 5 : -5))
          }
          className="h-10 justify-center"
        >
          <View className="h-1.25 rounded-full bg-white/25 overflow-hidden">
            <View className="h-1.25 rounded-full bg-white" style={{ width: left }} />
          </View>
          <View className="absolute w-4 h-4 rounded-full bg-white" style={{ left: left - 8 }} />
        </View>
      </GestureDetector>

      <View className="flex-row items-center justify-between">
        <Text className="w-12 text-white/60 text-xs font-regular">{formatTime(position)}</Text>
        <View className="flex-row gap-3">
          {[-5, 5].map((step) => (
            <TouchableOpacity
              key={step}
              onPress={() => seek(position + step)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={step < 0 ? "Back 5 seconds" : "Forward 5 seconds"}
              className="h-7 px-3 rounded-full bg-white/10 items-center justify-center"
            >
              <Text className="text-white/80 text-xs font-semibold">
                {step < 0 ? "−5s" : "+5s"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text className="w-12 text-right text-white/60 text-xs font-regular">
          {formatTime(duration)}
        </Text>
      </View>
    </View>
  );
}

/** Playback buttons and seek bar, shown under every player tab. */
export function Controls({ track }: { track: Track }) {
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const { toggleShuffle, cycleRepeat, togglePlay, skipToNext, skipToPrevious } =
    usePlayerStore.getState();
  const canSkip = useCanSkip();
  const isPlaying = useIsPlaying();

  return (
    <View className="mx-5 mb-safe-offset-4 rounded-3xl bg-white/10 px-5 pt-5 pb-3">
      <View className="flex-row items-center justify-between mb-1">
        <IconButton
          icon="shuffle"
          label="Shuffle"
          selected={shuffle}
          color={shuffle ? ON : "#fff"}
          onPress={toggleShuffle}
        />
        <IconButton
          icon="play-skip-back"
          label="Previous song"
          size={26}
          disabled={!canSkip.previous}
          onPress={() => void skipToPrevious()}
        />
        <TouchableOpacity
          onPress={() => void togglePlay()}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "Pause" : "Play"}
          className="bg-white items-center justify-center"
          style={{ width: 64, height: 64, borderRadius: 20 }}
        >
          <Ionicons
            name={isPlaying ? "pause" : "play"}
            size={30}
            color="#040415"
            style={{ marginLeft: isPlaying ? 0 : 3 }}
          />
        </TouchableOpacity>
        <IconButton
          icon="play-skip-forward"
          label="Next song"
          size={26}
          disabled={!canSkip.next}
          onPress={() => void skipToNext()}
        />
        <IconButton
          icon={repeat === "one" ? "repeat-outline" : "repeat"}
          label={`Repeat: ${repeat}`}
          selected={repeat !== "off"}
          color={repeat === "off" ? "#fff" : ON}
          onPress={cycleRepeat}
        >
          {repeat === "one" && (
            <Text style={{ color: ON, fontSize: 9, position: "absolute", fontWeight: "800" }}>1</Text>
          )}
        </IconButton>
      </View>

      <SeekBar key={track.id} track={track} />
    </View>
  );
}

import { useEffect, useState } from "react";
import { AppState } from "react-native";
import TrackPlayer, { Event, useIsPlaying, type Progress } from "@rntp/player";

const readers = new Set<() => void>();

/** Jumps to a position and shows it at once, also while paused. */
export function seekTo(seconds: number) {
  TrackPlayer.seekTo(seconds);
  setTimeout(() => readers.forEach((read) => read()), 100);
}

/**
 * Position in the current song, read every `seconds` seconds. The player
 * library's own hook keeps its timer running while paused and in the
 * background; this one only runs while there is something to see.
 */
export function usePlaybackProgress(seconds: number): Progress {
  const isPlaying = useIsPlaying();
  const [progress, setProgress] = useState<Progress>(() => TrackPlayer.getProgress());

  useEffect(() => {
    const read = () => setProgress(TrackPlayer.getProgress());
    let timer: ReturnType<typeof setInterval> | undefined;
    const update = () => {
      clearInterval(timer);
      if (AppState.currentState !== "active") return;
      read();
      if (isPlaying) timer = setInterval(read, seconds * 1000);
    };

    update();
    readers.add(read);
    const subscriptions = [
      AppState.addEventListener("change", update),
      // The length is only known once a song has loaded
      TrackPlayer.addEventListener(Event.PlaybackStateChanged, read),
      TrackPlayer.addEventListener(Event.MediaItemTransition, read),
    ];
    return () => {
      clearInterval(timer);
      readers.delete(read);
      subscriptions.forEach((s) => s.remove());
    };
  }, [isPlaying, seconds]);

  return progress;
}

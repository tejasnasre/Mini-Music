import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import TrackPlayer, { RepeatMode } from "@rntp/player";
import { api } from "@/lib/api";
import { localUri } from "@/lib/downloads";
import { mmkvStorage } from "@/lib/storage";
import { useHistoryStore } from "@/store/history";
import { useSettingsStore } from "@/store/settings";
import type { Track } from "@/types/track";
// getHlsPlaybackUrl removed — we now use track.audio.hls_url directly

/** Convert our Track → RNTP MediaItem shape with HLS streaming */
export function toMediaItem(track: Track) {
  // A downloaded copy plays without a connection.
  const local = localUri(track.id);
  // Prefer the HLS URL returned by the API; fall back to the direct stream URL.
  // Never construct a speculative HLS URL — if the API says hls_url is null,
  // the backend does not serve HLS for this track.
  const hlsUrl = local ? null : track.audio.hls_url;
  const streamUrl = track.audio.stream_url;
  const url = local ?? hlsUrl ?? streamUrl;
  const isHls = Boolean(hlsUrl);

  return {
    mediaId: track.id,
    url,
    ...(isHls && { type: "hls", mimeType: "application/x-mpegURL" }),
    title: track.title,
    artist: track.artists.map((a) => a.name).join(", "),
    albumTitle: track.album,
    artworkUrl: track.cover_image,
    duration: track.duration,
  };
}

const byId = (tracks: Track[]) => Object.fromEntries(tracks.map((t) => [t.id, t]));

interface PlayerStore {
  /** Quick lookup: mediaId → full Track (covers, artists, etc.) */
  trackMap: Record<string, Track>;
  /** Ordered queue that mirrors what was sent to RNTP */
  queue: Track[];
  /** The track that is playing, or about to */
  currentTrack: Track | null;
  shuffle: boolean;
  repeat: RepeatMode;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  /** Hand the saved shuffle and repeat modes to RNTP once it is set up. */
  restoreModes: () => void;
  /**
   * Android can keep our JavaScript alive after the app is swiped away, while RNTP
   * has emptied its queue. Forget the old song then, or the mini player shows it dead.
   */
  dropStaleQueue: () => void;

  /**
   * Replace the RNTP queue with `trackList` and immediately start
   * playing `track` (defaults to index 0 if not found).
   */
  playTrack: (track: Track, trackList?: Track[]) => Promise<void>;

  /** Play a song that is already in the queue */
  playIndex: (index: number) => void;

  /** RNTP moved to another song (by itself, from the notification, or by a skip) */
  onTrackChange: (id: string) => void;

  /** Append songs similar to the current one, leaving out any already queued */
  addSimilar: () => Promise<void>;

  /** Toggle play / pause based on current RNTP state */
  togglePlay: () => Promise<void>;

  /** Skip to next track with error handling */
  skipToNext: () => Promise<void>;

  /** Skip to previous track with error handling */
  skipToPrevious: () => Promise<void>;
}

/** Songs of the current queue that have been played; tells how much of a shuffled queue is left. */
let played = new Set<string>();
let addingSimilar = false;

// A song that fails to load stops RNTP, and it then ignores play and skips until
// it is told to load again. That is what the retry() calls below are for; they do
// nothing when the last song loaded fine.
export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set, get) => ({
      trackMap: {},
      queue: [],
      currentTrack: null,
      shuffle: false,
      repeat: RepeatMode.Off,

      toggleShuffle: () => {
        const shuffle = !get().shuffle;
        TrackPlayer.setShuffleEnabled(shuffle);
        set({ shuffle });
      },

      cycleRepeat: () => {
        const cur = get().repeat;
        const repeat =
          cur === RepeatMode.Off
            ? RepeatMode.All
            : cur === RepeatMode.All
              ? RepeatMode.One
              : RepeatMode.Off;
        TrackPlayer.setRepeatMode(repeat);
        set({ repeat });
      },

      restoreModes: () => {
        TrackPlayer.setShuffleEnabled(get().shuffle);
        TrackPlayer.setRepeatMode(get().repeat);
      },

      dropStaleQueue: () => {
        if (!get().currentTrack || TrackPlayer.getQueue().length > 0) return;
        played = new Set();
        set({ trackMap: {}, queue: [], currentTrack: null });
      },

      playTrack: async (track, trackList) => {
        const list = trackList ?? [track];
        const startIndex = Math.max(
          list.findIndex((t) => t.id === track.id),
          0,
        );


        played = new Set();
        // Build id → Track map for the player screen to look up full details
        set({ trackMap: byId(list), queue: list, currentTrack: track });

        // Tell RNTP about the new queue and start playback
        const mediaItems = list.map(toMediaItem);

        try {
          // setMediaItems clears the queue, loads all items, and sets the active
          // item to startIndex in a single native call. Do NOT call skipToIndex
          // afterwards — it races with setMediaItems on the native thread and can
          // leave the queue in an empty/undefined state (seen as queue length 0).
          TrackPlayer.setMediaItems(mediaItems, startIndex);

          await TrackPlayer.play();
        } catch (err: unknown) {
          console.error(
            "[Player] Error:",
            err instanceof Error ? err.message : String(err),
          );
        }
      },

      playIndex: (index) => {
        TrackPlayer.skipToIndex(index);
        TrackPlayer.retry();
        TrackPlayer.play();
      },

      onTrackChange: (id) => {
        const { trackMap, queue, shuffle, repeat } = get();
        const track = trackMap[id];
        if (!track) return;
        set({ currentTrack: track });
        useHistoryStore.getState().add(track);

        played.add(id);
        const left = shuffle
          ? queue.length - played.size
          : queue.length - 1 - queue.findIndex((t) => t.id === id);
        if (left < 3 && repeat === RepeatMode.Off && useSettingsStore.getState().autoAddSimilar) {
          void get().addSimilar();
        }
      },

      addSimilar: async () => {
        const { currentTrack, queue } = get();
        if (!currentTrack || addingSimilar) return;
        addingSimilar = true;
        try {
          const similar = await api.getSuggestions(currentTrack.id);
          // Another queue may have started while this loaded
          if (get().queue !== queue) return;
          const known = get().trackMap;
          const fresh = similar.filter((t) => !known[t.id]);
          TrackPlayer.addMediaItems(fresh.map(toMediaItem));
          set({ queue: [...queue, ...fresh], trackMap: { ...known, ...byId(fresh) } });
        } catch (err: unknown) {
          // Nothing is lost: the next song change tries again
          console.warn("[Player] No similar songs:", err instanceof Error ? err.message : err);
        } finally {
          addingSimilar = false;
        }
      },

      togglePlay: async () => {
        try {
          const isPlaying = TrackPlayer.isPlaying();

          if (isPlaying) {
            await TrackPlayer.pause();
          } else {
            TrackPlayer.retry();
            await TrackPlayer.play();
          }
        } catch (err: unknown) {
          console.error(
            "[Player] togglePlay error:",
            err instanceof Error ? err.message : String(err),
          );
        }
      },

      // RNTP knows the shuffled order and the repeat mode, so it decides what
      // "next" and "previous" are. Both do nothing at the ends of the queue.
      skipToNext: async () => {
        try {
          await TrackPlayer.skipToNext();
          TrackPlayer.retry();
        } catch (err: unknown) {
          console.error(
            "[Player] skipToNext error:",
            err instanceof Error ? err.message : String(err),
          );
        }
      },

      skipToPrevious: async () => {
        try {
          await TrackPlayer.skipToPrevious();
          TrackPlayer.retry();
        } catch (err: unknown) {
          console.error(
            "[Player] skipToPrevious error:",
            err instanceof Error ? err.message : String(err),
          );
        }
      },
    }),
    {
      name: "player-storage",
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (s) => ({ shuffle: s.shuffle, repeat: s.repeat }),
    },
  ),
);

/** Whether there is a song to skip to in each direction. */
export function useCanSkip() {
  return usePlayerStore(
    useShallow(({ queue, currentTrack, shuffle, repeat }) => {
      const index = queue.findIndex((t) => t.id === currentTrack?.id);
      const anywhere = queue.length > 1 && (shuffle || repeat === RepeatMode.All);
      return {
        previous: anywhere || index > 0,
        next: anywhere || (index >= 0 && index < queue.length - 1),
      };
    }),
  );
}

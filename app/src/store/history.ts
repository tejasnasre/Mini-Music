import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { mmkvStorage } from "@/lib/storage";
import type { Track } from "@/types/track";

const MAX = 10;

interface HistoryState {
  /** Played songs, newest first. */
  tracks: Track[];
  add: (track: Track) => void;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => ({
      tracks: [],
      add: (track) =>
        set({ tracks: [track, ...get().tracks.filter((t) => t.id !== track.id)].slice(0, MAX) }),
    }),
    { name: "history-storage", storage: createJSONStorage(() => mmkvStorage) },
  ),
);

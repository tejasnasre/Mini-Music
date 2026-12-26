import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { mmkvStorage } from "@/lib/storage";
import type { Track } from "@/types/track";

export interface LocalPlaylist {
  id: string;
  name: string;
  tracks: Track[];
}

interface PlaylistsState {
  playlists: LocalPlaylist[];
  create: (name: string) => string;
  remove: (id: string) => void;
  addTrack: (playlistId: string, track: Track) => void;
  removeTrack: (playlistId: string, trackId: string) => void;
}

export const usePlaylistsStore = create<PlaylistsState>()(
  persist(
    (set, get) => ({
      playlists: [],
      create: (name) => {
        const id = `${Date.now()}`;
        set({
          playlists: [...get().playlists, { id, name: name.trim(), tracks: [] }],
        });
        return id;
      },
      remove: (id) =>
        set({ playlists: get().playlists.filter((p) => p.id !== id) }),
      addTrack: (playlistId, track) =>
        set({
          playlists: get().playlists.map((p) =>
            p.id === playlistId && !p.tracks.some((t) => t.id === track.id)
              ? { ...p, tracks: [...p.tracks, track] }
              : p,
          ),
        }),
      removeTrack: (playlistId, trackId) =>
        set({
          playlists: get().playlists.map((p) =>
            p.id === playlistId
              ? { ...p, tracks: p.tracks.filter((t) => t.id !== trackId) }
              : p,
          ),
        }),
    }),
    { name: "playlists-storage", storage: createJSONStorage(() => mmkvStorage) },
  ),
);

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { mmkvStorage } from "@/lib/storage";
import type { Lyrics } from "@/lib/lyrics";
import type { Quality } from "@/store/settings";
import type { Track } from "@/types/track";

export interface Download {
  track: Track;
  /** Name inside the app's downloads folder. The folder's own path can change between installs. */
  file: string;
  quality: string;
  /** bytes */
  size: number;
  /** Shown in the player without a connection. */
  lyrics: Lyrics | null;
}

export interface DownloadJob {
  track: Track;
  quality: Quality;
}

interface DownloadsState {
  /** Finished downloads by song id. */
  items: Record<string, Download>;
  /** Songs still to download; the first one is downloading now. Not saved. */
  jobs: DownloadJob[];
}

/** Changed only through lib/downloads, which keeps the files in step. */
export const useDownloadsStore = create<DownloadsState>()(
  persist(() => ({ items: {}, jobs: [] }) as DownloadsState, {
    name: "downloads-storage",
    storage: createJSONStorage(() => mmkvStorage),
    partialize: (state) => ({ items: state.items }) as DownloadsState,
  }),
);

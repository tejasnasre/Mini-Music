import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { mmkvStorage } from "@/lib/storage";

export const LANGUAGES = [
  "hindi",
  "english",
  "punjabi",
  "haryanvi",
  "rajasthani",
  "tamil",
  "telugu",
  "odia",
] as const;
export type Language = (typeof LANGUAGES)[number];

/** Best first. */
export const QUALITIES = ["320kbps", "160kbps", "96kbps", "48kbps", "12kbps"] as const;
export type Quality = (typeof QUALITIES)[number];

export type PlayerTab = "song" | "lyrics" | "queue";

interface SettingsState {
  autoOpenPlayer: boolean;
  setAutoOpenPlayer: (v: boolean) => void;

  /** Home feed languages, in the order they were picked. Never empty. */
  languages: Language[];
  toggleLanguage: (language: Language) => void;

  /** Keep the queue going with similar songs. */
  autoAddSimilar: boolean;
  playerTab: PlayerTab;

  downloadQuality: Quality | "ask";
  /** Lyrics written into downloaded files. */
  embedLyrics: "synced" | "plain" | "off";
  /** Android folder that also gets a copy of every download. */
  phoneFolder: { uri: string; name: string } | null;
  /** Put a .lrc lyrics file next to each song in the phone folder. */
  saveLrc: boolean;

  tipSeen: boolean;
  /** Id of the last "What's new" list that was opened. */
  whatsNewSeen: string | null;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      autoOpenPlayer: true,
      setAutoOpenPlayer: (autoOpenPlayer) => set({ autoOpenPlayer }),

      languages: ["hindi", "english"],
      toggleLanguage: (language) => {
        const { languages } = get();
        if (!languages.includes(language)) set({ languages: [...languages, language] });
        else if (languages.length > 1) set({ languages: languages.filter((l) => l !== language) });
      },

      autoAddSimilar: false,
      playerTab: "song",

      downloadQuality: "ask",
      embedLyrics: "synced",
      phoneFolder: null,
      saveLrc: false,

      tipSeen: false,
      whatsNewSeen: null,
    }),
    { name: "settings-storage", storage: createJSONStorage(() => mmkvStorage) },
  ),
);

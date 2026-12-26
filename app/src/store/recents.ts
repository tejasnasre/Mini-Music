import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { mmkvStorage } from "../lib/storage";

const MAX = 8;

interface RecentsState {
  queries: string[];
  add: (q: string) => void;
  remove: (q: string) => void;
  clear: () => void;
}

export const useRecentsStore = create<RecentsState>()(
  persist(
    (set, get) => ({
      queries: [],
      add: (q) => {
        const v = q.trim();
        if (v.length < 2) return;
        const rest = get().queries.filter((x) => x.toLowerCase() !== v.toLowerCase());
        set({ queries: [v, ...rest].slice(0, MAX) });
      },
      remove: (q) => set({ queries: get().queries.filter((x) => x !== q) }),
      clear: () => set({ queries: [] }),
    }),
    {
      name: "recent-searches",
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (s) => ({ queries: s.queries }),
    },
  ),
);

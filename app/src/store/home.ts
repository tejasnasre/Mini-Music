import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { mmkvStorage } from "@/lib/storage";
import type { HomeFeed } from "@/types/feed";

/** Last home feed that loaded, so Home has something to show at once and offline. */
export const useHomeStore = create<{ feed: HomeFeed | null }>()(
  persist(() => ({ feed: null as HomeFeed | null }), {
    name: "home-storage",
    storage: createJSONStorage(() => mmkvStorage),
  }),
);

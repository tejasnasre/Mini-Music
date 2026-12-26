import type { Ionicons } from "@react-native-vector-icons/ionicons/static";

interface Change {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  text: string;
}

/** Change the id together with the list: a new id puts the unread dot back on the bell. */
export const WHATS_NEW: { id: string; changes: Change[] } = {
  id: "2026-12-lyrics-downloads",
  changes: [
    {
      icon: "mic-outline",
      title: "Lyrics",
      text: "Open the Lyrics tab in the player to follow along. Tap a line to jump to it.",
    },
    {
      icon: "download-outline",
      title: "Downloads",
      text: "Save songs, albums and playlists in the quality you want and play them offline. Files include the cover, song details and lyrics.",
    },
    {
      icon: "list-outline",
      title: "Queue",
      text: "See what plays next, pick any song, or let the app add similar songs when the queue runs low.",
    },
    {
      icon: "language-outline",
      title: "Your languages",
      text: "Choose languages on the home screen to get charts and new releases for them.",
    },
    {
      icon: "time-outline",
      title: "Listen again",
      text: "The songs you played last are back on the home screen.",
    },
    {
      icon: "hand-left-outline",
      title: "Swipe the cover",
      text: "Swipe left or right to change songs and down to close the player.",
    },
  ],
};

import type { Track } from "./track";

export interface Collection {
  id: string;
  kind: "album" | "playlist";
  name: string;
  image: string;
  subtitle: string;
  language?: string | null;
}

export interface CollectionDetail extends Collection {
  description: string;
  year: number | null;
  artists: { id: string; name: string }[];
  tracks: Track[];
}

import type { ArtistProfile } from "./artist";
import type { Collection } from "./collection";
import type { Track } from "./track";

/** The home feed mixes songs with albums and playlists. */
export type FeedItem = { kind: "song"; track: Track } | Collection;

export type FeedArtist = Pick<ArtistProfile, "id" | "name" | "image">;

export interface HomeFeed {
  artists: FeedArtist[];
  trending: FeedItem[];
  topSongs: Track[];
  /** The chart `topSongs` is taken from. */
  topChart: Collection | null;
  charts: Collection[];
  newReleases: FeedItem[];
  playlists: Collection[];
}

export interface Artist {
  id?: string;
  name: string;
  role: string;
  type?: string;
}

/** Saved whole with favorites, playlists and downloads, so keep only what the app reads. */
export interface Track {
  id: string;
  title: string;
  artists: Artist[];
  album: string;
  /** Missing on tracks saved before album links existed. */
  album_id?: string | null;
  copyright?: string | null;
  /** Only on tracks saved by older versions. */
  genre?: string[];
  language: string;
  release_date: string;
  /** duration in seconds */
  duration: number;
  duration_formatted: string;
  cover_image: string;
  audio: { stream_url: string; hls_url: string | null };
  stats: { popularity: number };
}

export interface TracksResponse {
  tracks: Track[];
  total: number;
}

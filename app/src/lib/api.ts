import type { ArtistDetailResponse, ArtistProfile, ArtistsResponse } from "@/types/artist";
import type { Collection, CollectionDetail } from "@/types/collection";
import type { FeedArtist, FeedItem, HomeFeed } from "@/types/feed";
import type { Track, TracksResponse } from "@/types/track";

/**
 * Base URL for the Mini Music API (see /api in the repo).
 *
 * Android emulator  → http://10.0.2.2:3000
 * iOS simulator / physical device on same Wi-Fi → http://<your-machine-ip>:3000
 *
 * Override via EXPO_PUBLIC_API_URL (e.g. your deployed URL).
 */
const BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:3000"
).replace(/\/$/, "");

interface Img {
  quality: string;
  url: string;
}
interface ApiArtistRef {
  id: string;
  name: string;
  role?: string;
  type?: string;
  image?: Img[];
}
interface ApiSong {
  id: string;
  name: string;
  type?: string;
  year: string | null;
  releaseDate: string | null;
  duration: number | null;
  explicitContent: boolean;
  playCount: number | null;
  language: string;
  hasLyrics: boolean;
  copyright: string | null;
  album: { id: string | null; name: string | null };
  artists: { primary: ApiArtistRef[]; all: ApiArtistRef[] };
  image: Img[];
  downloadUrl: Img[];
}

const best = (list?: Img[]) => list?.[list.length - 1]?.url ?? "";

function fmt(sec: number) {
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

function toTrack(s: ApiSong): Track {
  const duration = s.duration ?? 0;
  const url = best(s.downloadUrl);
  return {
    id: s.id,
    title: decode(s.name),
    artists: people(s).map((a) => ({
      id: a.id,
      name: decode(a.name),
      role: a.role ?? "primary",
      type: a.type,
    })),
    album: decode(s.album?.name ?? ""),
    album_id: s.album?.id ?? null,
    copyright: s.copyright ? decode(s.copyright) : null,
    language: s.language,
    release_date: s.releaseDate ?? s.year ?? "",
    duration,
    duration_formatted: fmt(duration),
    cover_image: best(s.image),
    audio: {
      stream_url: url,
      hls_url: null,
    },
    stats: { popularity: s.playCount ?? 0 },
  };
}

function decode(t: string) {
  return t
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/** The server answered, but not with success. */
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`API error ${status}`);
  }
}

const KEEP_MS = 5 * 60_000;
const KEEP_MAX = 30;
/** Recent answers by path, oldest first, so going back to a screen doesn't load it again. */
const answers = new Map<string, { at: number; data: unknown }>();

interface GetOptions {
  /** Ask the server even if there is a recent answer. */
  fresh?: boolean;
  signal?: AbortSignal;
}

async function get<T>(path: string, { fresh, signal }: GetOptions = {}): Promise<T> {
  const known = answers.get(path);
  if (known && !fresh && Date.now() - known.at < KEEP_MS) return known.data as T;

  const res = await fetch(`${BASE_URL}${path}`, { signal });
  if (!res.ok) throw new ApiError(res.status);
  const { data } = (await res.json()) as { data: T };

  answers.delete(path);
  answers.set(path, { at: Date.now(), data });
  if (answers.size > KEEP_MAX) answers.delete(answers.keys().next().value!);
  return data;
}

async function searchSongs(query: string, limit = 20, signal?: AbortSignal): Promise<Track[]> {
  const data = await get<{ results: ApiSong[] }>(
    `/api/search/songs?query=${encodeURIComponent(query)}&limit=${limit}`,
    { signal },
  );
  return data.results.filter((s) => s.downloadUrl?.length).map(toTrack);
}

function toArtist(a: {
  id: string;
  name: string;
  type?: string;
  image?: Img[];
  isVerified?: boolean | null;
  bio?: { text: string | null }[] | null;
  dominantLanguage?: string | null;
  topSongs?: unknown[] | null;
  followerCount?: number | string | null;
  fanCount?: number | string | null;
  dob?: string | null;
  wiki?: string | null;
  dominantType?: string | null;
  availableLanguages?: string[] | null;
}): ArtistProfile {
  const img = best(a.image) || null;
  return {
    id: a.id,
    name: decode(a.name),
    slug: a.id,
    type: a.type ?? "artist",
    country: null,
    genres: a.dominantLanguage ? [a.dominantLanguage] : [],
    bio: a.bio?.map((b) => b.text).filter(Boolean).join("\n\n") ?? "",
    image: img,
    cover_image: img,
    verified: Boolean(a.isVerified),
    followers: Number(a.followerCount) || 0,
    fans: Number(a.fanCount) || 0,
    born: a.dob || null,
    wiki: a.wiki || null,
    role: a.dominantType || null,
    languages: (a.availableLanguages ?? []).filter((l) => l && l !== "unknown"),
    socials: { youtube: null, spotify: null, instagram: null },
    stats: {
      track_count: a.topSongs?.length ?? 0,
      total_duration: 0,
      top_track_id: null,
    },
  };
}

export const api = {
  /** Home feed in the given languages; the first one picks the "Top songs" chart. */
  getHome: async (languages: string[], fresh = false): Promise<HomeFeed> => {
    const d = await get<{
      trending: ApiFeedItem[];
      newReleases: ApiFeedItem[];
      charts: ApiCollection[];
      playlists: ApiCollection[];
    }>(`/api/modules?language=${languages.join(",")}`, { fresh });

    const charts = d.charts.map((c) => toCollection(c, "playlist"));
    const topChart = charts.find((c) => c.language === languages[0]) ?? charts[0] ?? null;
    const topSongs = topChart
      ? await api
          .getCollection("playlist", topChart.id, { limit: 10, fresh })
          .then((c) => c.tracks)
          .catch(() => [])
      : [];

    return {
      artists: rankArtists([...d.trending, ...d.newReleases]),
      trending: d.trending.map(toFeedItem),
      topSongs,
      topChart,
      charts,
      newReleases: d.newReleases.map(toFeedItem),
      playlists: d.playlists.map((c) => toCollection(c, "playlist")),
    };
  },

  getTracks: async (params?: {
    q?: string;
    genre?: string;
  }): Promise<TracksResponse> => {
    const tracks = await searchSongs(params?.q || params?.genre || "top hits");
    return { tracks, total: tracks.length };
  },

  getTrack: async (id: string) => {
    const list = await get<ApiSong[]>(`/api/songs/${encodeURIComponent(id)}`);
    return { track: toTrack(list[0]), files: list[0].downloadUrl };
  },

  /** Songs similar to the given one. */
  getSuggestions: async (id: string): Promise<Track[]> => {
    const list = await get<ApiSong[]>(`/api/songs/${encodeURIComponent(id)}/suggestions?limit=10`, { fresh: true });
    return list.filter((s) => s.downloadUrl?.length).map(toTrack);
  },

  getArtists: async (q?: string, signal?: AbortSignal): Promise<ArtistsResponse> => {
    const data = await get<{ results: Parameters<typeof toArtist>[0][] }>(
      `/api/search/artists?query=${encodeURIComponent(q?.trim() || "arijit")}`,
      { signal },
    );
    const artists = data.results.map(toArtist);
    return { artists, total: artists.length };
  },

  getArtist: async (id: string, fresh = false): Promise<ArtistDetailResponse> => {
    const a = await get<
      Omit<Parameters<typeof toArtist>[0], "topSongs"> & {
        topSongs: ApiSong[] | null;
        topAlbums?: ApiCollection[] | null;
        singles?: ApiCollection[] | null;
        similarArtists?: Parameters<typeof toArtist>[0][] | null;
      }
    >(`/api/artists/${encodeURIComponent(id)}`, { fresh });
    const tracks = (a.topSongs ?? []).filter((s) => s.downloadUrl?.length).map(toTrack);
    const withYear = (c: ApiCollection & { year?: string | number | null }) => ({
      ...toCollection(c, "album"),
      subtitle: [c.year, c.songCount ? `${c.songCount} songs` : ""].filter(Boolean).join(" · "),
    });
    return {
      artist: toArtist(a),
      tracks,
      total: tracks.length,
      albums: (a.topAlbums ?? []).map(withYear),
      singles: (a.singles ?? []).map(withYear),
      similar: (a.similarArtists ?? []).map(toArtist),
    };
  },

  /** Paginated catalogue for an artist (page is 0-based). */
  getArtistSongs: async (id: string, page: number) => {
    const d = await get<{ total: number; songs: ApiSong[] }>(
      `/api/artists/${encodeURIComponent(id)}/songs?page=${page}&sortBy=popularity`,
    );
    return {
      total: d.total,
      tracks: d.songs.filter((s) => s.downloadUrl?.length).map(toTrack),
    };
  },

  searchSongs,

  /** Albums or playlists matching a query. */
  searchCollections: async (
    kind: "album" | "playlist",
    query: string,
    limit = 12,
    signal?: AbortSignal,
  ): Promise<Collection[]> => {
    const data = await get<{ results: ApiCollection[] }>(
      `/api/search/${kind}s?query=${encodeURIComponent(query)}&limit=${limit}`,
      { signal },
    );
    return data.results.map((c) => toCollection(c, kind));
  },

  getCollection: async (
    kind: "album" | "playlist",
    id: string,
    { limit = 500, fresh }: { limit?: number; fresh?: boolean } = {},
  ): Promise<CollectionDetail> => {
    // Playlists come back 10 songs at a time unless a limit is given.
    const size = kind === "playlist" ? `&limit=${limit}` : "";
    const c = await get<
      ApiCollection & { songs: ApiSong[] | null; year?: number | string | null }
    >(`/api/${kind}s?id=${encodeURIComponent(id)}${size}`, { fresh });
    return {
      ...toCollection(c, kind),
      // An album's description only repeats its year, language and artists.
      // A playlist's has long runs of spaces before its line breaks.
      description:
        kind === "playlist"
          ? decode(c.description ?? "").trim().replace(/\s*\n\s*/g, "\n")
          : "",
      year: Number(c.year) || null,
      artists: kind === "album" ? people(c).map((a) => ({ id: a.id, name: decode(a.name) })) : [],
      tracks: (c.songs ?? []).filter((s) => s.downloadUrl?.length).map(toTrack),
    };
  },
};

interface ApiCollection {
  id: string;
  name: string;
  image: Img[];
  language?: string | null;
  songCount?: number | null;
  description?: string | null;
  artists?: { primary?: ApiArtistRef[]; all?: ApiArtistRef[] } | ApiArtistRef[] | null;
}

type ApiFeedItem = (ApiSong & { type: "song" }) | (ApiCollection & { type: "album" | "playlist" });

/**
 * Main artists, or everyone credited when no main artist is named. JioSaavn
 * repeats someone who has several roles, so this keeps each person once.
 */
function people({ artists }: Pick<ApiCollection, "artists">): ApiArtistRef[] {
  const list = Array.isArray(artists)
    ? artists
    : artists?.primary?.length
      ? artists.primary
      : (artists?.all ?? []);
  return [...new Map(list.map((a) => [a.id || a.name, a])).values()];
}

function toCollection(c: ApiCollection, kind: "album" | "playlist"): Collection {
  return {
    id: c.id,
    kind,
    name: decode(c.name),
    image: best(c.image),
    subtitle:
      people(c).slice(0, 2).map((a) => decode(a.name)).join(", ") ||
      (c.songCount ? `${c.songCount} songs` : ""),
    language: c.language,
  };
}

function toFeedItem(item: ApiFeedItem): FeedItem {
  return item.type === "song"
    ? { kind: "song", track: toTrack(item) }
    : toCollection(item, item.type);
}

/** Artists with a photo, ordered by how often they appear in the feed. */
function rankArtists(items: ApiFeedItem[]): FeedArtist[] {
  const found = new Map<string, FeedArtist & { count: number }>();
  for (const a of items.flatMap((i) => people(i).slice(0, 2))) {
    const image = best(a.image);
    if (!a.id || !image) continue;
    const seen = found.get(a.id);
    if (seen) seen.count++;
    else found.set(a.id, { id: a.id, name: decode(a.name), image, count: 1 });
  }
  return [...found.values()]
    .sort((x, y) => y.count - x.count)
    .slice(0, 10)
    .map(({ id, name, image }) => ({ id, name, image }));
}

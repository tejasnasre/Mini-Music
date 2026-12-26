import { useDownloadsStore } from "@/store/downloads";
import type { Track } from "@/types/track";

/** Lyrics come from LRCLIB, a free community database (https://lrclib.net). */
const BASE_URL = "https://lrclib.net/api";

export interface Lyrics {
  /** LRC text: every line starts with a [mm:ss.xx] timestamp. */
  synced: string | null;
  plain: string | null;
  instrumental: boolean;
}

export interface LyricLine {
  /** seconds */
  time: number;
  text: string;
}

interface LrclibRecord {
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

/** LRCLIB answers 429 when one address asks too often. */
export class LyricsBusyError extends Error {}

async function lrclib<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const query = Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 12_000);
  try {
    const res = await fetch(`${BASE_URL}/${path}?${query}`, { signal: abort.signal });
    if (res.status === 404) return null;
    if (res.status === 429) throw new LyricsBusyError("Lyrics service is busy");
    if (!res.ok) throw new Error(`Lyrics service error ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

/** Drops notes such as (From "Movie"), [Film Version] or (feat. X) that LRCLIB rarely lists. */
function cleanTitle(title: string): string {
  const cleaned = title.replace(/\s*[([][^)\]]*\b(from|version|feat|ft)\b[^)\]]*[)\]]/gi, "").trim();
  return cleaned || title;
}

/** Best match by length: another recording's lyrics would run out of step. */
function closest(records: LrclibRecord[] | null, duration: number): LrclibRecord | null {
  const off = (r: LrclibRecord) => Math.abs(r.duration - duration);
  const near = (records ?? []).filter((r) => off(r) <= 10).sort((a, b) => off(a) - off(b));
  return near.find((r) => r.syncedLyrics) ?? near.find((r) => r.plainLyrics) ?? near[0] ?? null;
}

async function lookUp(track: Track): Promise<Lyrics | null> {
  const track_name = cleanTitle(track.title);
  const artist_name = track.artists[0]?.name ?? "";
  const found =
    (await lrclib<LrclibRecord>("get", {
      track_name,
      artist_name,
      duration: String(Math.round(track.duration)),
    })) ??
    closest(await lrclib("search", { track_name, artist_name }), track.duration) ??
    closest(await lrclib("search", { q: `${track_name} ${artist_name}` }), track.duration);
  if (!found) return null;
  return {
    synced: found.syncedLyrics || null,
    plain: found.plainLyrics || null,
    instrumental: found.instrumental,
  };
}

const cache = new Map<string, Promise<Lyrics | null>>();

/** Lyrics for a song, or null when nobody has added them. Rejects if the lookup itself failed. */
export function getLyrics(track: Track): Promise<Lyrics | null> {
  const saved = useDownloadsStore.getState().items[track.id]?.lyrics;
  if (saved) return Promise.resolve(saved);
  let result = cache.get(track.id);
  if (!result) {
    result = lookUp(track);
    cache.set(track.id, result);
    result.catch(() => cache.delete(track.id));
  }
  return result;
}

const STAMP = /\[(\d{1,3}):(\d{2}(?:\.\d{1,3})?)\]/g;

export function parseLrc(lrc: string): LyricLine[] {
  return lrc
    .split("\n")
    .flatMap((line) => {
      const text = line.replace(STAMP, "").trim();
      return [...line.matchAll(STAMP)].map((m) => ({
        time: Number(m[1]) * 60 + Number(m[2]),
        text,
      }));
    })
    .sort((a, b) => a.time - b.time);
}

/** Lyrics as plain text, taken from the synced version when that is all there is. */
export function plainText(lyrics: Lyrics): string | null {
  return lyrics.plain ?? lyrics.synced?.replace(STAMP, "").replace(/^ +/gm, "") ?? null;
}

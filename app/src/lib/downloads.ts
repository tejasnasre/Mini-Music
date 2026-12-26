import { Directory, File, Paths } from "expo-file-system";
import { Image } from "expo-image";

import { api } from "@/lib/api";
import { countSongs } from "@/lib/format";
import { getLyrics, LyricsBusyError, plainText, type Lyrics } from "@/lib/lyrics";
import { writeTags } from "@/lib/mp4-tags";
import { toast } from "@/lib/toast";
import { useDownloadsStore, type DownloadJob } from "@/store/downloads";
import { QUALITIES, useSettingsStore, type Quality } from "@/store/settings";
import type { Track } from "@/types/track";

const songsFolder = () => new Directory(Paths.document, "downloads");

/** Address of a song's downloaded file, if there is one. */
export function localUri(id: string): string | undefined {
  const item = useDownloadsStore.getState().items[id];
  if (!item) return undefined;
  const file = new File(songsFolder(), item.file);
  return file.exists ? file.uri : undefined;
}

/** "Title - Artist", without characters that file systems reject or that make names too long. */
function baseName(track: Track): string {
  const name = [track.title, track.artists[0]?.name].filter(Boolean).join(" - ");
  const safe = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").replace(/\s+/g, " ");
  return Array.from(safe).slice(0, 60).join("").trim() || track.id;
}

/** Two different songs can share a title and artist, so number the second one. */
function freeName(track: Track): string {
  const { items } = useDownloadsStore.getState();
  const taken = new Set(
    Object.entries(items).flatMap(([id, item]) => (id === track.id ? [] : [item.file])),
  );
  const base = baseName(track);
  let name = `${base}.m4a`;
  for (let n = 2; taken.has(name); n++) name = `${base} (${n}).m4a`;
  return name;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Lyrics for the file. A long playlist can hit the service's limit, so give it time to recover. */
async function lyricsForFile(track: Track): Promise<Lyrics | null> {
  for (const pause of [10_000, 20_000]) {
    try {
      return await getLyrics(track);
    } catch (err: unknown) {
      if (!(err instanceof LyricsBusyError)) throw err;
      await wait(pause);
    }
  }
  return getLyrics(track);
}

async function fetchCover(url: string): Promise<Uint8Array | null> {
  const res = await fetch(url);
  return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
}

/** Runs a step the song can do without; a failure is logged and gives null. */
async function optional<T>(what: string, step: () => Promise<T>): Promise<T | null> {
  try {
    return await step();
  } catch (err: unknown) {
    console.warn(`[Downloads] ${what}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

async function copyToPhone(uri: string, name: string, mimeType: string, content: Uint8Array | string) {
  const folder = new Directory(uri);
  folder.list().find((entry) => entry.name === name)?.delete();
  await folder.createFile(name, mimeType).write(content);
}

const stillWanted = (job: DownloadJob) => useDownloadsStore.getState().jobs.includes(job);

async function download(job: DownloadJob): Promise<void> {
  const { embedLyrics, phoneFolder, saveLrc } = useSettingsStore.getState();
  // Ask for the song again: saved tracks can be old and only know one quality.
  const { track, files } = await api.getTrack(job.track.id);
  const wanted = QUALITIES.slice(QUALITIES.indexOf(job.quality));
  const source =
    wanted.map((q) => files.find((f) => f.quality === q)).find(Boolean) ?? files[files.length - 1];
  if (!source) throw new Error("No audio file for this song");

  const temp = new File(Paths.cache, "download.m4a");
  await File.downloadFileAsync(source.url, temp, { idempotent: true });
  if (!stillWanted(job)) return temp.delete();

  const needsLyrics = embedLyrics !== "off" || (phoneFolder && saveLrc);
  const [cover, lyrics] = await Promise.all([
    optional("No cover", () => fetchCover(track.cover_image)),
    needsLyrics ? optional("No lyrics", () => lyricsForFile(track)) : null,
    // The player shows the big cover, also without internet
    optional("Cover not saved", () => Image.prefetch(track.cover_image, "disk")),
  ]);
  if (!stillWanted(job)) return temp.delete();

  // A song without tags still plays, so a tagging problem doesn't fail the download.
  await optional("Not tagged", async () => {
    const handle = temp.open();
    try {
      await writeTags(handle, {
        title: track.title,
        artist: track.artists.map((a) => a.name).join(", "),
        album: track.album,
        year: track.release_date.slice(0, 4),
        genre: track.language,
        comment: track.copyright ?? undefined,
        cover,
        lyrics:
          (lyrics &&
            embedLyrics !== "off" &&
            ((embedLyrics === "synced" && lyrics.synced) || plainText(lyrics))) ||
          undefined,
      });
    } finally {
      handle.close();
    }
  });

  const folder = songsFolder();
  folder.create({ intermediates: true, idempotent: true });
  const name = freeName(track);
  const saved = new File(folder, name);
  if (saved.exists) saved.delete();
  await temp.move(saved);

  const item = { track, file: name, quality: source.quality, size: saved.size ?? 0, lyrics };
  useDownloadsStore.setState((s) => ({ items: { ...s.items, [track.id]: item } }));

  if (phoneFolder) {
    const copied = await optional("No phone copy", async () => {
      await copyToPhone(phoneFolder.uri, name, "audio/mp4", await saved.bytes());
      const lrc = saveLrc && lyrics?.synced;
      if (lrc) {
        const lrcName = name.replace(/m4a$/, "lrc");
        await copyToPhone(phoneFolder.uri, lrcName, "application/octet-stream", lrc);
      }
      return true;
    });
    if (!copied) {
      toast({
        label: `Couldn't copy to ${phoneFolder.name}`,
        description: "The song is saved in the app. Pick the folder again in Settings.",
      });
    }
  }
}

let running = false;

/** Adds songs to the download list and works through it one at a time. */
export async function downloadSongs(tracks: Track[], quality: Quality): Promise<void> {
  useDownloadsStore.setState((s) => {
    const listed = new Set([...Object.keys(s.items), ...s.jobs.map((j) => j.track.id)]);
    const fresh = tracks.filter((t) => !listed.has(t.id)).map((track) => ({ track, quality }));
    return { jobs: [...s.jobs, ...fresh] };
  });
  if (running) return;
  running = true;

  const saved: Track[] = [];
  let failed = 0;
  for (let job; (job = useDownloadsStore.getState().jobs[0]); ) {
    const current = job;
    try {
      await download(current);
      if (stillWanted(current)) saved.push(current.track);
    } catch (err: unknown) {
      console.warn("[Downloads] Failed:", err instanceof Error ? err.message : err);
      failed++;
    }
    useDownloadsStore.setState((s) => ({ jobs: s.jobs.filter((j) => j !== current) }));
  }
  running = false;

  if (failed) {
    toast({
      variant: "danger",
      label: `${countSongs(failed)} couldn't be downloaded`,
      description: "Check your connection and try again.",
    });
  } else if (saved.length) {
    toast(saved.length === 1 ? `Downloaded ${saved[0].title}` : `Downloaded ${countSongs(saved.length)}`);
  }
}

/** Drops the song that is downloading and everything waiting behind it. */
export function cancelDownloads() {
  useDownloadsStore.setState({ jobs: [] });
}

/** Deletes the app's copy of a song. A copy in the phone folder stays. */
export function removeDownload(id: string) {
  const { [id]: item, ...rest } = useDownloadsStore.getState().items;
  if (!item) return;
  const file = new File(songsFolder(), item.file);
  if (file.exists) file.delete();
  useDownloadsStore.setState({ items: rest });
}

import { downloadSongs } from "@/lib/downloads";
import { toast } from "@/lib/toast";
import { openScreen } from "@/lib/screens";
import { useDownloadsStore } from "@/store/downloads";
import { usePlayerStore } from "@/store/player";
import { useSettingsStore } from "@/store/settings";
import { usePendingDownloads, usePendingTrack } from "@/store/pending";
import type { Collection } from "@/types/collection";
import type { Track } from "@/types/track";

export function openArtist(artist: { id?: string; name: string }) {
  if (!artist.id) return;
  openScreen({ pathname: "/(app)/artist/[id]", params: { id: artist.id } });
}

export function openCollection({ kind, id }: Pick<Collection, "kind" | "id">) {
  openScreen({ pathname: "/(app)/collection/[kind]/[id]", params: { kind, id } });
}

/** Start playback and open the full player if the setting allows. */
export function startPlayback(track: Track, queue: Track[]) {
  void usePlayerStore.getState().playTrack(track, queue.length ? queue : [track]);
  if (useSettingsStore.getState().autoOpenPlayer) openScreen("/(app)/player");
}

/** Open the "add to playlist" sheet for any track (not just ones already played). */
export function openAddToPlaylist(track: Track) {
  usePendingTrack.setState({ track });
  openScreen({ pathname: "/(app)/add-to-playlist", params: { trackId: track.id } });
}

/** Open the menu with everything that can be done with a song. */
export function openSongMenu(track: Track) {
  usePendingTrack.setState({ track });
  openScreen("/song-menu");
}

/** Download songs, asking for a quality first unless Settings already has one. */
export function startDownload(tracks: Track[]) {
  const { items, jobs } = useDownloadsStore.getState();
  const listed = new Set([...Object.keys(items), ...jobs.map((j) => j.track.id)]);
  const fresh = tracks.filter((t) => !listed.has(t.id));
  if (!fresh.length) {
    toast("Already in your downloads");
    return;
  }

  const { downloadQuality } = useSettingsStore.getState();
  if (downloadQuality === "ask") {
    usePendingDownloads.setState({ tracks: fresh });
    openScreen("/download");
  } else {
    void downloadSongs(fresh, downloadQuality);
  }
}

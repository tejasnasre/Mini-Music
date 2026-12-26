/**
 * Writes song details (title, artist, cover, lyrics…) into an .m4a file.
 *
 * An MP4 file is a list of boxes: 4 bytes of size, 4 bytes of type, then the
 * content. Tags live inside the `moov` box. Growing `moov` in place would move
 * the audio that follows it and break every offset stored in the file, so the
 * new `moov` is appended at the end and the old one is relabelled as free space.
 */

export interface SongTags {
  title: string;
  artist: string;
  album?: string;
  year?: string;
  genre?: string;
  comment?: string;
  lyrics?: string;
  cover?: Uint8Array | null;
}

/** The parts of expo-file-system's FileHandle that tagging needs. */
export interface RandomAccessFile {
  offset: number | null;
  size: number | null;
  readBytes(length: number): Promise<Uint8Array>;
  writeBytes(bytes: Uint8Array): Promise<void>;
}

const TEXT = 1;
const JPEG = 13;
const PNG = 14;

const latin1 = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const utf8 = (s: string) => new TextEncoder().encode(s);

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

function uint32(n: number): Uint8Array {
  return Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n);
}

function box(type: string, ...content: Uint8Array[]): Uint8Array {
  const body = concat(content);
  return concat([uint32(body.length + 8), latin1(type), body]);
}

function readHeader(bytes: Uint8Array, at: number) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    size: view.getUint32(at),
    type: String.fromCharCode(...bytes.subarray(at + 4, at + 8)),
  };
}

/** One tag: the value sits in a `data` box that says what kind of value it is. */
const tag = (name: string, kind: number, value: Uint8Array) =>
  box(name, box("data", uint32(kind), uint32(0), value));

function buildTags(t: SongTags): Uint8Array {
  const texts: [string, string | undefined][] = [
    ["\u00a9nam", t.title],
    ["\u00a9ART", t.artist],
    ["\u00a9alb", t.album],
    ["\u00a9day", t.year],
    ["\u00a9gen", t.genre],
    ["\u00a9cmt", t.comment],
    ["\u00a9lyr", t.lyrics],
  ];
  const items = texts.flatMap(([name, value]) => (value ? [tag(name, TEXT, utf8(value))] : []));
  if (t.cover?.length) items.push(tag("covr", t.cover[0] === 0x89 ? PNG : JPEG, t.cover));

  const handler = box("hdlr", uint32(0), uint32(0), latin1("mdirappl"), new Uint8Array(9));
  return box("udta", box("meta", uint32(0), handler, box("ilst", ...items)));
}

/** Copy of `moov` with its old tags replaced. */
function retagMoov(moov: Uint8Array, tags: SongTags): Uint8Array {
  const kept: Uint8Array[] = [];
  for (let at = 8; at < moov.length; ) {
    const { size, type } = readHeader(moov, at);
    if (size < 8 || at + size > moov.length) throw new Error("Unexpected audio file layout");
    if (type !== "udta") kept.push(moov.subarray(at, at + size));
    at += size;
  }
  return box("moov", ...kept, buildTags(tags));
}

export async function writeTags(file: RandomAccessFile, tags: SongTags): Promise<void> {
  const end = file.size ?? 0;
  for (let at = 0; at + 8 <= end; ) {
    file.offset = at;
    const { size, type } = readHeader(await file.readBytes(8), 0);
    if (type === "moov") {
      file.offset = at;
      const moov = retagMoov(await file.readBytes(size), tags);
      file.offset = end;
      await file.writeBytes(moov);
      file.offset = at + 4;
      await file.writeBytes(latin1("free"));
      return;
    }
    // 0 = "runs to the end of the file", 1 = 64-bit size; neither comes before moov here
    if (size < 8) break;
    at += size;
  }
  throw new Error("Unexpected audio file layout");
}

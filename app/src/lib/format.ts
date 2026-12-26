/** 1234567 → "1.2M" */
export function compact(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The 150×150 version of a cover, for rows and blurred backgrounds. Covers with only one size stay as they are. */
export const smallCover = (url: string) => url.replace(/500x500(?=\.\w+$)/, "150x150");

/** Seconds → "3:07" */
export function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

/** Bytes → "9.4 MB" */
export const formatSize = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`;

export const countSongs = (n: number) => `${n} ${n === 1 ? "song" : "songs"}`;

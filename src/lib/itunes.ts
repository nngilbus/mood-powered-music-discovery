import { z } from "zod";

const responseSchema = z.object({ results: z.array(z.object({
  artworkUrl100: z.string().url().optional(),
  previewUrl: z.string().url().optional(),
})) });

export function itunesSearchUrl(title: string, artist: string): string {
  return `https://itunes.apple.com/search?${new URLSearchParams({ term: `${title} ${artist}`, entity: "song", limit: "1" })}`;
}

export function parseItunesSong(data: unknown) {
  const match = responseSchema.parse(data).results[0];
  return match ? { artwork: match.artworkUrl100?.replace("100x100", "600x600") ?? null, preview: match.previewUrl ?? null } : null;
}

export async function lookupItunesSong(title: string, artist: string, signal: AbortSignal) {
  const response = await fetch(itunesSearchUrl(title, artist), { signal });
  if (!response.ok) throw new Error("Song lookup unavailable");
  return parseItunesSong(await response.json());
}
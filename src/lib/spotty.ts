import { z } from "zod";

/** Spotty always recommends exactly this many songs. */
export const SONG_COUNT = 7;

export const songSchema = z.object({
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().min(1).max(200),
  reason: z.string().trim().min(1).max(300),
});

export const spottyPicksSchema = z.object({
  reply: z.string().trim().min(1).max(400),
  songs: z.array(songSchema).length(SONG_COUNT),
});

export const moodInputSchema = z.object({ mood: z.string().trim().min(1).max(300) });

export type Song = z.infer<typeof songSchema>;
export type SpottyPicks = z.infer<typeof spottyPicksSchema>;
export type SpottyResult = ({ ok: true } & SpottyPicks) | { ok: false; error: string };

/** Opens a Spotify search for "title artist". */
export function spotifySearchUrl(title: string, artist: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`;
}

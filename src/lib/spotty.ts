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

const songIdentitySchema = songSchema.pick({ title: true, artist: true });
export const spottyInputSchema = moodInputSchema.extend({
  feedback: z.string().trim().max(300).default(""),
  preferences: z.array(songIdentitySchema.extend({ reaction: z.enum(["love", "reject"]) })).default([]),
  previousSongs: z.array(songIdentitySchema).default([]),
});
export type SpottyInput = z.infer<typeof spottyInputSchema>;
export type SongPreference = SpottyInput["preferences"][number];

export function songKey(song: { title: string; artist: string }): string {
  return JSON.stringify([song.title.trim().toLowerCase(), song.artist.trim().toLowerCase()]);
}

export function buildSpottyContext(input: SpottyInput): string {
  return JSON.stringify({ originalMood: input.mood, feedback: input.feedback,
    lovedSongs: input.preferences.filter((song) => song.reaction === "love"),
    rejectedSongs: input.preferences.filter((song) => song.reaction === "reject"),
    previouslyRecommendedSongs: input.previousSongs });
}

export function hasFreshSongs(songs: Song[], previousSongs: SpottyInput["previousSongs"]): boolean {
  const keys = songs.map(songKey);
  const previous = new Set(previousSongs.map(songKey));
  return songs.length === SONG_COUNT && new Set(keys).size === SONG_COUNT && keys.every((key) => !previous.has(key));
}

export type Song = z.infer<typeof songSchema>;
export type SpottyPicks = z.infer<typeof spottyPicksSchema>;
export type SpottyResult = ({ ok: true } & SpottyPicks) | { ok: false; error: string };

/** Opens a Spotify search for "title artist". */
export function spotifySearchUrl(title: string, artist: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`;
}

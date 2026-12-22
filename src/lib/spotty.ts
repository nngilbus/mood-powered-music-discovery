import { z } from "zod";

/** Spotty always recommends exactly this many songs. */
export const SONG_COUNT = 7;

export const songSchema = z.object({
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().min(1).max(200),
  reason: z.string().trim().min(1).max(300),
});

/** When a message suggests self-harm or crisis, Spotty shows at most this many gentle songs. */
export const CRISIS_SONG_LIMIT = 3;

export const spottyPicksSchema = z.object({
  reply: z.string().trim().min(1).max(400),
  crisis: z.boolean().default(false),
  /** True when the message was neither about music nor a mood; Spotty looks confused but still picks songs. */
  offTopic: z.boolean().default(false),
  songs: z.array(songSchema).min(1).max(SONG_COUNT),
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

const GENTLE_REQUEST = "I am having a really hard time right now and need gentle, calming, comforting music.";

export function buildSpottyContext(input: SpottyInput): string {
  // In a crisis the AI gets a gentle stand-in request, so it stays focused on calm, comforting music.
  const crisis = needsCrisisSupport(input);
  return JSON.stringify({ originalMood: crisis ? GENTLE_REQUEST : input.mood, feedback: crisis ? "" : input.feedback, crisisSupport: crisis,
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

const CRISIS_PATTERNS = [
  /\bsuicid/,
  /\bkill(ing)? my ?self\b/,
  /\b(end|ending|take|taking) my (own )?life\b/,
  /\bend(ing)? it all\b/,
  /\b(want to|wanna|wish i could|wish i was|wish i were|ready to|going to|rather) (just )?(die|be dead|disappear)\b/,
  /\b(don't|dont|do not) (want to|wanna) (live|be alive|be here|exist|wake up)\b/,
  /\bno (reason|point) (to|in) (live|living|go on|going on)\b/,
  /\bbetter off (dead|without me)\b/,
  /\bself[- ]?harm/,
  /\b(hurt|hurting|harm|harming|cut|cutting) my ?self\b/,
  /\b(can't|cant|cannot) go on\b/,
  /\bnot worth living\b/,
  /\bgive up on life\b/,
  /\bin crisis\b/,
];

/** True when a message suggests self-harm or an emotional crisis. */
export function suggestsCrisis(text: string): boolean {
  const normalized = text.toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ");
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function needsCrisisSupport(input: { mood: string; feedback: string }): boolean {
  return suggestsCrisis(input.mood) || suggestsCrisis(input.feedback);
}

/** Applies the song-count rules: seven fresh songs normally, at most three in a crisis. */
export function finalizePicks(picks: SpottyPicks, input: SpottyInput): SpottyResult {
  if (picks.crisis || needsCrisisSupport(input)) {
    const seen = new Set(input.previousSongs.map(songKey));
    const songs = picks.songs.filter((song) => {
      const key = songKey(song);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, CRISIS_SONG_LIMIT);
    return { ok: true, reply: picks.reply, crisis: true, offTopic: false, songs };
  }
  if (!hasFreshSongs(picks.songs, input.previousSongs)) {
    return { ok: false, error: "Spotty repeated a song instead of finding seven fresh picks. Please try again." };
  }
  return { ok: true, reply: picks.reply, crisis: false, offTopic: picks.offTopic, songs: picks.songs };
}

/** Plain-text list of loved songs for copying, one "Title — Artist" per line. */
export function lovedSongsText(songs: { title: string; artist: string }[]): string {
  return songs.map((song) => `${song.title} — ${song.artist}`).join("\n");
}

/** Opens a Spotify search for "title artist". */
export function spotifySearchUrl(title: string, artist: string): string {
  return `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`;
}

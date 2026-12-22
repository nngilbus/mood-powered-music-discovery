import { describe, expect, it } from "vitest";
import { buildSpottyContext, hasFreshSongs, songKey, spotifySearchUrl, spottyInputSchema, spottyPicksSchema } from "@/lib/spotty";

const song = { title: "Lose Yourself", artist: "Eminem", reason: "Pure focus." };
const picks = (count: number) => ({ reply: "Here you go!", songs: Array.from({ length: count }, () => song) });

describe("Spotty picks", () => {
  it("sends original mood, written feedback, and loved and rejected songs to the AI", () => {
    const input = spottyInputSchema.parse({ mood: "Something energizing to be hyped for a workout", feedback: "More guitar, less pop",
      preferences: [{ ...song, reaction: "love" }, { title: "Physical", artist: "Dua Lipa", reaction: "reject" }], previousSongs: [song] });
    expect(JSON.parse(buildSpottyContext(input))).toEqual({
      originalMood: "Something energizing to be hyped for a workout", feedback: "More guitar, less pop",
      lovedSongs: [{ title: "Lose Yourself", artist: "Eminem", reaction: "love" }],
      rejectedSongs: [{ title: "Physical", artist: "Dua Lipa", reaction: "reject" }],
      previouslyRecommendedSongs: [{ title: "Lose Yourself", artist: "Eminem" }],
    });
  });

  it("accepts only seven distinct fresh songs, never previously recommended songs", () => {
    const fresh = Array.from({ length: 7 }, (_, i) => ({ ...song, title: `New ${i}` }));
    expect(hasFreshSongs(fresh, [song])).toBe(true);
    expect(hasFreshSongs([song, ...fresh.slice(1)], [song])).toBe(false);
    expect(hasFreshSongs(Array.from({ length: 7 }, () => song), [])).toBe(false);
    expect(hasFreshSongs(fresh.slice(1), [])).toBe(false);
    expect(songKey({ title: " Lose Yourself ", artist: "EMINEM" })).toBe(songKey(song));
  });

  it("accepts exactly 7 songs and rejects any other count", () => {
    expect(spottyPicksSchema.safeParse(picks(7)).success).toBe(true);
    expect(spottyPicksSchema.safeParse(picks(6)).success).toBe(false);
    expect(spottyPicksSchema.safeParse(picks(8)).success).toBe(false);
  });

  it("builds a Spotify search link from the URL-encoded title and artist", () => {
    expect(spotifySearchUrl("Don't Stop Me Now", "Queen")).toBe(
      "https://open.spotify.com/search/Don't%20Stop%20Me%20Now%20Queen",
    );
    expect(spotifySearchUrl("Crazy in Love", "Beyoncé & JAY-Z")).toBe(
      "https://open.spotify.com/search/Crazy%20in%20Love%20Beyonc%C3%A9%20%26%20JAY-Z",
    );
  });
});

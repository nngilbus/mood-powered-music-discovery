import { describe, expect, it } from "vitest";
import { buildSpottyContext, finalizePicks, hasFreshSongs, lovedSongsText, songKey, spotifySearchUrl, spottyInputSchema, suggestsCrisis } from "@/lib/spotty";

const song = { title: "Lose Yourself", artist: "Eminem", reason: "Pure focus." };
const picks = (count: number, crisis = false) => ({ reply: "Here you go!", crisis, offTopic: false, songs: Array.from({ length: count }, (_, i) => ({ ...song, title: `Song ${i}` })) });
const ask = (mood: string, feedback = "") => spottyInputSchema.parse({ mood, feedback });

describe("Spotty picks", () => {
  it("sends original mood, written feedback, and loved and rejected songs to the AI", () => {
    const input = spottyInputSchema.parse({ mood: "Something energizing to be hyped for a workout", feedback: "More guitar, less pop",
      preferences: [{ ...song, reaction: "love" }, { title: "Physical", artist: "Dua Lipa", reaction: "reject" }], previousSongs: [song] });
    expect(JSON.parse(buildSpottyContext(input))).toEqual({
      originalMood: "Something energizing to be hyped for a workout", feedback: "More guitar, less pop", crisisSupport: false,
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
    const result = finalizePicks(picks(7), ask("Upbeat songs for a sunny drive"));
    expect(result.ok && !result.crisis && result.songs.length).toBe(7);
    expect(finalizePicks(picks(6), ask("Upbeat songs for a sunny drive")).ok).toBe(false);
    expect(finalizePicks(picks(3), ask("Upbeat songs for a sunny drive")).ok).toBe(false);
  });

  it("recognises messages that suggest self-harm or crisis, and leaves ordinary moods alone", () => {
    for (const text of ["I want to die", "i don’t want to be here anymore", "thinking about suicide", "I keep wanting to hurt myself", "I feel like ending it all", "been self-harming again"]) {
      expect(suggestsCrisis(text), text).toBe(true);
    }
    for (const text of ["Something mellow to help me unwind and focus", "Songs to die for", "Killer workout tracks", "Sad songs after a breakup", "Songs like Misery Business but modern"]) {
      expect(suggestsCrisis(text), text).toBe(false);
    }
  });

  it("shows at most 3 songs, not 7, when the message suggests crisis", () => {
    const fromMessage = finalizePicks(picks(7), ask("I want to die"));
    expect(fromMessage).toMatchObject({ ok: true, crisis: true });
    expect(fromMessage.ok && fromMessage.songs.length).toBe(3);
    const fromFeedback = finalizePicks(picks(3), ask("Something mellow", "honestly I want to kill myself"));
    expect(fromFeedback.ok && fromFeedback.crisis && fromFeedback.songs.length).toBe(3);
    const flaggedByAi = finalizePicks(picks(5, true), ask("everything feels hopeless and I am done"));
    expect(flaggedByAi.ok && flaggedByAi.crisis && flaggedByAi.songs.length).toBe(3);
    expect(JSON.parse(buildSpottyContext(ask("I want to die")))).toMatchObject({ crisisSupport: true, feedback: "", originalMood: expect.stringContaining("gentle, calming") });
  });

  it("copies loved songs as one title and artist per line", () => {
    expect(lovedSongsText([{ title: "Lose Yourself", artist: "Eminem" }, { title: "Physical", artist: "Dua Lipa" }])).toBe("Lose Yourself — Eminem\nPhysical — Dua Lipa");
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

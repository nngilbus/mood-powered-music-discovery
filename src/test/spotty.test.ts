import { describe, expect, it } from "vitest";
import { spotifySearchUrl, spottyPicksSchema } from "@/lib/spotty";

const song = { title: "Lose Yourself", artist: "Eminem", reason: "Pure focus." };
const picks = (count: number) => ({ reply: "Here you go!", songs: Array.from({ length: count }, () => song) });

describe("Spotty picks", () => {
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

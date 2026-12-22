import { describe, expect, it } from "vitest";
import { visibleSongRange } from "@/components/song-carousel";

const cards = Array.from({ length: 7 }, (_, i) => ({ left: i * 184, width: 172 }));
describe("visible song range", () => {
  it("counts the four visible desktop cards out of seven", () => {
    expect(visibleSongRange(cards, 0, 716)).toEqual({ first: 1, last: 4 });
    expect(visibleSongRange(cards, 184, 716)).toEqual({ first: 2, last: 5 });
    expect(visibleSongRange(cards, 560, 716)).toEqual({ first: 4, last: 7 });
  });
  it("updates the range for a phone and ignores tiny edge slivers", () => {
    expect(visibleSongRange(cards, 0, 350)).toEqual({ first: 1, last: 2 });
    expect(visibleSongRange(cards, 184, 350)).toEqual({ first: 2, last: 3 });
    expect(visibleSongRange(cards, 0, 195)).toEqual({ first: 1, last: 1 });
  });
});
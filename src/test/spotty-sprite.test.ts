import { describe, expect, it } from "vitest";
import { buildSpottyFrame, PIXEL, SPRITE_SIZE, spottyPalette, spottySpriteSheet } from "@/lib/spotty-sprite";

const base = { skin: 0, hair: 0, brows: 0, eyes: 0 };
const counts = { skin: 8, hair: 8, brows: 6, eyes: 6 } as const;
const text = (grid: Uint8Array) => Array.from(grid).join("");

describe("pixel-art Spotty", () => {
  it("draws every look on a 32x32 grid wrapped in a one-pixel dark outline", () => {
    for (const key of Object.keys(counts) as (keyof typeof counts)[]) for (let option = 0; option < counts[key]; option++) for (const frame of [0, 1] as const) {
      const grid = buildSpottyFrame({ ...base, [key]: option }, frame);
      expect(grid.length).toBe(SPRITE_SIZE * SPRITE_SIZE);
      const at = (x: number, y: number) => (x < 0 || y < 0 || x >= SPRITE_SIZE || y >= SPRITE_SIZE ? -1 : grid[y * SPRITE_SIZE + x]);
      for (let y = 0; y < SPRITE_SIZE; y++) for (let x = 0; x < SPRITE_SIZE; x++) {
        const pixel = at(x, y);
        if (pixel === PIXEL.clear || pixel === PIXEL.outline) continue;
        // A coloured pixel never touches empty space or the edge of the grid: the outline is always in between.
        for (const side of [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)]) { expect(side).not.toBe(PIXEL.clear); expect(side).not.toBe(-1); }
      }
    }
  });
  it("keeps the same parts on every sprite: face, green headphones, eyes, brows and smile", () => {
    const grid = buildSpottyFrame(base);
    for (const part of [PIXEL.skin, PIXEL.skinShadow, PIXEL.skinLight, PIXEL.green, PIXEL.greenShadow, PIXEL.greenLight, PIXEL.ink]) expect(grid).toContain(part);
    expect(buildSpottyFrame({ ...base, hair: 3 })).toContain(PIXEL.hair);
  });
  it("gives every hairstyle, brow and eye option its own drawing, and every skin tone its own three shades", () => {
    for (const key of ["hair", "brows", "eyes"] as const) {
      const drawings = new Set(Array.from({ length: counts[key] }, (_, option) => text(buildSpottyFrame({ ...base, [key]: option }))));
      expect(drawings.size).toBe(counts[key]);
    }
    const tones = new Set(Array.from({ length: counts.skin }, (_, skin) => spottyPalette(skin).slice(PIXEL.skin, PIXEL.skinLight + 1).join()));
    expect(tones.size).toBe(counts.skin);
    expect(new Set(spottyPalette(0).slice(PIXEL.skin, PIXEL.skinLight + 1)).size).toBe(3);
  });
  it("has a second idle frame that differs from the resting one, for every look", () => {
    for (let eyes = 0; eyes < counts.eyes; eyes++) expect(text(buildSpottyFrame({ ...base, eyes }, 1))).not.toBe(text(buildSpottyFrame({ ...base, eyes }, 0)));
    expect(spottySpriteSheet(base)).toMatch(/^data:image\/png;base64,/);
  });
});

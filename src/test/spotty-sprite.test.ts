import { describe, expect, it } from "vitest";
import { emotionForReaction, emotionForResult } from "@/lib/spotty-emotions";
import { buildSpottyFrame, EYE_COLORS, HAIR_COLORS, PIXEL, shadowOf, SPRITE_FRAMES, SPRITE_SIZE, spottyPalette, spottySpriteSheet } from "@/lib/spotty-sprite";

const base = { skin: 0, hair: 0, brows: 0, eyes: 0, hairColor: 1, eyeColor: 0 };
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
  it("offers the ten hair colours and eight eye colours, each flat with one shadow shade, defaulting to Dark brown", () => {
    expect(HAIR_COLORS.map((color) => `${color.name} ${color.hex}`)).toEqual(["Black #1C1C1C", "Dark brown #3B2A20", "Brown #6B4423", "Auburn #8D3B1F", "Ginger #C8642B", "Blonde #E3C16F", "Platinum #E8E4D9", "Gray #9A9A9A", "Pink #F38BB8", "Blue #4A7BF7"]);
    expect(EYE_COLORS.map((color) => `${color.name} ${color.hex}`)).toEqual(["Dark brown #3D2314", "Brown #7A4A26", "Hazel #8E7A3B", "Green #3F8F4F", "Blue #3A78C2", "Gray #8A96A3", "Amber #C98A2B", "Violet #7B5BC9"]);
    expect(spottyPalette(0)[PIXEL.hair]).toBe("#3b2a20");
    expect(spottyPalette(0)[PIXEL.iris]).toBe("#3d2314");
    HAIR_COLORS.forEach((color, index) => {
      const palette = spottyPalette(0, index, 0);
      expect(palette[PIXEL.hair]).toBe(color.hex.toLowerCase());
      expect(palette[PIXEL.hairLight]).toBe(color.hex.toLowerCase());
      expect(palette[PIXEL.hairShadow]).toBe(shadowOf(color.hex.toLowerCase()));
    });
    EYE_COLORS.forEach((color, index) => {
      const palette = spottyPalette(0, 1, index);
      expect(palette[PIXEL.iris]).toBe(color.hex.toLowerCase());
      expect(palette[PIXEL.irisShadow]).toBe(shadowOf(color.hex.toLowerCase()));
    });
  });
  it("draws brows in the hair colour, on every hairstyle and brow shape", () => {
    for (let brows = 0; brows < counts.brows; brows++) expect(buildSpottyFrame({ ...base, brows })).toContain(PIXEL.hair);
    // With no hair, the only hair-coloured pixels are the brows.
    expect(Array.from(buildSpottyFrame(base)).filter((pixel) => pixel === PIXEL.hair).length).toBe(8);
  });
  it("shows the eye colour on every eye style: as the iris when open, as the eyelid line when closed or smiling", () => {
    for (let eyes = 0; eyes < counts.eyes; eyes++) for (const frame of [0, 1] as const) expect(buildSpottyFrame({ ...base, eyes }, frame)).toContain(PIXEL.iris);
    const at = (grid: Uint8Array, x: number, y: number) => grid[y * SPRITE_SIZE + x];
    const crescents = buildSpottyFrame({ ...base, eyes: 2 });
    for (const [x, y] of [[10, 17], [11, 16], [12, 16], [13, 17]] as const) expect(at(crescents, x, y)).toBe(PIXEL.iris);
    const dots = buildSpottyFrame({ ...base, eyes: 0 });
    expect(at(dots, 11, 17)).toBe(PIXEL.iris);
    expect(at(dots, 11, 16)).toBe(PIXEL.irisShadow);
  });
  it("draws a distinct expression for every emotion while keeping the look's hair, outline and colours", () => {
    const look = { ...base, hair: 3, eyes: 4, hairColor: 8, eyeColor: 3 };
    const frames = SPRITE_FRAMES.map(([frame, mood]) => buildSpottyFrame(look, frame, mood));
    expect(new Set(frames.map(text)).size).toBe(SPRITE_FRAMES.length);
    const hairPixels = (grid: Uint8Array) => Array.from(grid).filter((pixel) => pixel >= PIXEL.hair && pixel <= PIXEL.hairLight).length;
    for (const grid of frames) {
      expect(hairPixels(grid)).toBeGreaterThan(hairPixels(buildSpottyFrame(look)) - 12);
      expect(grid).toContain(PIXEL.iris);
      expect(grid).toContain(PIXEL.green);
      const at = (x: number, y: number) => (x < 0 || y < 0 || x >= SPRITE_SIZE || y >= SPRITE_SIZE ? -1 : grid[y * SPRITE_SIZE + x]);
      for (let y = 0; y < SPRITE_SIZE; y++) for (let x = 0; x < SPRITE_SIZE; x++) {
        const pixel = at(x, y);
        if (pixel === PIXEL.clear || pixel === PIXEL.outline) continue;
        for (const side of [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)]) { expect(side).not.toBe(PIXEL.clear); expect(side).not.toBe(-1); }
      }
    }
    expect(buildSpottyFrame(look, 0, "joy")).toContain(PIXEL.blush);
    expect(buildSpottyFrame(look)).not.toContain(PIXEL.blush);
  });
  it("picks the emotion for each thing the user does", () => {
    expect(emotionForReaction("love", 1)).toBe("joy");
    expect(emotionForReaction("love", 2)).toBe("joy");
    expect(emotionForReaction("love", 3)).toBe("party");
    expect(emotionForReaction("reject", 5)).toBe("sad");
    expect(emotionForResult({ ok: true, songs: [1, 2, 3] })).toBe("proud");
    expect(emotionForResult({ ok: true, offTopic: true, songs: [1] })).toBe("confused");
    expect(emotionForResult({ ok: true, songs: [] })).toBe("confused");
    expect(emotionForResult({ ok: false })).toBe("confused");
    expect(emotionForResult({ ok: true, crisis: true, songs: [1] })).toBeNull();
  });
});

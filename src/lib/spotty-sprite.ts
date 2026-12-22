// Pixel-art Spotty: a 32x32 sprite drawn block by block, with one sheet holding the idle frames and every expression.
export const SPRITE_SIZE = 32;
export type SpriteLook = { skin: number; hair: number; brows: number; eyes: number; hairColor: number; eyeColor: number };

// Palette indexes. 0 is transparent; every colour family has base, shadow and highlight.
export const PIXEL = { clear: 0, outline: 1, skin: 2, skinShadow: 3, skinLight: 4, hair: 5, hairShadow: 6, hairLight: 7, green: 8, greenShadow: 9, greenLight: 10, ink: 11, glint: 12, iris: 13, irisShadow: 14, blush: 15 } as const;

const SKIN_TONES: readonly (readonly [string, string, string])[] = [
  ["#f2a24b", "#cc7729", "#ffc780"],
  ["#f6e0cf", "#d9b79f", "#fff6ee"],
  ["#efc3a4", "#cf9a79", "#fcdcc7"],
  ["#dcb377", "#b88b51", "#efd09d"],
  ["#c38f69", "#9f6c48", "#d9ac89"],
  ["#a06f4d", "#7c5035", "#ba8b6a"],
  ["#7a5139", "#5a3725", "#956b52"],
  ["#5a3b2c", "#40271b", "#76533f"],
];
export type ColorChoice = { name: string; hex: string };
/** Hair colours; brows always take the same colour. Index 1 (Dark brown) is the default. */
export const HAIR_COLORS: readonly ColorChoice[] = [
  { name: "Black", hex: "#1C1C1C" }, { name: "Dark brown", hex: "#3B2A20" }, { name: "Brown", hex: "#6B4423" }, { name: "Auburn", hex: "#8D3B1F" }, { name: "Ginger", hex: "#C8642B" },
  { name: "Blonde", hex: "#E3C16F" }, { name: "Platinum", hex: "#E8E4D9" }, { name: "Gray", hex: "#9A9A9A" }, { name: "Pink", hex: "#F38BB8" }, { name: "Blue", hex: "#4A7BF7" },
];
/** Eye colours. Index 0 (Dark brown) is the default. */
export const EYE_COLORS: readonly ColorChoice[] = [
  { name: "Dark brown", hex: "#3D2314" }, { name: "Brown", hex: "#7A4A26" }, { name: "Hazel", hex: "#8E7A3B" }, { name: "Green", hex: "#3F8F4F" },
  { name: "Blue", hex: "#3A78C2" }, { name: "Gray", hex: "#8A96A3" }, { name: "Amber", hex: "#C98A2B" }, { name: "Violet", hex: "#7B5BC9" },
];
export const DEFAULT_HAIR_COLOR = 1;
export const DEFAULT_EYE_COLOR = 0;
/** The single shadow shade for a flat colour: the same hue, darker. */
export function shadowOf(hex: string, amount = 0.6): string {
  return `#${[1, 3, 5].map((start) => Math.round(parseInt(hex.slice(start, start + 2), 16) * amount).toString(16).padStart(2, "0")).join("")}`;
}
const FIXED_COLORS = { outline: "#09070d", green: "#1db954", greenShadow: "#12813a", greenLight: "#74eca0", ink: "#1a100d", glint: "#ffffff", blush: "#ff7d93" } as const;

export function spottyPalette(skin: number, hairColor = DEFAULT_HAIR_COLOR, eyeColor = DEFAULT_EYE_COLOR): string[] {
  const tone = SKIN_TONES[skin] ?? SKIN_TONES[0]!;
  const hair = (HAIR_COLORS[hairColor] ?? HAIR_COLORS[DEFAULT_HAIR_COLOR]!).hex.toLowerCase();
  const iris = (EYE_COLORS[eyeColor] ?? EYE_COLORS[DEFAULT_EYE_COLOR]!).hex.toLowerCase();
  // Hair and eyes are flat: one colour and one shadow shade (the hair highlight slot repeats the flat colour).
  return ["#000000", FIXED_COLORS.outline, tone[0], tone[1], tone[2], hair, shadowOf(hair), hair, FIXED_COLORS.green, FIXED_COLORS.greenShadow, FIXED_COLORS.greenLight, FIXED_COLORS.ink, FIXED_COLORS.glint, iris, shadowOf(iris), FIXED_COLORS.blush];
}
/** The base skin colour, for small extras drawn beside the sprite. */
export function spottySkinColor(skin: number): string { return (SKIN_TONES[skin] ?? SKIN_TONES[0]!)[0]; }

const CX = 15.5;
const CY = 17.5;
const HEAD = 9.45;
const dist = (x: number, y: number, cx = CX, cy = CY) => Math.hypot(x - cx, y - cy);
const inHead = (x: number, y: number) => dist(x, y) <= HEAD;
const mirror = (x: number) => SPRITE_SIZE - 1 - x;

function hairAt(style: number, x: number, y: number): boolean {
  const head = inHead(x, y);
  const fringe = head && y <= 11;
  const lift = dist(x, y) <= 10.7 && y <= 9;
  const side = Math.min(x, mirror(x)); // distance from the nearer side edge, so every style is symmetric unless it says otherwise
  switch (style) {
    case 1: return (head && y <= 10) || (head && y <= 12 && side <= 7);
    case 2: return (head && y <= (x % 4 < 2 ? 12 : 11)) || [-2.65, -2.1, -1.57, -1.04, -0.49].some((angle) => dist(x, y, CX + Math.cos(angle) * 11.6, CY + Math.sin(angle) * 11.6) <= 3.1);
    case 3: return dist(x, y, CX, 12.5) <= 11 && (y <= 11 || (!head && y <= 15));
    case 4: return lift || (head && y <= 13.2 - (x - 6) * 0.3);
    case 5: { const wave = y % 6 < 3 ? 0 : 1; return fringe || lift || (y >= 10 && y <= 27 && side >= 4 + wave && side <= 7 + wave); }
    case 6: return fringe || lift || (y >= 9 && (side === 4 || side === 5 ? y <= 27 : side === 7 || side === 8 ? y <= 25 : false));
    case 7: return fringe || dist(x, y, CX, 3.6) <= 2.7;
    default: return false;
  }
}

type Dot = readonly [number, number];
// Left-side shapes only; the right side is mirrored unless a style draws it by hand.
const BROWS: readonly { left: readonly Dot[]; right?: readonly Dot[] }[] = [
  { left: [[10, 13], [11, 12], [12, 12], [13, 12]] },
  { left: [[10, 12], [11, 12], [12, 12], [13, 12]] },
  { left: [[10, 13], [11, 12], [12, 12], [13, 13]] },
  { left: [[10, 12], [11, 12], [12, 12], [13, 12], [10, 13], [11, 13], [12, 13], [13, 13]] },
  { left: [[10, 11], [11, 11], [12, 11], [13, 12]], right: [[18, 13], [19, 13], [20, 13], [21, 13]] },
  { left: [[11, 12], [12, 12]] },
];
const CLOSED: readonly Dot[] = [[10, 17], [11, 17], [12, 17], [13, 17]];
// `lid` marks closed or smiling eyes, drawn as one eyelid line; `pupil` is a dark centre on the biggest eyes.
const EYES: readonly { left: readonly Dot[]; right?: readonly Dot[]; glint?: readonly Dot[]; pupil?: readonly Dot[]; lid?: boolean; blinks: boolean }[] = [
  { left: [[11, 16], [12, 16], [11, 17], [12, 17]], blinks: true },
  { left: [[11, 15], [12, 15], [11, 16], [12, 16], [11, 17], [12, 17]], blinks: true },
  { left: [[10, 17], [11, 16], [12, 16], [13, 17]], lid: true, blinks: false },
  { left: [[10, 16], [11, 16], [12, 16], [13, 16], [11, 17], [12, 17]], blinks: false },
  { left: [[10, 15], [11, 15], [12, 15], [10, 16], [11, 16], [12, 16], [10, 17], [11, 17], [12, 17]], right: [[19, 15], [20, 15], [21, 15], [19, 16], [20, 16], [21, 16], [19, 17], [20, 17], [21, 17]], glint: [[10, 15], [19, 15]], pupil: [[11, 16], [20, 16]], blinks: true },
  { left: [[11, 16], [12, 16], [11, 17], [12, 17]], right: [[18, 17], [19, 17], [20, 17], [21, 17]], blinks: true },
];
const SMILE: readonly Dot[] = [[12, 21], [13, 22], [14, 22], [15, 22], [16, 22], [17, 22], [18, 22], [19, 21]];
const both = (shape: { left: readonly Dot[]; right?: readonly Dot[] }): Dot[] => [...shape.left, ...(shape.right ?? shape.left.map(([x, y]) => [mirror(x), y] as const))];

/** Expressions. Each keeps the look's skin, hair and colours and only redraws eyes, brows and mouth. */
export type SpriteMood = "neutral" | "bob" | "think" | "thinkBeat" | "joy" | "sad" | "determined" | "confused";
type Shape = { left: readonly Dot[]; right?: readonly Dot[] };
const LOOK_UP: Shape & { lid?: boolean } = { left: [[12, 15], [13, 15], [12, 16], [13, 16]], right: [[20, 15], [21, 15], [20, 16], [21, 16]] };
const MOOD_EYES: Partial<Record<SpriteMood, Shape & { lid?: boolean }>> = {
  think: LOOK_UP, thinkBeat: LOOK_UP,
  joy: { left: [[10, 17], [11, 16], [12, 16], [13, 17]], lid: true },
  sad: { left: [[10, 16], [11, 17], [12, 17], [13, 16]], lid: true },
};
const MOOD_BROWS: Partial<Record<SpriteMood, Shape>> = {
  sad: { left: [[10, 13], [11, 13], [12, 12], [13, 11]] },
  determined: { left: [[10, 11], [11, 11], [12, 12], [13, 13]] },
  confused: { left: [[10, 11], [11, 11], [12, 11], [13, 11]], right: [[18, 13], [19, 13], [20, 13], [21, 13]] },
};
const MOOD_MOUTH: Partial<Record<SpriteMood, readonly Dot[]>> = {
  think: [[15, 22], [16, 22], [17, 22]],
  thinkBeat: [[15, 22], [16, 22], [17, 22]],
  joy: [...SMILE, [13, 21], [14, 21], [15, 21], [16, 21], [17, 21], [18, 21]],
  sad: [[12, 23], [13, 22], [14, 22], [15, 22], [16, 22], [17, 22], [18, 22], [19, 23]],
  determined: [[13, 22], [14, 22], [15, 22], [16, 22], [17, 22], [18, 22], [19, 21]],
  confused: [[14, 22], [15, 22], [16, 21], [17, 21]],
};
const BLUSH: readonly Dot[] = [[8, 19], [9, 19], [22, 19], [23, 19]];
/** The sheet, left to right: rest, idle beat (bob + blink), bob, thinking, thinking with the headphones up, overjoyed, sad, determined, confused. */
export const SPRITE_FRAMES: readonly (readonly [0 | 1, SpriteMood])[] = [[0, "neutral"], [1, "neutral"], [0, "bob"], [0, "think"], [0, "thinkBeat"], [0, "joy"], [0, "sad"], [0, "determined"], [0, "confused"]];

/** One 32x32 frame as palette indexes (row by row). Frame 1 is the idle beat: a one-pixel bob with a blink. */
export function buildSpottyFrame(look: SpriteLook, frame: 0 | 1 = 0, mood: SpriteMood = "neutral"): Uint8Array {
  const lift = mood === "thinkBeat" ? 1 : 0; // headphones bounce up a pixel on the beat
  const size = SPRITE_SIZE;
  const grid = new Uint8Array(size * size);
  const get = (x: number, y: number) => (x < 0 || y < 0 || x >= size || y >= size ? 0 : grid[y * size + x] ?? 0);
  const set = (x: number, y: number, value: number) => { if (x >= 0 && y >= 0 && x < size && y < size) grid[y * size + x] = value; };

  // Face with a lower-right shadow and an upper-left highlight.
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (!inHead(x, y)) continue;
    const shadow = dist(x, y, CX - 1.6, CY - 1.6) > HEAD - 0.7;
    const light = dist(x, y, CX + 2.2, CY + 2.2) > HEAD + 1.1 && x < CX && y < CY - 3;
    set(x, y, shadow ? PIXEL.skinShadow : light ? PIXEL.skinLight : PIXEL.skin);
  }

  // Hair blocks, then shade them from their own outline.
  const hair = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && hairAt(look.hair, x, y);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (!hair(x, y)) continue;
    const bottomEdge = !hair(x, y + 1);
    const topEdge = !hair(x, y - 1);
    const leftEdge = !hair(x - 1, y) && x < CX;
    const rightEdge = !hair(x + 1, y) && x > CX;
    const texture = look.hair === 3 ? (x * 3 + y * 5) % 7 === 0 && y < 9 : look.hair === 6 ? y % 4 === 3 : look.hair === 2 ? (x + y * 2) % 9 === 0 : false;
    set(x, y, bottomEdge || rightEdge || (texture && !topEdge) ? PIXEL.hairShadow : (topEdge && x < CX + 2) || leftEdge ? PIXEL.hairLight : PIXEL.hair);
  }

  // Headphone band sits on top of the hair.
  for (let y = 0; y <= 15; y++) for (let x = 0; x < size; x++) {
    const d = dist(x, y);
    if (d <= 10.5 || d > 12.4) continue;
    set(x, y - lift, d > 11.5 && x < CX + 3 ? PIXEL.greenLight : x > CX + 7 ? PIXEL.greenShadow : PIXEL.green);
  }

  for (const [x, y] of both(MOOD_BROWS[mood] ?? BROWS[look.brows] ?? BROWS[0]!)) if (get(x, y) < PIXEL.hair || get(x, y) > PIXEL.hairLight) set(x, y, PIXEL.hair); // brows match the hair colour
  const eyes: (typeof EYES)[number] = MOOD_EYES[mood] ? { ...MOOD_EYES[mood], blinks: false } : EYES[look.eyes] ?? EYES[0]!;
  if (frame === 1 && eyes.blinks) for (const [x, y] of both({ left: CLOSED.slice(1, 3) })) set(x, y, PIXEL.iris);
  else {
    const right = eyes.right ?? eyes.left.map(([x, y]) => [mirror(x), y] as const);
    for (const eye of [eyes.left, right]) {
      const rows = eye.map(([, y]) => y);
      const top = Math.min(...rows);
      // An open eye is the iris colour with its shadow shade along the top; an eyelid line is the plain colour.
      const open = !eyes.lid && Math.max(...rows) > top;
      for (const [x, y] of eye) set(x, y, open && y === top ? PIXEL.irisShadow : PIXEL.iris);
    }
    for (const [x, y] of eyes.pupil ?? []) set(x, y, PIXEL.ink);
    for (const [x, y] of eyes.glint ?? []) set(x, y, PIXEL.glint);
  }
  for (const [x, y] of MOOD_MOUTH[mood] ?? SMILE) set(x, y, PIXEL.ink);
  if (mood === "joy") for (const [x, y] of BLUSH) set(x, y, PIXEL.blush);

  // Ear cups: highlight on the left column, shadow on the right column and the bottom row.
  for (const left of [3, 25]) for (let y = 14; y <= 21; y++) for (let x = left; x <= left + 3; x++) {
    const corner = (x === left || x === left + 3) && (y === 14 || y === 21);
    if (corner && left === 3 ? x === left : corner && x === left + 3) continue;
    set(x, y - lift, y === 21 || x === left + 3 ? PIXEL.greenShadow : x === left ? PIXEL.greenLight : PIXEL.green);
  }

  // The idle beat drops everything by one pixel.
  if (frame === 1 || mood === "bob") {
    for (let y = size - 1; y > 0; y--) for (let x = 0; x < size; x++) grid[y * size + x] = grid[(y - 1) * size + x] ?? 0;
    for (let x = 0; x < size; x++) grid[x] = 0;
  }

  // One-pixel dark outline around the whole sprite.
  const filled = grid.slice();
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && (filled[y * size + x] ?? 0) !== 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) grid[y * size + x] = PIXEL.outline;
  }
  return grid;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  return table;
})();
function crc32(bytes: number[]): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = (CRC_TABLE[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const u32 = (value: number) => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
function chunk(type: string, data: number[]): number[] {
  const body = [...type].map((letter) => letter.charCodeAt(0)).concat(data);
  return [...u32(data.length), ...body, ...u32(crc32(body))];
}

/** Encodes palette-indexed pixels as an uncompressed PNG data URL, so the browser scales real pixels. */
export function encodeIndexedPng(width: number, height: number, pixels: Uint8Array, palette: string[]): string {
  const raw: number[] = [];
  for (let y = 0; y < height; y++) { raw.push(0); for (let x = 0; x < width; x++) raw.push(pixels[y * width + x] ?? 0); }
  let a = 1, b = 0;
  for (const byte of raw) { a = (a + byte) % 65521; b = (b + a) % 65521; }
  const length = raw.length;
  const zlib = [0x78, 0x01, 0x01, length & 255, length >>> 8, ~length & 255, (~length >>> 8) & 255, ...raw, ...u32(((b << 16) | a) >>> 0)];
  const plte = palette.flatMap((hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)));
  const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunk("IHDR", [...u32(width), ...u32(height), 8, 3, 0, 0, 0]), ...chunk("PLTE", plte), ...chunk("tRNS", [0]), ...chunk("IDAT", zlib), ...chunk("IEND", [])];
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:image/png;base64,${btoa(binary)}`;
}

const sheetCache = new Map<string, string>();
/** One sprite sheet per look, 32px tall, with every frame in SPRITE_FRAMES side by side. */
export function spottySpriteSheet(look: SpriteLook): string {
  const key = `${look.skin}-${look.hair}-${look.brows}-${look.eyes}-${look.hairColor}-${look.eyeColor}`;
  const cached = sheetCache.get(key);
  if (cached) return cached;
  const size = SPRITE_SIZE;
  const count = SPRITE_FRAMES.length;
  const sheet = new Uint8Array(size * count * size);
  SPRITE_FRAMES.forEach(([frame, mood], index) => {
    const grid = buildSpottyFrame(look, frame, mood);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) sheet[y * size * count + index * size + x] = grid[y * size + x] ?? 0;
  });
  const url = encodeIndexedPng(size * count, size, sheet, spottyPalette(look.skin, look.hairColor, look.eyeColor));
  if (sheetCache.size >= 160) sheetCache.clear();
  sheetCache.set(key, url);
  return url;
}

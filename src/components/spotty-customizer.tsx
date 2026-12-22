import { useEffect, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { DEFAULT_EYE_COLOR, DEFAULT_HAIR_COLOR, EYE_COLORS, HAIR_COLORS, spottySpriteSheet } from "@/lib/spotty-sprite";
import type { SpottyEmotion } from "@/lib/spotty-emotions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const SPOTTY_STORAGE_KEY = "discovery-spotty-v1";
export type SpottyLook = { skin: number; hair: number; brows: number; eyes: number; background: number; hairColor: number; eyeColor: number };
export const DEFAULT_SPOTTY: SpottyLook = { skin: 0, hair: 0, brows: 0, eyes: 0, background: 0, hairColor: DEFAULT_HAIR_COLOR, eyeColor: DEFAULT_EYE_COLOR };
const categories = [
  { key: "skin", title: "Skin", options: ["Spotty orange", "Porcelain", "Peach", "Golden", "Warm tan", "Caramel", "Deep brown", "Rich ebony"] },
  { key: "hair", title: "Hairstyle", options: ["No hair", "Close crop", "Soft curls", "Coily crown", "Side sweep", "Long waves", "Locs", "Top bun"] },
  { key: "brows", title: "Brows", options: ["Soft arches", "Straight", "Rounded", "Full", "Playful", "Gentle"] },
  { key: "eyes", title: "Eyes", options: ["Classic dots", "Wide awake", "Happy crescents", "Dreamy", "Bright", "Wink"] },
  { key: "background", title: "Background", options: ["Spotify green", "Midnight", "Sunset orange", "Berry pink", "Ocean blue", "Lavender", "Lemon", "Mint"] },
] as const;
// Colour rows live inside an existing tab, under its grid.
const colorRows = [
  { tab: "hair", key: "hairColor", title: "Hair color", options: HAIR_COLORS },
  { tab: "eyes", key: "eyeColor", title: "Eye color", options: EYE_COLORS },
] as const;

export function parseSpottyLook(raw: string | null): SpottyLook {
  if (!raw) return { ...DEFAULT_SPOTTY };
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return { ...DEFAULT_SPOTTY };
    const record = value as Record<string, unknown>;
    const look = { ...DEFAULT_SPOTTY };
    for (const category of categories) {
      const choice = record[category.key];
      if (typeof choice === "number" && Number.isInteger(choice) && choice >= 0 && choice < category.options.length) look[category.key] = choice;
    }
    for (const row of colorRows) {
      const choice = record[row.key];
      if (typeof choice === "number" && Number.isInteger(choice) && choice >= 0 && choice < row.options.length) look[row.key] = choice;
    }
    return look;
  } catch { return { ...DEFAULT_SPOTTY }; }
}

export function useSpottyLook() {
  const [look, setLook] = useState<SpottyLook>({ ...DEFAULT_SPOTTY });
  const [storageNote, setStorageNote] = useState("");
  useEffect(() => {
    try { setLook(parseSpottyLook(localStorage.getItem(SPOTTY_STORAGE_KEY))); }
    catch { setStorageNote("Choices work here, but this browser can’t save them."); }
  }, []);
  function update(next: SpottyLook) {
    setLook(next);
    try { localStorage.setItem(SPOTTY_STORAGE_KEY, JSON.stringify(next)); setStorageNote(""); }
    catch { setStorageNote("Choices work here, but this browser can’t save them."); }
  }
  return { look, update, storageNote };
}

/** Pixel-art Spotty: a 32x32 sprite sheet scaled up with hard edges; the emotion picks which frames show. */
export function SpottyFace({ look, emotion = "idle" }: { look: SpottyLook; emotion?: SpottyEmotion }) {
  return <span className={`spotty-face spotty-bg-${look.background}`} aria-hidden="true" data-testid="spotty-face" data-emotion={emotion} data-look={`${look.skin}-${look.hair}-${look.brows}-${look.eyes}`} data-colors={`${look.hairColor}-${look.eyeColor}`} data-background={look.background}><span className="spotty-sprite" style={{ backgroundImage: `url(${spottySpriteSheet(look)})` }} /></span>;
}

export function SpottyAvatar({ look, onOpen, small = false, emotion = "idle" }: { look: SpottyLook; onOpen: (button: HTMLButtonElement) => void; small?: boolean; emotion?: SpottyEmotion }) {
  return <button type="button" className={`spotty-avatar-button ${small ? "avatar-small" : ""}`} aria-label="Customize Spotty" onClick={(event) => onOpen(event.currentTarget)}><SpottyFace look={look} emotion={emotion} /></button>;
}

export function SpottyCustomizer({ look, update, open, onOpenChange, storageNote, returnFocus }: { look: SpottyLook; update: (next: SpottyLook) => void; open: boolean; onOpenChange: (open: boolean) => void; storageNote: string; returnFocus: HTMLButtonElement | null }) {
  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent side="bottom" className="spotty-sheet" onCloseAutoFocus={(event) => { event.preventDefault(); returnFocus?.focus(); }}>
      <div className="sheet-handle" aria-hidden="true" />
      <SheetTitle className="customizer-title">Make Spotty yours</SheetTitle>
      <SheetDescription className="customizer-description">A little personality. A lot of you.</SheetDescription>
      <div className="customizer-preview"><SpottyFace look={look} /></div>
      <Tabs defaultValue="skin" className="customizer-tabs">
        <TabsList aria-label="Spotty features" className="customizer-tab-list">
          {categories.map((category) => <TabsTrigger className="customizer-tab" key={category.key} value={category.key}>{category.title}</TabsTrigger>)}
        </TabsList>
        {categories.map((category) => <TabsContent key={category.key} value={category.key} className="customizer-panel">
          <div className="avatar-options" role="group" aria-label={`${category.title} options`}>
            {category.options.map((name, index) => <button key={name} type="button" className="avatar-option" aria-label={name} aria-pressed={look[category.key] === index} onClick={() => update({ ...look, [category.key]: index })}>
              <SpottyFace look={{ ...look, [category.key]: index }} />
              {look[category.key] === index && <span className="option-check"><Check size={11} strokeWidth={3} /></span>}
            </button>)}
          </div>
          <p className="selected-option" role="status">{category.options[look[category.key]]}</p>
          {colorRows.filter((row) => row.tab === category.key).map((row) => <div className="color-row" key={row.key}>
            <p className="color-row-label">{row.title}</p>
            <div className="color-swatches" role="group" aria-label={`${row.title} options`}>
              {row.options.map((color, index) => <button key={color.name} type="button" className="color-swatch" aria-label={color.name} aria-pressed={look[row.key] === index} style={{ backgroundColor: color.hex }} onClick={() => update({ ...look, [row.key]: index })}>
                {look[row.key] === index && <span className="option-check"><Check size={9} strokeWidth={3} /></span>}
              </button>)}
            </div>
            <p className="color-row-name" role="status">{row.options[look[row.key]]?.name}</p>
          </div>)}
        </TabsContent>)}
      </Tabs>
      <p className="customizer-saving" role="status">{storageNote || "Saved automatically on this device."}</p>
      <div className="customizer-actions"><button type="button" className="customizer-reset" onClick={() => update({ ...DEFAULT_SPOTTY })}><RotateCcw size={15} /> Reset</button><button type="button" className="customizer-done" onClick={() => onOpenChange(false)}>Done <Check size={16} /></button></div>
    </SheetContent>
  </Sheet>;
}
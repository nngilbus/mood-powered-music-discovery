import { useEffect, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const SPOTTY_STORAGE_KEY = "discovery-spotty-v1";
export type SpottyLook = { skin: number; hair: number; brows: number; eyes: number };
export const DEFAULT_SPOTTY: SpottyLook = { skin: 0, hair: 0, brows: 0, eyes: 0 };
const categories = [
  { key: "skin", title: "Skin", options: ["Spotty orange", "Porcelain", "Peach", "Golden", "Warm tan", "Caramel", "Deep brown", "Rich ebony"] },
  { key: "hair", title: "Hairstyle", options: ["No hair", "Close crop", "Soft curls", "Coily crown", "Side sweep", "Long waves", "Locs", "Top bun"] },
  { key: "brows", title: "Brows", options: ["Soft arches", "Straight", "Rounded", "Full", "Playful", "Gentle"] },
  { key: "eyes", title: "Eyes", options: ["Classic dots", "Wide awake", "Happy crescents", "Dreamy", "Bright", "Wink"] },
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

const hairPaths = ["", "M24 40Q24 16 50 16Q76 16 76 40Q64 29 50 30Q35 27 24 40Z", "M21 40Q12 27 24 24Q20 10 35 15Q42 3 51 15Q65 7 69 20Q86 17 80 35L75 42Q62 27 50 32Q32 25 21 40Z", "M18 42Q8 31 17 23Q12 13 26 13Q27 1 40 9Q51 -1 61 9Q77 3 78 17Q92 20 83 33L78 43Q62 31 50 33Q31 29 18 42Z", "M22 41Q22 14 50 15Q78 16 78 39Q59 17 38 39L26 46Z", "M25 29Q12 39 17 75L28 80L31 42Q42 32 52 30Q68 38 70 78L83 72Q88 22 60 17Q39 9 25 29Z", "M24 32Q29 11 51 15Q75 12 78 36L85 76L77 78L69 39L64 77L57 76L57 29L47 30L43 77L35 76L36 35L26 77L18 74Z", "M25 37Q24 17 50 19Q77 16 76 37Q63 28 50 29Q36 26 25 37Z"];
const browPaths = ["M34 45Q39 41 44 44M56 44Q61 41 66 45", "M34 43L44 43M56 43L66 43", "M34 45Q39 39 44 45M56 45Q61 39 66 45", "M33 43L44 42M56 42L67 43", "M34 44L44 40M56 43Q61 40 66 44", "M35 44Q39 42 43 44M57 44Q61 42 65 44"];

export function SpottyFace({ look }: { look: SpottyLook }) {
  return <svg viewBox="0 0 100 100" className={`spotty-face skin-${look.skin}`} aria-hidden="true" data-testid="spotty-face" data-look={`${look.skin}-${look.hair}-${look.brows}-${look.eyes}`}>
    <circle cx="50" cy="52" r="43" className="avatar-backdrop" />
    <path d="M17 51V43a33 33 0 0 1 66 0v8" className="avatar-headphone-band" fill="none" strokeWidth="7" />
    <circle cx="50" cy="52" r="30" className="avatar-skin" />
    <path d={hairPaths[look.hair] ?? ""} className="avatar-hair" />
    {look.hair === 7 && <circle cx="50" cy="13" r="11" className="avatar-hair" />}
    <path d={browPaths[look.brows] ?? browPaths[0]} className="avatar-features" fill="none" strokeWidth={look.brows === 3 ? 4 : 2.5} strokeLinecap="round" />
    <g className="avatar-features">
      {look.eyes === 2 ? <path d="M34 54Q39 47 44 54M56 54Q61 47 66 54" fill="none" strokeWidth="3" strokeLinecap="round" />
        : look.eyes === 3 ? <path d="M35 52L43 52M57 52L65 52" fill="none" strokeWidth="3" strokeLinecap="round" />
        : <><ellipse cx="39" cy="52" rx={look.eyes === 1 || look.eyes === 4 ? 4 : 3} ry={look.eyes === 1 || look.eyes === 4 ? 5 : 3.5} />
          {look.eyes === 5 ? <path d="M57 52Q61 48 65 52" fill="none" strokeWidth="3" strokeLinecap="round" /> : <ellipse cx="61" cy="52" rx={look.eyes === 1 || look.eyes === 4 ? 4 : 3} ry={look.eyes === 1 || look.eyes === 4 ? 5 : 3.5} />}
          {look.eyes === 4 && <g className="avatar-glint"><circle cx="38" cy="50" r="1.4" /><circle cx="60" cy="50" r="1.4" /></g>}</>}
      <path d="M41 65Q50 73 59 65" fill="none" strokeWidth="3" strokeLinecap="round" />
    </g>
    <g className="avatar-headphones"><rect x="11" y="43" width="13" height="25" rx="6" /><rect x="76" y="43" width="13" height="25" rx="6" /></g>
  </svg>;
}

export function SpottyAvatar({ look, onOpen, small = false }: { look: SpottyLook; onOpen: (button: HTMLButtonElement) => void; small?: boolean }) {
  return <button type="button" className={`spotty-avatar-button ${small ? "avatar-small" : ""}`} aria-label="Customize Spotty" onClick={(event) => onOpen(event.currentTarget)}><SpottyFace look={look} /></button>;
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
            {category.options.map((name, index) => <button key={name} type="button" className={`avatar-option ${category.key === "skin" ? `skin-${index}` : ""}`} aria-label={name} aria-pressed={look[category.key] === index} onClick={() => update({ ...look, [category.key]: index })}>
              {category.key === "skin" ? <span className="skin-swatch" /> : <SpottyFace look={{ ...look, [category.key]: index }} />}
              {look[category.key] === index && <span className="option-check"><Check size={11} strokeWidth={3} /></span>}
            </button>)}
          </div>
          <p className="selected-option" role="status">{category.options[look[category.key]]}</p>
        </TabsContent>)}
      </Tabs>
      <p className="customizer-saving" role="status">{storageNote || "Saved automatically on this device."}</p>
      <div className="customizer-actions"><button type="button" className="customizer-reset" onClick={() => update({ ...DEFAULT_SPOTTY })}><RotateCcw size={15} /> Reset</button><button type="button" className="customizer-done" onClick={() => onOpenChange(false)}>Done <Check size={16} /></button></div>
    </SheetContent>
  </Sheet>;
}
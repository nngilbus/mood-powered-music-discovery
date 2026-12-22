import { Play, CassetteTape, Cloud, Compass, Heart, Leaf, Moon, Music2, Sparkles, Sun, Zap, type LucideIcon } from "lucide-react";

type MoodDefinition = {
  id: string;
  titleLines: [string, string];
  subtitleLines: [string, string];
  phrase: string;
  icon: LucideIcon;
  pattern: string;
  patternBlocks: number;
};

export type MoodPair = { calm: MoodDefinition; upbeat: MoodDefinition };
type MoodPool = readonly [MoodDefinition, MoodDefinition, MoodDefinition, MoodDefinition, MoodDefinition];

export const CALM_MOODS: MoodPool = [
  { id: "mellow", titleLines: ["Something", "mellow"], subtitleLines: ["to help me unwind", "and focus"], phrase: "Something mellow to help me unwind and focus", icon: Leaf, pattern: "mellow-art", patternBlocks: 3 },
  { id: "dreamy", titleLines: ["Something", "dreamy"], subtitleLines: ["for staring out", "the window"], phrase: "Something dreamy for staring out the window", icon: Cloud, pattern: "dreamy-art", patternBlocks: 4 },
  { id: "cozy", titleLines: ["Something", "cozy"], subtitleLines: ["for a rainy", "night in"], phrase: "Something cozy for a rainy night in", icon: Moon, pattern: "cozy-art", patternBlocks: 12 },
  { id: "nostalgic", titleLines: ["Something", "nostalgic"], subtitleLines: ["that feels like", "an old memory"], phrase: "Something nostalgic that feels like an old memory", icon: CassetteTape, pattern: "nostalgic-art", patternBlocks: 24 },
  { id: "heartfelt", titleLines: ["Something", "heartfelt"], subtitleLines: ["for when I'm in", "my feelings"], phrase: "Something heartfelt for when I'm in my feelings", icon: Heart, pattern: "heartfelt-art", patternBlocks: 3 },
];

export const UPBEAT_MOODS: MoodPool = [
  { id: "energizing", titleLines: ["Something", "energizing"], subtitleLines: ["to be hyped", "for a workout"], phrase: "Something energizing to be hyped for a workout", icon: Zap, pattern: "energy-art", patternBlocks: 7 },
  { id: "sunny", titleLines: ["Something", "sunny"], subtitleLines: ["for a drive with", "the windows down"], phrase: "Something sunny for a drive with the windows down", icon: Sun, pattern: "sunny-art", patternBlocks: 6 },
  { id: "confident", titleLines: ["Something", "confident"], subtitleLines: ["to walk in like", "main character"], phrase: "Something confident to walk in like main character", icon: Sparkles, pattern: "confident-art", patternBlocks: 4 },
  { id: "danceable", titleLines: ["Something", "danceable"], subtitleLines: ["to get me moving", "in my room"], phrase: "Something danceable to get me moving in my room", icon: Music2, pattern: "danceable-art", patternBlocks: 7 },
  { id: "adventurous", titleLines: ["Something", "adventurous"], subtitleLines: ["for exploring", "somewhere new"], phrase: "Something adventurous for exploring somewhere new", icon: Compass, pattern: "adventurous-art", patternBlocks: 9 },
];

export const INITIAL_MOOD_PAIR: MoodPair = { calm: CALM_MOODS[0], upbeat: UPBEAT_MOODS[0] };

function randomIndex(length: number, random: () => number) {
  return Math.min(length - 1, Math.floor(random() * length));
}

export function nextMoodPair(previous: MoodPair | null, random: () => number = Math.random): MoodPair {
  let calmIndex = randomIndex(CALM_MOODS.length, random);
  const upbeatIndex = randomIndex(UPBEAT_MOODS.length, random);
  const calm = CALM_MOODS[calmIndex] ?? CALM_MOODS[0];
  const upbeat = UPBEAT_MOODS[upbeatIndex] ?? UPBEAT_MOODS[0];
  if (previous && calm.id === previous.calm.id && upbeat.id === previous.upbeat.id) calmIndex = (calmIndex + 1) % CALM_MOODS.length;
  return { calm: CALM_MOODS[calmIndex] ?? CALM_MOODS[0], upbeat };
}

const LAST_PAIR_KEY = "discovery-last-mood-pair-v1";

const MOOD_ARTISTS: Record<string, string> = {
  mellow: "Joji, Clairo, Men I Trust",
  dreamy: "Still Corners, The Marías, Washed Out",
  cozy: "Faye Webster, Ichiko Aoba, Bruno Major",
  nostalgic: "Alvvays, Yumi Zouma, TOPS",
  heartfelt: "Laufey, dodie, Eloise",
  energizing: "Little Simz, Denzel Curry, Genesis Owusu",
  sunny: "Dayglow, Ginger Root, Summer Salt",
  confident: "Tkay Maidza, Sudan Archives, Bree Runway",
  danceable: "Channel Tres, SG Lewis, Franc Moody",
  adventurous: "Khruangbin, BALTHVS, Parcels",
};

// Called only from effects and click handlers, never during server rendering.
export function lastMoodPair(fallback: MoodPair | null): MoodPair | null {
  try {
    const [calmId, upbeatId] = window.sessionStorage.getItem(LAST_PAIR_KEY)?.split("-") ?? [];
    const calm = CALM_MOODS.find((mood) => mood.id === calmId);
    const upbeat = UPBEAT_MOODS.find((mood) => mood.id === upbeatId);
    return calm && upbeat ? { calm, upbeat } : fallback;
  } catch {
    return fallback;
  }
}

export function rememberMoodPair(pair: MoodPair) {
  try { window.sessionStorage.setItem(LAST_PAIR_KEY, `${pair.calm.id}-${pair.upbeat.id}`); } catch { /* Storage can be unavailable in private browsing. */ }
}

function MoodCard({ mood, side, pairKey, onSend }: { mood: MoodDefinition; side: "calm" | "upbeat"; pairKey: string; onSend: (message: string) => void }) {
  const Icon = mood.icon;
  return (
    <button key={`${pairKey}-${side}`} type="button" className={`mood-card ${mood.id}`} data-testid={`${side}-mood-card`} data-mood-id={mood.id} aria-label={mood.phrase} onClick={() => onSend(mood.phrase)}>
      <div className="card-top"><span className="mood-label">MOOD</span></div>
      <span className="mood-icon" aria-hidden="true"><Icon size={120} strokeWidth={1.8} /></span>
      <div className="card-copy"><h2>{mood.titleLines[0]}<br />{mood.titleLines[1]}</h2><p>{mood.subtitleLines[0]}<br />{mood.subtitleLines[1]}</p><span className="mood-artist-hint">Try: {MOOD_ARTISTS[mood.id]}</span></div>
      <div className={`mood-art ${mood.pattern}`} aria-hidden="true">{Array.from({ length: mood.patternBlocks }, (_, index) => <i key={index} />)}</div>
      <span className="mood-play" aria-hidden="true"><Play size={22} fill="currentColor" strokeWidth={0} /></span>
    </button>
  );
}

export function MoodCards({ pair, onSend }: { pair: MoodPair; onSend: (message: string) => void }) {
  const pairKey = `${pair.calm.id}-${pair.upbeat.id}`;
  return (
    <div className="mood-cards" data-testid="mood-card-pair" data-pair={pairKey}>
      <MoodCard key={`${pairKey}-calm`} mood={pair.calm} side="calm" pairKey={pairKey} onSend={onSend} />
      <MoodCard key={`${pairKey}-upbeat`} mood={pair.upbeat} side="upbeat" pairKey={pairKey} onSend={onSend} />
    </div>
  );
}

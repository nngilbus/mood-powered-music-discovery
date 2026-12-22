import { Play } from "lucide-react";
import mellowArt from "@/assets/moods/mellow-mood.jpg.asset.json";
import dreamyArt from "@/assets/moods/dreamy-mood.jpg.asset.json";
import cozyArt from "@/assets/moods/cozy-mood.jpg.asset.json";
import nostalgicArt from "@/assets/moods/nostalgic-mood.jpg.asset.json";
import heartfeltArt from "@/assets/moods/heartfelt-mood.jpg.asset.json";
import energizingArt from "@/assets/moods/energizing-mood.jpg.asset.json";
import sunnyArt from "@/assets/moods/sunny-mood.jpg.asset.json";
import confidentArt from "@/assets/moods/confident-mood.jpg.asset.json";
import danceableArt from "@/assets/moods/danceable-mood.jpg.asset.json";
import adventurousArt from "@/assets/moods/adventurous-mood.jpg.asset.json";

type MoodDefinition = {
  id: string;
  titleLines: [string, string];
  subtitleLines: [string, string];
  phrase: string;
};

export type MoodPair = { calm: MoodDefinition; upbeat: MoodDefinition };
type MoodPool = readonly [MoodDefinition, MoodDefinition, MoodDefinition, MoodDefinition, MoodDefinition];

export const CALM_MOODS: MoodPool = [
  { id: "mellow", titleLines: ["Something", "mellow"], subtitleLines: ["to help me unwind", "and focus"], phrase: "Something mellow to help me unwind and focus" },
  { id: "dreamy", titleLines: ["Something", "dreamy"], subtitleLines: ["for staring out", "the window"], phrase: "Something dreamy for staring out the window" },
  { id: "cozy", titleLines: ["Something", "cozy"], subtitleLines: ["for a rainy", "night in"], phrase: "Something cozy for a rainy night in" },
  { id: "nostalgic", titleLines: ["Something", "nostalgic"], subtitleLines: ["that feels like", "an old memory"], phrase: "Something nostalgic that feels like an old memory" },
  { id: "heartfelt", titleLines: ["Something", "heartfelt"], subtitleLines: ["for when I'm in", "my feelings"], phrase: "Something heartfelt for when I'm in my feelings" },
];

export const UPBEAT_MOODS: MoodPool = [
  { id: "energizing", titleLines: ["Something", "energizing"], subtitleLines: ["to be hyped", "for a workout"], phrase: "Something energizing to be hyped for a workout" },
  { id: "sunny", titleLines: ["Something", "sunny"], subtitleLines: ["for a drive with", "the windows down"], phrase: "Something sunny for a drive with the windows down" },
  { id: "confident", titleLines: ["Something", "confident"], subtitleLines: ["to walk in like", "main character"], phrase: "Something confident to walk in like main character" },
  { id: "danceable", titleLines: ["Something", "danceable"], subtitleLines: ["to get me moving", "in my room"], phrase: "Something danceable to get me moving in my room" },
  { id: "adventurous", titleLines: ["Something", "adventurous"], subtitleLines: ["for exploring", "somewhere new"], phrase: "Something adventurous for exploring somewhere new" },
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

export const MOOD_IDS = [...CALM_MOODS, ...UPBEAT_MOODS].map((mood) => mood.id);
const MOOD_ART: Record<string, string> = { mellow: mellowArt.url, dreamy: dreamyArt.url, cozy: cozyArt.url, nostalgic: nostalgicArt.url, heartfelt: heartfeltArt.url, energizing: energizingArt.url, sunny: sunnyArt.url, confident: confidentArt.url, danceable: danceableArt.url, adventurous: adventurousArt.url };

/** The mood whose colours tint fallback song art: the tapped card's mood, or a steady pick for a typed request. */
export function moodIdFor(request: string): string {
  const card = [...CALM_MOODS, ...UPBEAT_MOODS].find((mood) => mood.phrase === request);
  if (card) return card.id;
  let hash = 0;
  for (const character of request) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return MOOD_IDS[hash % MOOD_IDS.length] ?? "mellow";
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
  return (
    <button key={`${pairKey}-${side}`} type="button" className={`mood-card ${mood.id}`} data-testid={`${side}-mood-card`} data-mood-id={mood.id} aria-label={mood.phrase} onClick={() => onSend(mood.phrase)}>
      <div className="card-top"><span className="mood-label">MOOD</span></div>
      <img className="mood-image" src={MOOD_ART[mood.id]} alt="" width={960} height={720} fetchPriority="high" />
      <div className="card-copy"><h2>{mood.titleLines[0]}<br />{mood.titleLines[1]}</h2><p>{mood.subtitleLines[0]}<br />{mood.subtitleLines[1]}</p><span className="mood-artist-hint">Try: {MOOD_ARTISTS[mood.id]}</span></div>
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

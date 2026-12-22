/** Spotty's virtual-pet emotions. Idle and thinking are ongoing states; the rest are short reactions. */
export type SpottyEmotion = "idle" | "thinking" | "proud" | "joy" | "party" | "sad" | "confused";

/** How long each reaction plays before Spotty returns to idle (or thinking). */
export const EMOTION_MS: Record<SpottyEmotion, number> = { idle: 0, thinking: 0, proud: 1100, joy: 1300, party: 1500, sad: 1500, confused: 1300 };

/** Loving this many songs in one set earns the spin and music-note confetti. */
export const LOVE_STREAK = 3;

/** Love this → overjoyed (a party once the set has three loved songs); Not my vibe → sad, then determined. */
export function emotionForReaction(kind: "love" | "reject", lovedInSet: number): SpottyEmotion {
  if (kind === "reject") return "sad";
  return lovedInSet >= LOVE_STREAK ? "party" : "joy";
}

/** Songs arriving → proud; an off-topic message or nothing found → confused; a crisis reply stays calm. */
export function emotionForResult(result: { ok: boolean; crisis?: boolean; offTopic?: boolean; songs?: readonly unknown[] }): SpottyEmotion | null {
  if (result.crisis) return null;
  if (!result.ok || result.offTopic || !result.songs?.length) return "confused";
  return "proud";
}

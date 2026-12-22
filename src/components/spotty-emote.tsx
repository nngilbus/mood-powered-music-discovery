import { useEffect, useRef, type CSSProperties } from "react";
import { SpottyAvatar, type SpottyLook } from "@/components/spotty-customizer";
import { spottySkinColor } from "@/lib/spotty-sprite";
import type { SpottyEmotion } from "@/lib/spotty-emotions";

// Tiny pixel drawings: "#" takes the current colour, "o" the dark outline.
const ART = {
  heart: [".#.#.", "#####", "#####", ".###.", "..#.."],
  sparkle: ["....#....", "....#....", "...###...", "..#####..", "#########", "..#####..", "...###...", "....#....", "....#...."],
  question: [".#####.", "##...##", "##...##", "....###", "...###.", "..##...", "..##...", ".......", "..##...", "..##..."],
  drop: ["..#..", "..#..", ".###.", "#####", "#####", ".###."],
  note: [".###", ".#.#", ".#..", "##..", "##.."],
  fist: [".oooo.", "o####o", "o####o", "o####o", ".o##o.", ".o##o."],
} as const;

function Pixels({ art, className, style }: { art: keyof typeof ART; className: string; style?: CSSProperties }) {
  const rows = ART[art];
  const width = rows[0].length;
  return <span className={`emote-fx ${className}`} style={style} aria-hidden="true" data-testid={`emote-${art}`}>
    <svg viewBox={`0 0 ${width} ${rows.length}`} width={width * 2} height={rows.length * 2} shapeRendering="crispEdges">
      {rows.flatMap((row, y) => [...row].map((cell, x) => cell === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={cell === "o" ? "var(--emote-outline)" : "currentColor"} />))}
    </svg>
  </span>;
}

// Where each confetti note flies: x, y (px) and turn (deg).
const CONFETTI = [[-22, -14, -40], [-10, -24, 25], [6, -26, -20], [22, -16, 40], [28, 2, 15]] as const;

function Effects({ emotion }: { emotion: SpottyEmotion }) {
  switch (emotion) {
    case "thinking": return <span className="emote-fx fx-dots" aria-hidden="true" data-testid="emote-dots"><i /><i /><i /></span>;
    case "proud": return <Pixels art="sparkle" className="fx-sparkle" />;
    case "joy": return <Pixels art="heart" className="fx-heart" />;
    case "party": return <><Pixels art="heart" className="fx-heart" />{CONFETTI.map(([dx, dy, turn], index) => <Pixels key={index} art="note" className="fx-note" style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, "--turn": `${turn}deg`, "--delay": `${index * 60}ms` } as CSSProperties} />)}</>;
    case "sad": return <><Pixels art="drop" className="fx-drop" /><Pixels art="fist" className="fx-fist" /></>;
    case "confused": return <Pixels art="question" className="fx-question" />;
    default: return null;
  }
}

/** A small Spotty that shows one emotion at a time; `playId` changes whenever a new reaction starts. */
export function SpottyEmote({ look, onOpen, emotion, playId, testId }: { look: SpottyLook; onOpen: (button: HTMLButtonElement) => void; emotion: SpottyEmotion; playId: number; testId?: string }) {
  const root = useRef<HTMLDivElement>(null);
  // Replay from the start when the same reaction is triggered again, without remounting the button.
  useEffect(() => {
    const element = root.current;
    if (!element || typeof element.getAnimations !== "function") return;
    for (const animation of element.getAnimations({ subtree: true })) { animation.cancel(); animation.play(); }
  }, [playId]);
  return <div ref={root} className="spotty-emote" data-emotion={emotion} data-testid={testId} style={{ "--spotty-skin": spottySkinColor(look.skin) } as CSSProperties}>
    <div className="spotty-emote-body"><SpottyAvatar look={look} onOpen={onOpen} small emotion={emotion} /></div>
    <Effects key={playId} emotion={emotion} />
  </div>;
}

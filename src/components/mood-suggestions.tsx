import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

const SUGGESTIONS = [
  "Some indie R&B for a nighttime unwind",
  "Some lofi ghibli music to help me focus on my work",
  "Late-night k-ballad for quiet reflection",
  "Songs like Misery Business but modern",
  "Upbeat songs for a sunny drive",
];

export function MoodSuggestions({ onSend }: { onSend: (message: string) => void }) {
  const [offset, setOffset] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const onChange = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener("change", onChange);
    return () => preference.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setOffset((current) => (current + 3) % SUGGESTIONS.length), 5000);
    return () => clearInterval(timer);
  }, [playing]);

  return (
    <section className="mood-suggestions" aria-label="Mood suggestions">
      <div className="suggestions-head">
        <span>A little inspiration</span>
        <button type="button" className="suggestions-control" onClick={() => setPlaying((current) => !current)}>
          {playing ? <Pause size={11} aria-hidden="true" /> : <Play size={11} aria-hidden="true" />}
          {playing ? "Pause suggestions" : "Play suggestions"}
        </button>
      </div>
      <div className="suggestion-row" onFocusCapture={() => setPlaying(false)}>
        {[0, 1, 2].map((slot) => {
          const suggestion = SUGGESTIONS[(offset + slot) % SUGGESTIONS.length];
          return <button key={slot} type="button" className="suggestion-chip" onClick={() => { if (suggestion) onSend(suggestion); }}>{suggestion}</button>;
        })}
      </div>
    </section>
  );
}
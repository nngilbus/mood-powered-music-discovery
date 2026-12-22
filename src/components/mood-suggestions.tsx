import { useEffect, useState } from "react";

const SUGGESTIONS = [
  "Some indie R&B for a nighttime unwind",
  "Some lofi ghibli music to help me focus on my work",
  "Late-night k-ballad for quiet reflection",
  "Songs like Misery Business but modern",
  "Upbeat songs for a sunny drive",
];

export function MoodSuggestions({ onSend }: { onSend: (message: string) => void }) {
  const [offset, setOffset] = useState(0);
  // Rotation stays off for visitors who prefer reduced motion, and holds while a chip is hovered or focused.
  const [allowed, setAllowed] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setAllowed(!preference.matches);
    const onChange = () => setAllowed(!preference.matches);
    preference.addEventListener("change", onChange);
    return () => preference.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!allowed || held) return;
    const timer = setInterval(() => setOffset((current) => (current + 3) % SUGGESTIONS.length), 5000);
    return () => clearInterval(timer);
  }, [allowed, held]);

  return (
    <section className="mood-suggestions" aria-label="Mood suggestions">
      <div className="suggestion-row" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocusCapture={() => setHeld(true)} onBlurCapture={() => setHeld(false)}>
        {[0, 1, 2].map((slot) => {
          const suggestion = SUGGESTIONS[(offset + slot) % SUGGESTIONS.length];
          return <button key={slot} type="button" className="suggestion-chip" onClick={() => { if (suggestion) onSend(suggestion); }}>{suggestion}</button>;
        })}
      </div>
    </section>
  );
}

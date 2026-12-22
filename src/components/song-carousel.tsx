import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Count cards that are at least halfway visible, rather than tiny edge slivers. */
export function visibleSongRange(cards: { left: number; width: number }[], scrollLeft: number, viewportWidth: number) {
  const visible = cards.flatMap((card, index) => {
    const overlap = Math.min(card.left + card.width, scrollLeft + viewportWidth) - Math.max(card.left, scrollLeft);
    return card.width > 0 && overlap >= card.width / 2 ? [index + 1] : [];
  });
  const nearest = cards.findIndex((card) => card.left + card.width > scrollLeft);
  return { first: visible[0] ?? Math.max(1, nearest + 1), last: visible.at(-1) ?? Math.max(1, nearest + 1) };
}

export function SongCarousel({ children, count, label }: { children: ReactNode; count: number; label: string }) {
  const rowRef = useRef<HTMLUListElement>(null);
  const rowId = useId();
  const [position, setPosition] = useState({ first: 1, last: Math.min(4, count), canPrevious: false, canNext: count > 4 });
  function measure() {
    const row = rowRef.current;
    if (!row || !row.clientWidth) return;
    const bounds = row.getBoundingClientRect();
    const cards = Array.from(row.children, (child) => {
      const card = child.getBoundingClientRect();
      return { left: card.left - bounds.left + row.scrollLeft, width: card.width };
    });
    const range = visibleSongRange(cards, row.scrollLeft, row.clientWidth);
    const next = { ...range, canPrevious: row.scrollLeft > 1, canNext: row.scrollWidth - row.clientWidth - row.scrollLeft > 1 };
    setPosition((old) => old.first === next.first && old.last === next.last && old.canPrevious === next.canPrevious && old.canNext === next.canNext ? old : next);
  }
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(row);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [count]);

  function step(direction: -1 | 1) {
    const row = rowRef.current;
    if (!row) return;
    const firstCard = row.children[0];
    const secondCard = row.children[1];
    if (!firstCard || !secondCard) return;
    const stride = secondCard.getBoundingClientRect().left - firstCard.getBoundingClientRect().left;
    const maximum = row.scrollWidth - row.clientWidth;
    const next = (Math.round(row.scrollLeft / stride) + direction) * stride;
    const target = Math.max(0, Math.min(maximum, direction === 1 && maximum - next < stride / 2 ? maximum : next));
    row.scrollTo({ left: target, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  if (!count) return null;
  return (
    <div className="song-carousel" data-testid="song-carousel">
      <div className="song-carousel-controls">
        <span className="song-range" data-testid="song-range" aria-label="Visible songs">{position.first}-{position.last} of {count}</span>
        <div className="song-carousel-arrows">
          <button type="button" aria-label="Previous songs" aria-controls={rowId} disabled={!position.canPrevious} onClick={() => step(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>
          <button type="button" aria-label="Next songs" aria-controls={rowId} disabled={!position.canNext} onClick={() => step(1)}><ChevronRight size={16} aria-hidden="true" /></button>
        </div>
      </div>
      <div className="song-carousel-window">
        <ul ref={rowRef} id={rowId} className="song-row" aria-label={label} tabIndex={0} onScroll={measure} onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); step(event.key === "ArrowRight" ? 1 : -1); }
        }}>{children}</ul>
        {position.canNext && <div className="song-row-fade" aria-hidden="true" data-testid="song-row-fade" />}
      </div>
    </div>
  );
}
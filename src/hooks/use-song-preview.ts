import { useEffect, useRef, useState } from "react";

export function useSongPreview() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const activeKey = useRef<string | null>(null);
  const [state, setState] = useState({ key: "", playing: false, progress: 0, error: "" });
  function stop() {
    const current = audio.current;
    audio.current = null;
    activeKey.current = null;
    if (current) { current.pause(); current.removeAttribute("src"); current.load(); }
    setState({ key: "", playing: false, progress: 0, error: "" });
  }
  useEffect(() => () => {
    const current = audio.current;
    audio.current = null;
    if (current) { current.pause(); current.removeAttribute("src"); current.load(); }
  }, []);

  async function toggle(key: string, url: string) {
    if (activeKey.current !== key || !audio.current) {
      stop();
      const current = new Audio(url);
      audio.current = current;
      activeKey.current = key;
      setState({ key, playing: false, progress: 0, error: "" });
      const patch = (changes: Partial<typeof state>) => {
        if (audio.current === current) setState((previous) => ({ ...previous, ...changes }));
      };
      current.onplay = () => patch({ playing: true, error: "" });
      current.onpause = () => patch({ playing: false });
      current.onended = () => patch({ playing: false, progress: 0 });
      current.onerror = () => patch({ playing: false, error: "Preview unavailable. Try Spotify instead." });
      current.ontimeupdate = () => {
        const duration = Number.isFinite(current.duration) && current.duration > 0 ? Math.min(current.duration, 30) : 30;
        patch({ progress: Math.min(100, current.currentTime / duration * 100) });
        if (current.currentTime >= 30) { current.pause(); current.currentTime = 0; patch({ progress: 0 }); }
      };
    }
    const current = audio.current;
    if (!current) return;
    if (!current.paused) { current.pause(); return; }
    if (current.ended) current.currentTime = 0;
    try { await current.play(); } catch {
      if (audio.current === current) setState((previous) => ({ ...previous, playing: false, error: "Preview unavailable. Try Spotify instead." }));
    }
  }
  return { ...state, toggle, stop };
}

export type SongPreviewPlayer = ReturnType<typeof useSongPreview>;
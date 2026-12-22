import { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, Heart } from "lucide-react";
import { lovedSongsText, songKey, spotifySearchUrl } from "@/lib/spotty";

type LovedSong = { title: string; artist: string };

export function LovedSongs({ songs }: { songs: LovedSong[] }) {
  const [note, setNote] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  function say(text: string, ms: number) {
    if (timer.current) clearTimeout(timer.current);
    setNote(text);
    timer.current = setTimeout(() => setNote(""), ms);
  }
  async function copyList() {
    try {
      await navigator.clipboard.writeText(lovedSongsText(songs));
      say("Copied!", 2000);
    } catch {
      say("Couldn't copy the list in this browser.", 4000);
    }
  }
  function openAll() {
    let blocked = 0;
    for (const song of songs) {
      const opened = window.open(spotifySearchUrl(song.title, song.artist), "_blank");
      if (opened) opened.opener = null; else blocked++;
    }
    if (blocked) say(`Your browser blocked ${blocked} ${blocked === 1 ? "tab" : "tabs"}. Allow pop-ups for this page, or tap the songs one by one.`, 7000);
  }
  if (songs.length === 0) return null;
  return (
    <section className="loved-songs" aria-label="Loved songs">
      <div className="loved-head">
        <h2><Heart size={16} fill="currentColor" aria-hidden="true" /> Loved songs <span>{songs.length}</span></h2>
        <div className="loved-actions">
          <button type="button" onClick={() => { void copyList(); }}><Copy size={11} aria-hidden="true" /> Copy list</button>
          <button type="button" onClick={openAll}><ExternalLink size={11} aria-hidden="true" /> Open all in Spotify</button>
        </div>
      </div>
      <p className="loved-note" role="status">{note}</p>
      <ul>{songs.map((song) => <li key={songKey(song)}><a href={spotifySearchUrl(song.title, song.artist)} target="_blank" rel="noopener noreferrer" aria-label={`Open loved song in Spotify: ${song.title} by ${song.artist}`}><strong>{song.title}</strong><span>{song.artist}</span></a></li>)}</ul>
    </section>
  );
}

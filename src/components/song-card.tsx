import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Heart, Music2, Pause, Play, X } from "lucide-react";
import { lookupItunesSong } from "@/lib/itunes";
import { songKey, spotifySearchUrl, type Song, type SongPreference } from "@/lib/spotty";
import type { SongPreviewPlayer } from "@/hooks/use-song-preview";

export function SongCard({ song, index, reaction, onReact, player }: {
  song: Song; index: number; reaction: SongPreference["reaction"] | undefined;
  onReact: (song: Song, reaction: SongPreference["reaction"]) => void; player: SongPreviewPlayer;
}) {
  const lookup = useQuery({ queryKey: ["itunes-song", songKey(song)],
    queryFn: ({ signal }) => lookupItunesSong(song.title, song.artist, signal),
    staleTime: 60 * 60 * 1000, retry: false, refetchOnWindowFocus: false });
  const [imageFailed, setImageFailed] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const acknowledgementTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (acknowledgementTimer.current) clearTimeout(acknowledgementTimer.current); }, []);
  function react(kind: SongPreference["reaction"]) {
    if (acknowledgementTimer.current) clearTimeout(acknowledgementTimer.current);
    setAcknowledged(kind === "reject");
    if (kind === "reject") acknowledgementTimer.current = setTimeout(() => setAcknowledged(false), 2000);
    onReact(song, kind);
  }
  const active = player.key === songKey(song);
  const playing = active && player.playing;
  const match = lookup.data;
  return (
    <li className={`song-card ${reaction === "reject" ? "song-rejected" : ""}`} data-testid="song-card">
      <div className={`song-art song-art-${index % 4}`}>
        {match?.artwork && !imageFailed
          ? <img className="song-artwork" src={match.artwork} alt={`Artwork for ${song.title} by ${song.artist}`} width={600} height={600} loading="lazy" onError={() => setImageFailed(true)} />
          : <Music2 size={30} strokeWidth={1.4} aria-hidden="true" />}
        {match?.preview && <>
          <button type="button" className="song-play" aria-label={`${playing ? "Pause" : "Play"} preview: ${song.title} by ${song.artist}`} aria-pressed={playing} onClick={() => { void player.toggle(songKey(song), match.preview!); }}>
            {playing ? <Pause size={15} fill="currentColor" aria-hidden="true" /> : <Play size={15} fill="currentColor" aria-hidden="true" />}
          </button>
          <div className="song-preview-progress" role="progressbar" aria-label={`Preview progress: ${song.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(active ? player.progress : 0)}><span style={{ width: `${active ? player.progress : 0}%` }} /></div>
        </>}
      </div>
      {lookup.isPending && <span className="song-verification">Finding artwork…</span>}
      {lookup.isSuccess && !match && <span className="song-verification">Couldn't verify this song</span>}
      {lookup.isError && <span className="song-verification">Couldn't check iTunes right now</span>}
      {match && !match.preview && <span className="song-verification">No preview available</span>}
      {active && player.error && <span className="song-verification" role="status">{player.error}</span>}
      <h3 className="song-title">{song.title}</h3>
      <p className="song-artist">{song.artist}</p>
      <a className="spotify-link" href={spotifySearchUrl(song.title, song.artist)} target="_blank" rel="noopener noreferrer" aria-label={`Open in Spotify: ${song.title} by ${song.artist}`}>
        Open in Spotify <ExternalLink size={11} aria-hidden="true" />
      </a>
      <p className="song-reason">{song.reason}</p>
      <div className="song-feedback">
        <button type="button" aria-pressed={reaction === "love"} onClick={() => react("love")}><Heart size={12} fill={reaction === "love" ? "currentColor" : "none"} aria-hidden="true" /> Love this</button>
        <button type="button" aria-pressed={reaction === "reject"} onClick={() => react("reject")}><X size={12} aria-hidden="true" /> Not my vibe</button>
      </div>
      <span className="song-acknowledgement" role="status">{acknowledged ? "Got it" : ""}</span>
    </li>
  );
}
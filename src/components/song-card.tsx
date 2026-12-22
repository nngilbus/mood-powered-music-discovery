import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Heart, Pause, Play, X } from "lucide-react";
import { lookupItunesSong } from "@/lib/itunes";
import { songKey, spotifySearchUrl, type Song, type SongPreference } from "@/lib/spotty";
import type { SongPreviewPlayer } from "@/hooks/use-song-preview";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/** Abstract cover in the mood's colours, different for every song; sits under the real cover and shows whenever that is missing. */
function FallbackArt({ seed }: { seed: string }) {
  let hash = 7;
  for (const character of seed) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  const pick = (shift: number, range: number) => (hash >>> shift) % range;
  return (
    <svg className="song-fallback-art" data-testid="song-fallback-art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="100" height="100" fill="var(--mood-start)" />
      <circle cx={10 + pick(0, 40)} cy={70 + pick(3, 30)} r={38 + pick(6, 20)} fill="var(--mood-end)" />
      <circle cx={60 + pick(9, 40)} cy={pick(12, 40)} r={22 + pick(15, 18)} fill="var(--mood-white)" opacity=".22" />
      <circle cx={55 + pick(18, 35)} cy={55 + pick(21, 35)} r={12 + pick(24, 14)} fill="var(--mood-ink)" opacity=".28" />
      <rect x={pick(5, 60)} y={pick(11, 60)} width={30 + pick(17, 30)} height="5" rx="2.5" fill="var(--mood-white)" opacity=".5" transform={`rotate(${-35 + pick(2, 70)} 50 50)`} />
    </svg>
  );
}

export function SongCard({ song, index, reaction, onReact, player, mood = "mellow" }: {
  song: Song; index: number; mood?: string; reaction: SongPreference["reaction"] | undefined;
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
      <div className={`song-art ${mood}`} data-index={index}>
        <FallbackArt seed={songKey(song)} />
        {match?.artwork && !imageFailed && <img className="song-artwork" src={match.artwork} alt={`Artwork for ${song.title} by ${song.artist}`} width={600} height={600} loading="lazy" onError={() => setImageFailed(true)} />}
        {match?.preview && <>
          <button type="button" className="song-play" aria-label={`${playing ? "Pause" : "Play"} preview: ${song.title} by ${song.artist}`} aria-pressed={playing} onClick={() => { void player.toggle(songKey(song), match.preview!); }}>
            {playing ? <Pause size={16} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" aria-hidden="true" />}
          </button>
          <div className="song-preview-progress" role="progressbar" aria-label={`Preview progress: ${song.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(active ? player.progress : 0)}><span style={{ width: `${active ? player.progress : 0}%` }} /></div>
        </>}
      </div>
      {lookup.isPending && <span className="song-verification">Finding artwork…</span>}
      {lookup.isSuccess && !match && <span className="song-verification">Couldn't verify this song</span>}
      {match && !match.preview && <span className="song-verification">No preview available</span>}
      {active && player.error && <span className="song-verification" role="status">{player.error}</span>}
      <h3 className="song-title">{song.title}</h3>
      <p className="song-artist">{song.artist}</p>
      <a className="spotify-link" href={spotifySearchUrl(song.title, song.artist)} target="_blank" rel="noopener noreferrer" aria-label={`Open in Spotify: ${song.title} by ${song.artist}`}>
        Open in Spotify <ExternalLink size={13} aria-hidden="true" />
      </a>
      <p className="song-reason">{song.reason}</p>
      <TooltipProvider delayDuration={300}>
        <div className="song-feedback">
          <Tooltip><TooltipTrigger asChild><button type="button" className="love-button" aria-label="Love this" aria-pressed={reaction === "love"} onClick={() => react("love")}><Heart size={20} fill={reaction === "love" ? "currentColor" : "none"} aria-hidden="true" /></button></TooltipTrigger><TooltipContent className="song-tip">Love this</TooltipContent></Tooltip>
          <Tooltip><TooltipTrigger asChild><button type="button" aria-label="Not my vibe" aria-pressed={reaction === "reject"} onClick={() => react("reject")}><X size={20} aria-hidden="true" /></button></TooltipTrigger><TooltipContent className="song-tip">Not my vibe</TooltipContent></Tooltip>
          <span className="song-acknowledgement" role="status">{acknowledged ? "Got it" : ""}</span>
        </div>
      </TooltipProvider>
    </li>
  );
}
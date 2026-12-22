import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, ArrowUpRight, AudioLines, Headphones, Heart, Leaf, RotateCcw, Sparkles, Zap } from "lucide-react";
import { getSpottyPicks } from "@/lib/spotty.functions";
import { songKey, spotifySearchUrl, type Song, type SongPreference, type SpottyInput } from "@/lib/spotty";
import { SongCard } from "@/components/song-card";
import { SongCarousel } from "@/components/song-carousel";
import { useSongPreview } from "@/hooks/use-song-preview";
import { MoodSuggestions } from "@/components/mood-suggestions";
import { SpottyAvatar, SpottyCustomizer, useSpottyLook } from "@/components/spotty-customizer";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  head: () => ({ meta: [
    { title: "Discovery Mode — Find your feeling" },
    { name: "description", content: "A little less searching, a little more feeling. Discover your next music mood with Spotty." },
    { property: "og:title", content: "Discovery Mode — Find your feeling" },
    { property: "og:description", content: "Tell Spotty what you're in the mood for. Start mellow or turn up the energy." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: DiscoveryMode,
});

type Turn = {
  id: number;
  text: string;
  status: "typing" | "done" | "error";
  reply?: string;
  songs?: Song[];
};

function DiscoveryMode() {
  const player = useSongPreview();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const chatting = turns.length > 0;
  const activeTab = chatting ? "Discover" : ["All", "Music", "Podcasts", "Discover"].includes(tab ?? "") ? tab : "Discover";
  const [ready, setReady] = useState(false);
  const { look, update, storageNote } = useSpottyLook();
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const customizerOpener = useRef<HTMLButtonElement | null>(null);
  function openCustomizer(button: HTMLButtonElement) { customizerOpener.current = button; setCustomizerOpen(true); }
  const [originalMood, setOriginalMood] = useState("");
  const [preferences, setPreferences] = useState<SongPreference[]>([]);
  const lovedSongs = preferences.filter((song) => song.reaction === "love");
  const [reaction, setReaction] = useState<{ kind: SongPreference["reaction"]; id: number } | null>(null);
  const reactionId = useRef(0);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const askSpotty = useServerFn(getSpottyPicks);
  const picks = useMutation({ mutationFn: (data: SpottyInput) => askSpotty({ data }) });
  const busy = picks.isPending;
  useEffect(() => { setReady(true); }, []);
  useEffect(() => { if (turns.length) endRef.current?.scrollIntoView({ block: "end" }); }, [turns]);

  function send(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    void navigate({ to: ".", search: { tab: "Discover" }, replace: true });
    const id = nextId.current++;
    const update = (patch: Partial<Turn>) => setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));
    setTurns((all) => [...all, { id, text, status: "typing" }]);
    setMessage("");
    if (!originalMood) setOriginalMood(text);
    picks.mutate({ mood: originalMood || text, feedback: originalMood ? text : "", preferences,
      previousSongs: turns.flatMap((turn) => turn.songs ?? []).map(({ title, artist }) => ({ title, artist })) }, {
      onSuccess: (result) => update(result.ok ? { status: "done", reply: result.reply, songs: result.songs } : { status: "error", reply: result.error }),
      onError: () => update({ status: "error", reply: "Spotty couldn't find songs just now. Please try again." }),
    });
  }

  function reactToSong(song: Song, kind: SongPreference["reaction"]) {
    setPreferences((all) => [...all.filter((item) => songKey(item) !== songKey(song)), { title: song.title, artist: song.artist, reaction: kind }]);
    setReaction({ kind, id: ++reactionId.current });
  }

  return (
    <main className={`discovery-screen ${chatting ? "is-chatting" : ""}`} data-testid={ready ? "discovery-ready" : "discovery-loading"}>
      <header className="top-bar">
        <div className="brand"><AudioLines size={25} strokeWidth={2.4} /><span>Discovery<span className="brand-light"> Mode</span></span></div>
        <div className="top-right"><span className="personal-label">A little more you.</span><span className="profile" aria-label="Anna's profile">A</span></div>
      </header>
      <div className="screen-content">
        <nav className="tabs" aria-label="Discovery categories">
          {["All", "Music", "Podcasts", "Discover"].map((item) => (
            <button key={item} type="button" aria-pressed={activeTab === item} className={`tab ${activeTab === item ? "tab-active" : ""}`} onClick={() => { void navigate({ to: ".", search: { tab: chatting ? "Discover" : item }, replace: true }); }}>
              {item === "Discover" && <Sparkles size={14} />} {item}
            </button>
          ))}
        </nav>
        {!chatting && <>
          <div className="spotty-intro"><SpottyAvatar look={look} onOpen={openCustomizer} /><div><span className="spotty-name">Your friend, Spotty</span><span className="spotty-caption">Good music starts with a feeling.</span></div></div>
          <section className="greeting-section" aria-labelledby="greeting">
            <div className="eyebrow"><span className="live-dot" /> YOUR DAILY DISCOVERY</div>
            <h1 id="greeting">Hey <span>Anna</span>,<br />what are you feeling<br className="desktop-break" /> right now?</h1>
            <p className="greeting-subtitle">Let’s find something that feels like you.</p>
            <div className="mood-cards">
              <button className="mood-card mellow" onClick={() => send("Something mellow to help me unwind and focus")}>
                <div className="card-top"><span className="mood-icon"><Leaf size={24} strokeWidth={1.6} /></span><ArrowUpRight size={18} className="card-arrow" /></div>
                <div className="card-copy"><h2>Something<br />mellow</h2><p>to help me unwind<br />and focus</p></div><div className="mellow-art" aria-hidden="true"><i /><i /><i /></div>
              </button>
              <button className="mood-card energizing" onClick={() => send("Something energizing to be hyped for a workout")}>
                <div className="card-top"><span className="mood-icon"><Zap size={24} strokeWidth={1.6} /></span><ArrowUpRight size={18} className="card-arrow" /></div>
                <div className="card-copy"><h2>Something<br />energizing</h2><p>to be hyped<br />for a workout</p></div><div className="energy-art" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
              </button>
            </div>
            <MoodSuggestions onSend={send} />
            <div className="choice-hint"><span />OR GO WITH YOUR OWN VIBE<span /></div>
          </section>
        </>}
        {chatting && (
          <section className="chat" aria-label="Conversation with Spotty">
            <div className="chat-head">
              <div className="pinned-spotty" data-testid="pinned-spotty">
                <div key={reaction?.id ?? 0} className={`spotty-reaction ${reaction ? `spotty-${reaction.kind}` : ""}`} data-testid="spotty-reaction"><SpottyAvatar look={look} onOpen={openCustomizer} small /></div>
                <div className="pinned-copy">
                  <h1 className="chat-title">Your friend, Spotty</h1>
                  {reaction && <p className="reaction-note" role="status">{reaction.kind === "love" ? "Noted! More like that coming up." : "Got it! Let’s find something more you."}</p>}
                </div>
              </div>
              <button type="button" className="restart-button" disabled={busy} onClick={() => { player.stop(); setTurns([]); setMessage(""); setOriginalMood(""); setPreferences([]); setReaction(null); }}><RotateCcw size={13} /> Start over</button>
            </div>
            <div className="chat-log" aria-live="polite">
              {turns.map((turn) => (
                <div key={turn.id} className="turn">
                  <div className="bubble-row user-row"><p className="bubble user-bubble" data-testid="user-bubble">{turn.text}</p></div>
                  <div className="bubble-row spotty-row">
                    <SpottyAvatar look={look} onOpen={openCustomizer} small />
                    {turn.status === "typing"
                      ? <div className="bubble spotty-bubble typing" role="status" aria-label="Spotty is typing"><span>Finding your sound...</span><i /><i /><i /></div>
                      : <p className={`bubble spotty-bubble ${turn.status === "error" ? "bubble-error" : ""}`} data-testid="spotty-reply">{turn.reply}</p>}
                  </div>
                  {turn.status === "typing" && <div className="song-skeletons" data-testid="song-skeletons" aria-label="Loading song recommendations" aria-busy="true">
                    <ul className="song-row" aria-hidden="true">{Array.from({ length: 7 }, (_, index) => <li className="song-card song-skeleton" key={index}>
                      <div className="skeleton-shape skeleton-art" /><div className="skeleton-shape skeleton-title" /><div className="skeleton-shape skeleton-artist" /><div className="skeleton-shape skeleton-reason" /><div className="skeleton-shape skeleton-actions" />
                    </li>)}</ul>
                  </div>}
                  {turn.songs && <SongCarousel count={turn.songs.length} label={`Songs for: ${turn.text}`}>{turn.songs.map((song, index) => <SongCard key={`${song.title}-${song.artist}-${index}`} song={song} index={index} reaction={preferences.find((item) => songKey(item) === songKey(song))?.reaction} onReact={reactToSong} player={player} />)}</SongCarousel>}
                  {turn.songs && <p className="results-note">Spotty picks songs from what you tell it, not your listening history.</p>}
                </div>
              ))}
              <div ref={endRef} />
            </div>
          </section>
        )}
        <div className="composer-area">
          {lovedSongs.length > 0 && <section className="loved-songs" aria-label="Loved songs">
            <h2><Heart size={13} fill="currentColor" aria-hidden="true" /> Loved songs <span>{lovedSongs.length}</span></h2>
            <ul>{lovedSongs.map((song) => <li key={songKey(song)}><a href={spotifySearchUrl(song.title, song.artist)} target="_blank" rel="noopener noreferrer" aria-label={`Open loved song in Spotify: ${song.title} by ${song.artist}`}><strong>{song.title}</strong><span>{song.artist}</span></a></li>)}</ul>
          </section>}
          <form className="composer" onSubmit={(event) => { event.preventDefault(); send(message); }}>
            <AudioLines size={21} className="composer-icon" aria-hidden="true" />
            <input aria-label="Tell me what you think" placeholder="Tell me what you think" value={message} maxLength={300} onChange={(event) => setMessage(event.target.value)} />
            <button className="send-button" type="submit" aria-label={chatting ? "Send your feedback" : "Send your mood"} disabled={!message.trim() || busy}><ArrowUp size={20} strokeWidth={2.5} /></button>
          </form>
          <p className="composer-caption">No wrong answers. Just your kind of music.</p>
        </div>
      </div>
      <footer className="screen-footer"><span><Headphones size={14} /> MADE FOR YOUR MOMENT</span><span>Find your feeling. Find your sound.</span></footer>
      <SpottyCustomizer look={look} update={update} open={customizerOpen} onOpenChange={setCustomizerOpen} storageNote={storageNote} returnFocus={customizerOpener.current} />
    </main>
  );
}

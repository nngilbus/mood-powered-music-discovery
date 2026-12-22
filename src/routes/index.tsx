import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUp, AudioLines, HeartHandshake, Phone, RotateCcw } from "lucide-react";
import { getSpottyPicks } from "@/lib/spotty.functions";
import { CRISIS_SONG_LIMIT, SONG_COUNT, songKey, suggestsCrisis, type Song, type SongPreference, type SpottyInput } from "@/lib/spotty";
import { LovedSongs } from "@/components/loved-songs";
import { SongCard } from "@/components/song-card";
import { SongCarousel } from "@/components/song-carousel";
import { useSongPreview } from "@/hooks/use-song-preview";
import { MoodSuggestions } from "@/components/mood-suggestions";
import { INITIAL_MOOD_PAIR, MoodCards, lastMoodPair, nextMoodPair, rememberMoodPair, type MoodPair } from "@/components/mood-cards";
import { SpottyAvatar, SpottyCustomizer, useSpottyLook } from "@/components/spotty-customizer";
import { SpottyEmote } from "@/components/spotty-emote";
import { EMOTION_MS, emotionForReaction, emotionForResult, type SpottyEmotion } from "@/lib/spotty-emotions";

export const Route = createFileRoute("/")({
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
  crisis?: boolean;
};

function DiscoveryMode() {
  const player = useSongPreview();
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const chatting = turns.length > 0;
  const hasSongs = turns.some((turn) => (turn.songs?.length ?? 0) > 0);
  const placeholder = hasSongs ? "Tell me what you think" : "Or describe your own vibe…";
  const [emptyHint, setEmptyHint] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [ready, setReady] = useState(false);
  const [moodPair, setMoodPair] = useState<MoodPair>(INITIAL_MOOD_PAIR);
  const moodPairRef = useRef<MoodPair>(INITIAL_MOOD_PAIR);
  function shuffleMoodCards() {
    const next = nextMoodPair(moodPairRef.current);
    moodPairRef.current = next;
    setMoodPair(next);
    rememberMoodPair(next);
  }
  const { look, update, storageNote } = useSpottyLook();
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const customizerOpener = useRef<HTMLButtonElement | null>(null);
  function openCustomizer(button: HTMLButtonElement) { customizerOpener.current = button; setCustomizerOpen(true); }
  const [originalMood, setOriginalMood] = useState("");
  const [preferences, setPreferences] = useState<SongPreference[]>([]);
  const lovedSongs = preferences.filter((song) => song.reaction === "love");
  // Spotty plays one reaction at a time; a newer one replaces it, and when it ends Spotty goes back to idle (or thinking).
  const [emotion, setEmotion] = useState<{ kind: SpottyEmotion; id: number } | null>(null);
  const [note, setNote] = useState<{ text: string; bubble: boolean } | null>(null);
  const emotionId = useRef(0);
  const emotionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function calmSpotty() {
    if (emotionTimer.current) clearTimeout(emotionTimer.current);
    emotionId.current += 1;
    setEmotion(null);
  }
  function play(kind: SpottyEmotion | null) {
    if (!kind) return;
    calmSpotty();
    setEmotion({ kind, id: emotionId.current });
    emotionTimer.current = setTimeout(() => setEmotion(null), EMOTION_MS[kind]);
  }
  function say(text: string | null, bubble = false) {
    if (noteTimer.current) clearTimeout(noteTimer.current);
    setNote(text ? { text, bubble } : null);
    if (text && bubble) noteTimer.current = setTimeout(() => setNote(null), 3000);
  }
  useEffect(() => () => { if (emotionTimer.current) clearTimeout(emotionTimer.current); if (noteTimer.current) clearTimeout(noteTimer.current); }, []);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const askSpotty = useServerFn(getSpottyPicks);
  const picks = useMutation({ mutationFn: (data: SpottyInput) => askSpotty({ data }) });
  const busy = picks.isPending;
  const spottyEmotion: SpottyEmotion = emotion?.kind ?? (busy ? "thinking" : "idle");
  const spottyPlayId = emotion?.id ?? 0;
  useEffect(() => {
    setReady(true);
    const next = nextMoodPair(lastMoodPair(null));
    moodPairRef.current = next;
    setMoodPair(next);
    rememberMoodPair(next);
  }, []);
  const crisisTurnRef = useRef<HTMLDivElement>(null);
  // Keep the newest content in view; for a crisis turn, keep the support card on screen rather than scrolling past it.
  useEffect(() => {
    if (!turns.length) return;
    if (turns[turns.length - 1]?.crisis) crisisTurnRef.current?.scrollIntoView({ block: "start" });
    else endRef.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  function send(raw: string) {
    const text = raw.trim();
    if (busy) return;
    if (!text) { setEmptyHint(true); setShaking(true); return; }
    setEmptyHint(false);
    const id = nextId.current++;
    const update = (patch: Partial<Turn>) => setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...patch } : turn)));
    const crisis = suggestsCrisis(text) || suggestsCrisis(originalMood);
    setTurns((all) => [...all, { id, text, status: "typing", ...(crisis ? { crisis } : {}) }]);
    setMessage("");
    if (!originalMood) setOriginalMood(text);
    calmSpotty();
    picks.mutate({ mood: originalMood || text, feedback: originalMood ? text : "", preferences,
      previousSongs: turns.flatMap((turn) => turn.songs ?? []).map(({ title, artist }) => ({ title, artist })) }, {
      onSuccess: (result) => {
        update(result.ok ? { status: "done", reply: result.reply, songs: result.songs, ...(result.crisis ? { crisis: true } : {}) } : { status: "error", reply: result.error });
        play(emotionForResult(result.ok ? result : { ok: false, crisis }));
      },
      onError: () => { update({ status: "error", reply: "Spotty couldn't find songs just now. Please try again." }); play(crisis ? null : "confused"); },
    });
  }

  function reactToSong(song: Song, kind: SongPreference["reaction"]) {
    setPreferences((all) => [...all.filter((item) => songKey(item) !== songKey(song)), { title: song.title, artist: song.artist, reaction: kind }]);
    const key = songKey(song);
    const set = turns.find((turn) => turn.songs?.some((item) => songKey(item) === key))?.songs ?? [];
    const others = set.filter((item) => songKey(item) !== key && preferences.some((choice) => choice.reaction === "love" && songKey(choice) === songKey(item))).length;
    play(emotionForReaction(kind, others + (kind === "love" ? 1 : 0)));
    if (kind === "love") say("Noted! More like that coming up."); else say("Got it, trying again!", true);
  }

  return (
    <main className={`discovery-screen ${chatting ? "is-chatting" : ""}`} data-testid={ready ? "discovery-ready" : "discovery-loading"}>
      <header className="top-bar">
        <div className="brand"><AudioLines size={24} strokeWidth={2.4} aria-hidden="true" /><span>Discovery<span className="brand-light"> Mode</span></span></div>
      </header>
      <div className="screen-content">
        {!chatting && <>
          <div className="spotty-intro"><SpottyAvatar look={look} onOpen={openCustomizer} small /><span className="spotty-name">Your friend, Spotty</span></div>
          <section className="greeting-section" aria-labelledby="greeting">
            <h1 id="greeting">Hey <span>Anna</span>,<br />what are you feeling<br className="desktop-break" /> right now?</h1>
            <p className="greeting-subtitle">Let’s find something that feels like you.</p>
            <MoodCards pair={moodPair} onSend={send} />
            <MoodSuggestions onSend={send} />
          </section>
        </>}
        {chatting && (
          <section className="chat" aria-label="Conversation with Spotty">
            <div className="chat-head">
              <div className="pinned-spotty" data-testid="pinned-spotty">
                <SpottyEmote look={look} onOpen={openCustomizer} emotion={spottyEmotion} playId={spottyPlayId} testId="spotty-emote" />
                <div className="pinned-copy">
                  <h1 className="chat-title">Your friend, Spotty</h1>
                  {note && <p key={note.text} className={`reaction-note ${note.bubble ? "reaction-bubble" : ""}`} role="status">{note.text}</p>}
                </div>
              </div>
              <button type="button" className="restart-button" disabled={busy} onClick={() => { player.stop(); setTurns([]); setMessage(""); setOriginalMood(""); setPreferences([]); calmSpotty(); say(null); setEmptyHint(false); shuffleMoodCards(); }}><RotateCcw size={16} aria-hidden="true" /> Start over</button>
            </div>
            <div className="chat-log" aria-live="polite">
              {turns.map((turn) => (
                <div key={turn.id} className="turn" ref={turn.crisis && turn.id === turns[turns.length - 1]?.id ? crisisTurnRef : null}>
                  <div className="bubble-row user-row"><p className="bubble user-bubble" data-testid="user-bubble">{turn.text}</p></div>
                  <div className={`bubble-row spotty-row ${turn.id === turns[turns.length - 1]?.id ? "has-spotty" : ""}`}>
                    {turn.id === turns[turns.length - 1]?.id && <SpottyEmote look={look} onOpen={openCustomizer} emotion={spottyEmotion} playId={spottyPlayId} testId="reply-spotty" />}
                    {turn.status === "typing"
                      ? <div className="bubble spotty-bubble typing" role="status" aria-label="Spotty is typing"><span>Finding your sound...</span><i /><i /><i /></div>
                      : <p className={`bubble spotty-bubble ${turn.status === "error" ? "bubble-error" : ""}`} data-testid="spotty-reply">{turn.reply}</p>}
                  </div>
                  {turn.crisis && <aside className="support-card" aria-label="Crisis support" data-testid="support-card">
                    <HeartHandshake size={22} aria-hidden="true" />
                    <p>You don’t have to go through this alone. In the US, call or text <a href="tel:988">988</a> (Suicide &amp; Crisis Lifeline), available 24/7.</p>
                    <a className="support-call" href="tel:988"><Phone size={13} aria-hidden="true" /> Call 988</a>
                  </aside>}
                  {turn.status === "typing" && <div className="song-skeletons" data-testid="song-skeletons" aria-label="Loading song recommendations" aria-busy="true">
                    <ul className="song-row" aria-hidden="true">{Array.from({ length: turn.crisis ? CRISIS_SONG_LIMIT : SONG_COUNT }, (_, index) => <li className="song-card song-skeleton" key={index}>
                      <div className="skeleton-shape skeleton-art" /><div className="skeleton-shape skeleton-title" /><div className="skeleton-shape skeleton-artist" /><div className="skeleton-shape skeleton-reason" /><div className="skeleton-shape skeleton-actions" />
                    </li>)}</ul>
                  </div>}
                  {turn.songs && turn.songs.length > 0 && <SongCarousel count={turn.songs.length} label={`Songs for: ${turn.text}`}>{turn.songs.map((song, index) => <SongCard key={`${song.title}-${song.artist}-${index}`} song={song} index={index} reaction={preferences.find((item) => songKey(item) === songKey(song))?.reaction} onReact={reactToSong} player={player} />)}</SongCarousel>}
                  {turn.songs && turn.songs.length > 0 && <p className="results-note">Spotty picks songs from what you tell it, not your listening history.</p>}
                </div>
              ))}
              <div ref={endRef} />
            </div>
          </section>
        )}
        <div className="composer-area">
          <LovedSongs songs={lovedSongs} />
          <form className={`composer ${shaking ? "composer-shake" : ""}`} noValidate onAnimationEnd={() => setShaking(false)} onSubmit={(event) => { event.preventDefault(); send(message); }}>
            <AudioLines size={21} className="composer-icon" aria-hidden="true" />
            <input aria-label={placeholder} placeholder={placeholder} value={message} maxLength={300} aria-describedby="composer-caption" onChange={(event) => { setMessage(event.target.value); if (event.target.value.trim()) setEmptyHint(false); }} />
            <button className="send-button" type="submit" aria-label={chatting ? "Send your feedback" : "Send your mood"} disabled={busy}><ArrowUp size={20} strokeWidth={2.5} /></button>
          </form>
          <p id="composer-caption" className={`composer-caption ${emptyHint ? "composer-hint" : ""}`} role={emptyHint ? "alert" : undefined}>{emptyHint ? "Tell Spotty how you feel first." : "No wrong answers. Just your kind of music."}</p>
        </div>
      </div>
      <SpottyCustomizer look={look} update={update} open={customizerOpen} onOpenChange={setCustomizerOpen} storageNote={storageNote} returnFocus={customizerOpener.current} />
    </main>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight, AudioLines, Check, Headphones, Leaf, Sparkles, Zap } from "lucide-react";
import spotty from "@/assets/spotty.png.asset.json";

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

function DiscoveryMode() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const activeTab = ["All", "Music", "Podcasts", "Discover"].includes(tab ?? "") ? tab : "Discover";
  const [message, setMessage] = useState("");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);

  function chooseMood(mood: string, text: string) {
    setSelectedMood(mood);
    setMessage(text);
    setSubmitted("");
  }

  return (
    <main className="discovery-screen" data-testid={ready ? "discovery-ready" : "discovery-loading"}>
      <header className="top-bar">
        <div className="brand"><AudioLines size={25} strokeWidth={2.4} /><span>Discovery<span className="brand-light"> Mode</span></span></div>
        <div className="top-right"><span className="personal-label">A little more you.</span><span className="profile" aria-label="Anna's profile">A</span></div>
      </header>
      <div className="screen-content">
        <nav className="tabs" aria-label="Discovery categories">
          {["All", "Music", "Podcasts", "Discover"].map((item) => (
            <button key={item} type="button" aria-pressed={activeTab === item} className={`tab ${activeTab === item ? "tab-active" : ""}`} onClick={() => { void navigate({ to: ".", search: { tab: item }, replace: true }); }}>
              {item === "Discover" && <Sparkles size={14} />} {item}
            </button>
          ))}
        </nav>
        <div className="spotty-intro"><div className="spotty-image"><img src={spotty.url} alt="Spotty, a friendly orange character with green headphones" width="80" height="80" fetchPriority="high" /></div><div><span className="spotty-name">Your friend, Spotty</span><span className="spotty-caption">Good music starts with a feeling.</span></div></div>
        <section className="greeting-section" aria-labelledby="greeting">
          <div className="eyebrow"><span className="live-dot" /> YOUR DAILY DISCOVERY</div>
          <h1 id="greeting">Hey <span>Anna</span>,<br />what are you feeling<br className="desktop-break" /> right now?</h1>
          <p className="greeting-subtitle">Let’s find something that feels like you.</p>
          <div className="mood-cards">
            <button className={`mood-card mellow ${selectedMood === "mellow" ? "mood-selected" : ""}`} aria-pressed={selectedMood === "mellow"} onClick={() => chooseMood("mellow", "Something mellow to help me unwind and focus")}>
              <div className="card-top"><span className="mood-icon"><Leaf size={24} strokeWidth={1.6} /></span>{selectedMood === "mellow" ? <Check size={18} /> : <ArrowUpRight size={18} className="card-arrow" />}</div>
              <div className="card-copy"><h2>Something<br />mellow</h2><p>to help me unwind<br />and focus</p></div><div className="mellow-art" aria-hidden="true"><i /><i /><i /></div>
            </button>
            <button className={`mood-card energizing ${selectedMood === "energizing" ? "mood-selected" : ""}`} aria-pressed={selectedMood === "energizing"} onClick={() => chooseMood("energizing", "Something energizing to be hyped for a workout")}>
              <div className="card-top"><span className="mood-icon"><Zap size={24} strokeWidth={1.6} /></span>{selectedMood === "energizing" ? <Check size={18} /> : <ArrowUpRight size={18} className="card-arrow" />}</div>
              <div className="card-copy"><h2>Something<br />energizing</h2><p>to be hyped<br />for a workout</p></div><div className="energy-art" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
            </button>
          </div>
          <div className="choice-hint"><span />OR GO WITH YOUR OWN VIBE<span /></div>
        </section>
        <div className="composer-area">
          {submitted && <div className="mood-response" role="status"><Check size={17} /><span>Mood noted: {submitted}</span><button onClick={() => { setSubmitted(""); setMessage(""); setSelectedMood(null); }} aria-label="Choose a different mood">Try another</button></div>}
          <form className="composer" onSubmit={(event) => { event.preventDefault(); if (message.trim()) setSubmitted(message.trim()); }}>
            <AudioLines size={21} className="composer-icon" aria-hidden="true" />
            <input aria-label="Tell me what you're in the mood for" placeholder="Tell me what you're in the mood for" value={message} maxLength={300} onChange={(event) => { setMessage(event.target.value); setSelectedMood(null); setSubmitted(""); }} />
            <button className="send-button" type="submit" aria-label="Send your mood" disabled={!message.trim()}><ArrowUp size={20} strokeWidth={2.5} /></button>
          </form>
          <p className="composer-caption">No wrong answers. Just your kind of music.</p>
        </div>
      </div>
      <footer className="screen-footer"><span><Headphones size={14} /> MADE FOR YOUR MOMENT</span><span>Find your feeling. Find your sound.</span></footer>
    </main>
  );
}

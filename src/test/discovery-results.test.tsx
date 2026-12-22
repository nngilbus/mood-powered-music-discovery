import { createElement } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/index";
import { LovedSongs } from "@/components/loved-songs";

const { ask } = vi.hoisted(() => ({ ask: vi.fn() }));
vi.mock("@/lib/spotty.functions", () => ({ getSpottyPicks: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => ask }));
vi.mock("@/components/song-card", () => ({ SongCard: () => <li data-testid="song-card">Song</li> }));

const songs = (count: number) => Array.from({ length: count }, (_, i) => ({ title: `Song ${i}`, artist: "Artist", reason: "Fits." }));
function renderScreen() {
  const component = Route.options.component;
  if (typeof component !== "function") throw new Error("Missing Discovery screen");
  render(<QueryClientProvider client={new QueryClient()}>{createElement(component)}</QueryClientProvider>);
}
beforeEach(() => { Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() }); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); ask.mockReset(); });

describe("Discovery screen", () => {
  it("shows no category pills, tagline, labels, footer or profile avatar", () => {
    renderScreen();
    expect(screen.queryByTestId("discover-pill")).not.toBeInTheDocument();
    for (const text of ["A little more you.", "YOUR DAILY DISCOVERY", "OR GO WITH YOUR OWN VIBE", "MADE FOR YOUR MOMENT"]) expect(screen.queryByText(text, { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /suggestions/ })).not.toBeInTheDocument();
    for (const name of ["All", "Music", "Podcasts", "Discover"]) expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Anna's profile")).not.toBeInTheDocument();
  });

  it("invites a vibe before results, asks for feedback once songs appear, and nudges on an empty box", async () => {
    ask.mockResolvedValue({ ok: true, crisis: false, reply: "Ready to crush that workout?", songs: songs(7) });
    renderScreen();
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("placeholder", "Or describe your own vibe…");
    fireEvent.click(screen.getByRole("button", { name: "Send your mood" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Tell Spotty how you feel first.");
    expect(input.closest("form")).toHaveClass("composer-shake");
    expect(ask).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.submit(input.closest("form")!);
    expect(ask).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "I want songs that will get me energized for a workout" } });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Send your mood" }));
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "Or describe your own vibe…");
    expect(await screen.findAllByTestId("song-card")).toHaveLength(7);
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "Tell me what you think");
    expect(screen.queryByTestId("support-card")).not.toBeInTheDocument();
  });

  it("shows the 988 support card above at most 3 songs when the message suggests crisis", async () => {
    let finish: (value: unknown) => void = () => {};
    ask.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    renderScreen();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "I don't want to be here anymore" } });
    fireEvent.click(screen.getByRole("button", { name: "Send your mood" }));
    const card = await screen.findByTestId("support-card");
    expect(card).toHaveTextContent("You don’t have to go through this alone. In the US, call or text 988 (Suicide & Crisis Lifeline), available 24/7.");
    for (const link of within(card).getAllByRole("link")) expect(link).toHaveAttribute("href", "tel:988");
    finish({ ok: true, crisis: true, reply: "I'm here with you.", songs: songs(3) });
    const cards = await screen.findAllByTestId("song-card");
    expect(cards).toHaveLength(3);
    expect(card.compareDocumentPosition(cards[0]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the support card when only the AI flags a crisis", async () => {
    ask.mockResolvedValue({ ok: true, crisis: true, reply: "I'm here with you.", songs: songs(3) });
    renderScreen();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "everything is too much and I am done" } });
    fireEvent.click(screen.getByRole("button", { name: "Send your mood" }));
    expect(await screen.findByTestId("support-card")).toBeInTheDocument();
  });
});

describe("Loved songs actions", () => {
  const loved = [{ title: "Lose Yourself", artist: "Eminem" }, { title: "Physical", artist: "Dua Lipa" }];
  it("copies the list and opens every song in Spotify", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    const open = vi.spyOn(window, "open").mockReturnValue({ opener: window } as unknown as Window);
    render(<LovedSongs songs={loved} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy list" }));
    expect(writeText).toHaveBeenCalledWith("Lose Yourself — Eminem\nPhysical — Dua Lipa");
    expect(await screen.findByText("Copied!")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open all in Spotify" }));
    expect(open.mock.calls.map((call) => call[0])).toEqual(["https://open.spotify.com/search/Lose%20Yourself%20Eminem", "https://open.spotify.com/search/Physical%20Dua%20Lipa"]);
  });
  it("says so when the browser blocks the extra tabs", () => {
    vi.spyOn(window, "open").mockReturnValueOnce({ opener: window } as unknown as Window).mockReturnValue(null);
    render(<LovedSongs songs={loved} />);
    fireEvent.click(screen.getByRole("button", { name: "Open all in Spotify" }));
    expect(screen.getByRole("status")).toHaveTextContent("Your browser blocked 1 tab.");
  });
});

import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/index";
import { SongCard } from "@/components/song-card";
import { songKey } from "@/lib/spotty";

const { ask, navigate } = vi.hoisted(() => ({ ask: vi.fn(), navigate: vi.fn() }));
vi.mock("@/lib/spotty.functions", () => ({ getSpottyPicks: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => ask }));
const song = { title: "Lose Yourself", artist: "Eminem", reason: "Pure focus." };
function client() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["itunes-song", songKey(song)], { artwork: null, preview: "https://example.com/preview.m4a" });
  return queryClient;
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); ask.mockReset(); });

describe("Song reactions", () => {
  it("adds loved songs once and removes them when rejected while keeping reaction context", async () => {
    vi.spyOn(Route, "useSearch").mockReturnValue({ tab: "Discover" });
    vi.spyOn(Route, "useNavigate").mockReturnValue(navigate);
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
    ask.mockResolvedValue({ ok: true, reply: "Let's find your energy.", songs: [song] });
    const component = Route.options.component;
    if (typeof component !== "function") throw new Error("Missing Discovery screen");
    render(<QueryClientProvider client={client()}>{createElement(component)}</QueryClientProvider>);
    fireEvent.click(screen.getByRole("button", { name: /Something energizing/ }));
    const card = await screen.findByTestId("song-card");
    fireEvent.click(within(card).getByRole("button", { name: "Love this" }));
    const strip = screen.getByRole("region", { name: "Loved songs" });
    expect(within(strip).getByText(song.title)).toBeInTheDocument();
    fireEvent.click(within(card).getByRole("button", { name: "Love this" }));
    expect(within(strip).getAllByRole("listitem")).toHaveLength(1);
    expect(within(card).getByRole("button", { name: "Love this" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(card).getByRole("button", { name: "Not my vibe" }));
    expect(screen.queryByRole("region", { name: "Loved songs" })).not.toBeInTheDocument();
    expect(card).toHaveClass("song-rejected");
    expect(within(card).getByText("Got it")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Try something else" } });
    fireEvent.click(screen.getByRole("button", { name: "Send your feedback" }));
    await screen.findAllByTestId("spotty-reply");
    expect(ask).toHaveBeenLastCalledWith({ data: expect.objectContaining({ preferences: [{ title: song.title, artist: song.artist, reaction: "reject" }] }) });
  });

  it("briefly acknowledges rejection and preserves the round preview and Spotify text link", () => {
    vi.useFakeTimers();
    const onReact = vi.fn();
    const toggle = vi.fn();
    render(<QueryClientProvider client={client()}><SongCard song={song} index={0} reaction="reject" onReact={onReact} player={{ key: "", playing: false, progress: 0, error: "", toggle, stop: vi.fn() }} /></QueryClientProvider>);
    const link = screen.getByRole("link", { name: "Open in Spotify: Lose Yourself by Eminem" });
    expect(link).toHaveAttribute("href", "https://open.spotify.com/search/Lose%20Yourself%20Eminem");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.queryByText("Preview song")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Play preview: Lose Yourself by Eminem" }));
    expect(toggle).toHaveBeenCalledWith(songKey(song), "https://example.com/preview.m4a");
    fireEvent.click(screen.getByRole("button", { name: "Not my vibe" }));
    expect(onReact).toHaveBeenCalledWith(song, "reject");
    expect(screen.getByText("Got it")).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.queryByText("Got it")).not.toBeInTheDocument();
  });
});
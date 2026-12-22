import { cleanup, fireEvent, render, renderHook, screen, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseItunesSong, itunesSearchUrl } from "@/lib/itunes";
import { SongCard } from "@/components/song-card";
import { useSongPreview } from "@/hooks/use-song-preview";

const song = { title: "Lose Yourself", artist: "Eminem", reason: "Pure focus." };
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

import { MOOD_IDS, moodIdFor } from "@/components/mood-cards";
describe("iTunes song cards", () => {
  it("searches title and artist with song entity and one result", () => {
    const url = new URL(itunesSearchUrl("Crazy in Love", "Beyoncé & JAY-Z"));
    expect(url.origin + url.pathname).toBe("https://itunes.apple.com/search");
    expect(Object.fromEntries(url.searchParams)).toEqual({ term: "Crazy in Love Beyoncé & JAY-Z", entity: "song", limit: "1" });
  });
  it("uses 600x600 artwork and the available preview, or returns no match", () => {
    expect(parseItunesSong({ results: [{ artworkUrl100: "https://example.com/100x100bb.jpg", previewUrl: "https://example.com/song.m4a" }] }))
      .toEqual({ artwork: "https://example.com/600x600bb.jpg", preview: "https://example.com/song.m4a" });
    expect(parseItunesSong({ results: [] })).toBeNull();
    expect(parseItunesSong({ results: [{}] })).toEqual({ artwork: null, preview: null });
  });
  function card(data: unknown, failed = false) {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: !failed, json: async () => data }));
    const toggle = vi.fn();
    render(<QueryClientProvider client={new QueryClient()}><SongCard song={song} index={0} reaction={undefined} onReact={vi.fn()} player={{ key: "", playing: false, progress: 0, error: "", toggle, stop: vi.fn() }} /></QueryClientProvider>);
    return toggle;
  }
  it("shows artwork and starts its preview on demand", async () => {
    const toggle = card({ results: [{ artworkUrl100: "https://example.com/100x100.jpg", previewUrl: "https://example.com/song.m4a" }] });
    const button = await screen.findByRole("button", { name: "Play preview: Lose Yourself by Eminem" });
    expect(screen.getByRole("img")).toHaveAttribute("src", "https://example.com/600x600.jpg");
    fireEvent.click(button);
    expect(toggle).toHaveBeenCalledWith('["lose yourself","eminem"]', "https://example.com/song.m4a");
  });
  it("tags unmatched songs without offering an in-page play button", async () => {
    card({ results: [] });
    expect(await screen.findByText("Couldn't verify this song")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Play preview/ })).not.toBeInTheDocument();
  });
  it("shows no label when the iTunes lookup fails, only the placeholder", async () => {
    card({}, true);
    await waitFor(() => expect(screen.queryByText("Finding artwork…")).not.toBeInTheDocument());
    expect(document.querySelector(".song-verification")).toBeNull();
    expect(screen.getByTestId("song-fallback-art")).toBeInTheDocument();
    expect(document.querySelector(".song-art .lucide-music-2")).toBeNull();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
  it("colours fallback art by the tapped mood and keeps one steady mood for typed requests", () => {
    expect(moodIdFor("Something sunny for a drive with the windows down")).toBe("sunny");
    expect(MOOD_IDS).toContain(moodIdFor("songs for baking bread"));
    expect(moodIdFor("songs for baking bread")).toBe(moodIdFor("songs for baking bread"));
  });
});

describe("preview playback", () => {
  function audioMocks() {
    const tracks: HTMLAudioElement[] = [];
    vi.stubGlobal("Audio", function (url: string) {
      const audio = document.createElement("audio");
      audio.src = url;
      let paused = true;
      Object.defineProperty(audio, "paused", { get: () => paused });
      Object.defineProperty(audio, "duration", { value: 30 });
      audio.play = vi.fn(async () => { paused = false; audio.dispatchEvent(new Event("play")); });
      audio.pause = vi.fn(() => { paused = true; audio.dispatchEvent(new Event("pause")); });
      audio.load = vi.fn();
      tracks.push(audio);
      return audio;
    });
    return tracks;
  }
  it("plays, pauses, resumes, tracks progress, and stops the previous song", async () => {
    const tracks = audioMocks();
    const { result, unmount } = renderHook(() => useSongPreview());
    await act(() => result.current.toggle("first", "https://example.com/first.m4a"));
    expect(result.current.playing).toBe(true);
    const first = tracks[0]!;
    act(() => { first.currentTime = 15; first.dispatchEvent(new Event("timeupdate")); });
    expect(result.current.progress).toBe(50);
    await act(() => result.current.toggle("first", "https://example.com/first.m4a"));
    expect(result.current.playing).toBe(false);
    await act(() => result.current.toggle("first", "https://example.com/first.m4a"));
    expect(result.current.playing).toBe(true);
    await act(() => result.current.toggle("second", "https://example.com/second.m4a"));
    expect(first.paused).toBe(true);
    expect(result.current.key).toBe("second");
    expect(result.current.progress).toBe(0);
    unmount();
    expect(tracks[1]!.paused).toBe(true);
  });
  it("stops at thirty seconds and resets on Start over", async () => {
    const tracks = audioMocks();
    const { result } = renderHook(() => useSongPreview());
    await act(() => result.current.toggle("song", "https://example.com/song.m4a"));
    act(() => { tracks[0]!.currentTime = 30; tracks[0]!.dispatchEvent(new Event("timeupdate")); });
    expect(result.current.playing).toBe(false);
    expect(result.current.progress).toBe(0);
    act(() => result.current.stop());
    expect(result.current.key).toBe("");
  });
  it("reports failed playback without leaving a false pause state", async () => {
    const tracks = audioMocks();
    const { result } = renderHook(() => useSongPreview());
    await act(() => result.current.toggle("song", "https://example.com/song.m4a"));
    act(() => { tracks[0]!.dispatchEvent(new Event("error")); });
    expect(result.current.error).toBe("Preview unavailable. Try Spotify instead.");
    expect(result.current.playing).toBe(false);
  });
});
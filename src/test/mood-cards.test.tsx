import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CALM_MOODS, INITIAL_MOOD_PAIR, MoodCards, UPBEAT_MOODS, nextMoodPair } from "@/components/mood-cards";
import { Route } from "@/routes/index";

const { ask } = vi.hoisted(() => ({ ask: vi.fn() }));
vi.mock("@/lib/spotty.functions", () => ({ getSpottyPicks: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => ask }));
vi.mock("@/components/song-card", () => ({ SongCard: () => <li data-testid="song-card">Song</li> }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); ask.mockReset(); });

describe("Shuffled mood cards", () => {
  it("keeps five choices in each pool and never repeats the previous pair", () => {
    expect(CALM_MOODS).toHaveLength(5);
    expect(UPBEAT_MOODS).toHaveLength(5);
    for (const calm of CALM_MOODS) {
      for (const upbeat of UPBEAT_MOODS) {
        for (const value of [0, 0.2, 0.4, 0.6, 0.8, 0.999]) {
          const next = nextMoodPair({ calm, upbeat }, () => value);
          expect(`${next.calm.id}-${next.upbeat.id}`).not.toBe(`${calm.id}-${upbeat.id}`);
        }
      }
    }
  });

  it("sends the selected card's complete phrase", () => {
    const send = vi.fn();
    render(<MoodCards pair={{ calm: CALM_MOODS[1], upbeat: UPBEAT_MOODS[1] }} onSend={send} />);
    fireEvent.click(screen.getByTestId("upbeat-mood-card"));
    expect(send).toHaveBeenCalledExactlyOnceWith("Something sunny for a drive with the windows down");
    fireEvent.click(screen.getByTestId("calm-mood-card"));
    expect(send).toHaveBeenLastCalledWith("Something dreamy for staring out the window");
  });

  it("draws a fresh pair on arrival and another different pair after Start over", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.4);
    ask.mockResolvedValue({ ok: true, crisis: false, reply: "Here is your sound.", songs: [] });
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
    const component = Route.options.component;
    if (typeof component !== "function") throw new Error("Missing Discovery screen");
    render(<QueryClientProvider client={new QueryClient()}>{createElement(component)}</QueryClientProvider>);

    await waitFor(() => expect(screen.getByTestId("mood-card-pair")).not.toHaveAttribute("data-pair", "mellow-energizing"));
    const firstPair = screen.getByTestId("mood-card-pair").getAttribute("data-pair");
    fireEvent.click(screen.getByTestId("upbeat-mood-card"));
    const restart = await screen.findByRole("button", { name: "Start over" });
    await waitFor(() => expect(restart).toBeEnabled());
    fireEvent.click(restart);

    const nextPair = screen.getByTestId("mood-card-pair").getAttribute("data-pair");
    expect(nextPair).not.toBe(firstPair);
    expect(nextPair).not.toBe("mellow-energizing");
    expect(nextMoodPair(INITIAL_MOOD_PAIR, () => 0.4)).toEqual({ calm: CALM_MOODS[2], upbeat: UPBEAT_MOODS[2] });
  });
});

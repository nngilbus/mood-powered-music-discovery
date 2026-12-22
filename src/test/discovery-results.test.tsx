import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/index";

const { ask, navigate } = vi.hoisted(() => ({ ask: vi.fn(), navigate: vi.fn() }));
vi.mock("@/lib/spotty.functions", () => ({ getSpottyPicks: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => ask }));
vi.mock("@/components/song-card", () => ({ SongCard: () => <li>Song</li> }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); ask.mockReset(); navigate.mockReset(); });

describe("Discovery results category", () => {
  it("selects Discover for a request from Podcasts and keeps it selected throughout the conversation", async () => {
    vi.spyOn(Route, "useSearch").mockReturnValue({ tab: "Podcasts" });
    vi.spyOn(Route, "useNavigate").mockReturnValue(navigate);
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
    let finish: (value: unknown) => void = () => {};
    ask.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
    const component = Route.options.component;
    if (typeof component !== "function") throw new Error("Missing Discovery screen");
    render(<QueryClientProvider client={new QueryClient()}>{createElement(component)}</QueryClientProvider>);
    expect(screen.getByRole("button", { name: "Podcasts" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.change(screen.getByRole("textbox", { name: "Tell me what you think" }), { target: { value: "I want songs that will get me energized for a workout" } });
    fireEvent.click(screen.getByRole("button", { name: "Send your mood" }));
    expect(screen.getByRole("button", { name: "Discover" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Podcasts" })).toHaveAttribute("aria-pressed", "false");
    expect(navigate).toHaveBeenLastCalledWith({ to: ".", search: { tab: "Discover" }, replace: true });
    await screen.findByRole("status", { name: "Spotty is typing" });
    finish({ ok: true, reply: "Ready to crush that workout? Here are some high-energy tracks to fuel your fire!", songs: [] });
    await screen.findByTestId("spotty-reply");
    expect(screen.getByRole("button", { name: "Discover" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Podcasts" }));
    expect(navigate).toHaveBeenLastCalledWith({ to: ".", search: { tab: "Discover" }, replace: true });
    expect(screen.getByRole("button", { name: "Discover" })).toHaveAttribute("aria-pressed", "true");
  });
});
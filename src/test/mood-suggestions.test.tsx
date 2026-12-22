import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MoodSuggestions } from "@/components/mood-suggestions";

describe("Mood suggestion rotation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("shows three suggestions and rotates after exactly five seconds through all five choices", () => {
    render(<MoodSuggestions onSend={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Some indie R&B for a nighttime unwind" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByRole("button", { name: "Upbeat songs for a sunny drive" })).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("button", { name: "Songs like Misery Business but modern" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Upbeat songs for a sunny drive" })).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(4);
  });

  it("sends the exact chip message when tapped", () => {
    const send = vi.fn();
    render(<MoodSuggestions onSend={send} />);
    fireEvent.click(screen.getByRole("button", { name: "Some lofi ghibli music to help me focus on my work" }));
    expect(send).toHaveBeenCalledExactlyOnceWith("Some lofi ghibli music to help me focus on my work");
  });

  it("stops rotating when paused", () => {
    render(<MoodSuggestions onSend={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause suggestions" }));
    act(() => vi.advanceTimersByTime(15000));
    expect(screen.queryByRole("button", { name: "Upbeat songs for a sunny drive" })).toBeNull();
    expect(screen.getByRole("button", { name: "Play suggestions" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Play suggestions" }));
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole("button", { name: "Upbeat songs for a sunny drive" })).toBeTruthy();
  });

  it("does not automatically rotate for reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    render(<MoodSuggestions onSend={vi.fn()} />);
    act(() => vi.advanceTimersByTime(15000));
    expect(screen.getByRole("button", { name: "Play suggestions" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Upbeat songs for a sunny drive" })).toBeNull();
  });
});
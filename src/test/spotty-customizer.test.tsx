import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_SPOTTY, parseSpottyLook, SPOTTY_STORAGE_KEY, SpottyFace, useSpottyLook } from "@/components/spotty-customizer";

function LookHarness() {
  const { look, update } = useSpottyLook();
  return <><SpottyFace look={look} /><SpottyFace look={look} /><button onClick={() => update({ skin: 7, hair: 3, brows: 4, eyes: 5, background: 4, hairColor: 8, eyeColor: 3 })}>Change look</button><button onClick={() => update({ ...DEFAULT_SPOTTY })}>Reset</button></>;
}
afterEach(() => { cleanup(); localStorage.clear(); });
describe("Spotty personalization", () => {
  it("updates every avatar live and remembers the selected look after remount", () => {
    const view = render(<LookHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Change look" }));
    for (const face of screen.getAllByTestId("spotty-face")) { expect(face.getAttribute("data-look")).toBe("7-3-4-5"); expect(face.getAttribute("data-background")).toBe("4"); }
    expect(JSON.parse(localStorage.getItem(SPOTTY_STORAGE_KEY) ?? "null")).toEqual({ skin: 7, hair: 3, brows: 4, eyes: 5, background: 4, hairColor: 8, eyeColor: 3 });
    view.unmount();
    render(<LookHarness />);
    for (const face of screen.getAllByTestId("spotty-face")) { expect(face.getAttribute("data-look")).toBe("7-3-4-5"); expect(face.getAttribute("data-background")).toBe("4"); expect(face.getAttribute("data-colors")).toBe("8-3"); }
  });
  it("saves hair and eye colour, and Reset restores Dark brown hair and Dark brown eyes", () => {
    expect(DEFAULT_SPOTTY.hairColor).toBe(1);
    expect(DEFAULT_SPOTTY.eyeColor).toBe(0);
    expect(parseSpottyLook('{"hairColor":9,"eyeColor":7}')).toMatchObject({ hairColor: 9, eyeColor: 7 });
    expect(parseSpottyLook('{"hairColor":10,"eyeColor":8}')).toMatchObject({ hairColor: 1, eyeColor: 0 });
    render(<LookHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Change look" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    for (const face of screen.getAllByTestId("spotty-face")) expect(face.getAttribute("data-colors")).toBe("1-0");
    expect(JSON.parse(localStorage.getItem(SPOTTY_STORAGE_KEY) ?? "null")).toMatchObject({ hairColor: 1, eyeColor: 0 });
  });
  it("resets all features and saves the neutral cartoon default", () => {
    localStorage.setItem(SPOTTY_STORAGE_KEY, JSON.stringify({ skin: 5, hair: 6, brows: 3, eyes: 4, background: 3 }));
    render(<LookHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    for (const face of screen.getAllByTestId("spotty-face")) { expect(face.getAttribute("data-look")).toBe("0-0-0-0"); expect(face.getAttribute("data-background")).toBe("0"); }
    expect(JSON.parse(localStorage.getItem(SPOTTY_STORAGE_KEY) ?? "null")).toEqual(DEFAULT_SPOTTY);
  });
  it("uses Spotify green as the default background, also for looks saved before backgrounds existed", () => {
    expect(DEFAULT_SPOTTY.background).toBe(0);
    expect(parseSpottyLook('{"skin":2,"hair":1,"brows":0,"eyes":3}')).toEqual({ skin: 2, hair: 1, brows: 0, eyes: 3, background: 0, hairColor: 1, eyeColor: 0 });
    expect(parseSpottyLook('{"background":7}').background).toBe(7);
    expect(parseSpottyLook('{"background":8}').background).toBe(0);
  });
  it("safely handles malformed saved choices", () => {
    expect(parseSpottyLook("broken")).toEqual(DEFAULT_SPOTTY);
    expect(parseSpottyLook('{"skin":99,"hair":-1,"brows":1.5,"eyes":"2"}')).toEqual(DEFAULT_SPOTTY);
  });
});
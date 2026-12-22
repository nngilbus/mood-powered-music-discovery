import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_SPOTTY, parseSpottyLook, SPOTTY_STORAGE_KEY, SpottyFace, useSpottyLook } from "@/components/spotty-customizer";

function LookHarness() {
  const { look, update } = useSpottyLook();
  return <><SpottyFace look={look} /><SpottyFace look={look} /><button onClick={() => update({ skin: 7, hair: 3, brows: 4, eyes: 5 })}>Change look</button><button onClick={() => update({ ...DEFAULT_SPOTTY })}>Reset</button></>;
}
afterEach(() => { cleanup(); localStorage.clear(); });
describe("Spotty personalization", () => {
  it("updates every avatar live and remembers the selected look after remount", () => {
    const view = render(<LookHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Change look" }));
    for (const face of screen.getAllByTestId("spotty-face")) expect(face.getAttribute("data-look")).toBe("7-3-4-5");
    expect(JSON.parse(localStorage.getItem(SPOTTY_STORAGE_KEY) ?? "null")).toEqual({ skin: 7, hair: 3, brows: 4, eyes: 5 });
    view.unmount();
    render(<LookHarness />);
    for (const face of screen.getAllByTestId("spotty-face")) expect(face.getAttribute("data-look")).toBe("7-3-4-5");
  });
  it("resets all features and saves the neutral cartoon default", () => {
    localStorage.setItem(SPOTTY_STORAGE_KEY, JSON.stringify({ skin: 5, hair: 6, brows: 3, eyes: 4 }));
    render(<LookHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    for (const face of screen.getAllByTestId("spotty-face")) expect(face.getAttribute("data-look")).toBe("0-0-0-0");
    expect(JSON.parse(localStorage.getItem(SPOTTY_STORAGE_KEY) ?? "null")).toEqual(DEFAULT_SPOTTY);
  });
  it("safely handles malformed saved choices", () => {
    expect(parseSpottyLook("broken")).toEqual(DEFAULT_SPOTTY);
    expect(parseSpottyLook('{"skin":99,"hair":-1,"brows":1.5,"eyes":"2"}')).toEqual(DEFAULT_SPOTTY);
  });
});
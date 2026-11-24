import { describe, expect, it } from "vitest";
import { centerFocus, focusStyle, wrapLoop } from "./center-focus";

describe("center focus", () => {
  it("is full at the centre and fades out half a viewport away", () => {
    expect(centerFocus(500, 500, 400)).toBe(1);
    expect(centerFocus(900, 500, 400)).toBe(0);
    expect(centerFocus(1500, 500, 400)).toBe(0);
    expect(centerFocus(300, 500, 400)).toBe(0.5);
    expect(centerFocus(500, 500, 0)).toBe(1);
  });

  it("grows the centred card and shrinks and dims the others", () => {
    expect(focusStyle(1)).toEqual({ scale: 1.08, opacity: 1 });
    expect(focusStyle(0)).toEqual({ scale: 0.82, opacity: 0.55 });
  });

  it("keeps an endless carousel inside its middle copy", () => {
    expect(wrapLoop(1000, 1000)).toBe(1000);
    expect(wrapLoop(400, 1000)).toBe(1400);
    expect(wrapLoop(1600, 1000)).toBe(600);
    expect(wrapLoop(400, 0)).toBe(400);
  });
});

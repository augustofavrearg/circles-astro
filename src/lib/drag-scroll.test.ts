import { describe, expect, it } from "vitest";
import { decay, FRICTION, releaseVelocity } from "./drag-scroll";

describe("drag scroll", () => {
  it("scrolls forwards when the pointer moves left, at the recent pointer speed", () => {
    const samples = [
      { x: 500, time: 0 },
      { x: 460, time: 950 },
      { x: 400, time: 1000 },
    ];
    // Only the last 100 ms count: 60 px left in 50 ms = 1200 px/s forwards.
    expect(releaseVelocity(samples, 1000)).toBe(1200);
    expect(releaseVelocity([{ x: 100, time: 0 }, { x: 160, time: 50 }], 50)).toBe(-1200);
  });

  it("gives no speed after a pause or a single sample", () => {
    expect(releaseVelocity([{ x: 500, time: 0 }, { x: 400, time: 50 }], 400)).toBe(0);
    expect(releaseVelocity([{ x: 500, time: 0 }], 0)).toBe(0);
  });

  it("slows down with the shared friction", () => {
    expect(decay(1000, 0)).toBe(1000);
    expect(decay(1000, 1)).toBeCloseTo(1000 * FRICTION);
    expect(decay(-1000, 0.5)).toBeLessThan(0);
  });
});

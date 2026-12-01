import { describe, expect, it } from "vitest";
import { adjacentCardPosition } from "./scroll-by-card";

describe("adjacent card position", () => {
  const positions = [0, 337, 722, 1059];

  it("uses each card's real position instead of accumulating a fixed width", () => {
    expect(adjacentCardPosition(0, positions, 1)).toBe(337);
    expect(adjacentCardPosition(337, positions, 1)).toBe(722);
    expect(adjacentCardPosition(722, positions, -1)).toBe(337);
  });

  it("tolerates subpixel snap offsets and stays within the carousel", () => {
    expect(adjacentCardPosition(336.5, positions, 1)).toBe(722);
    expect(adjacentCardPosition(0.4, positions, -1)).toBe(0);
    expect(adjacentCardPosition(1059, positions, 1)).toBe(1059);
  });
});

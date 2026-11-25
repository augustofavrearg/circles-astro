import { describe, expect, it } from "vitest";
import { cardStep } from "./scroll-by-card";

describe("card step", () => {
  it("moves by one card and its gap", () => {
    expect(cardStep(540, 48)).toBe(588);
    expect(cardStep(389, 16)).toBe(405);
  });

  it("ignores a missing or invalid gap", () => {
    expect(cardStep(389, Number.NaN)).toBe(389);
    expect(cardStep(389, -4)).toBe(389);
  });
});

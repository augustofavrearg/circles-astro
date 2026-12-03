import { describe, expect, it } from "vitest";
import { metaDescription } from "./meta-description";

describe("metaDescription", () => {
  it("keeps short texts, on one line", () => {
    expect(metaDescription("  A quick guide\n to coliving. ")).toBe("A quick guide to coliving.");
    expect(metaDescription("")).toBe("");
  });

  it("ends at the last full sentence that fits", () => {
    const first = "Gen Z is redefining work beyond the 9-to-5 and changing how homes are built for everyone.";
    expect(metaDescription(`${first} ${"More words follow here ".repeat(10)}`)).toBe(first);
  });

  it("cuts between words when no sentence of a useful length fits", () => {
    const result = metaDescription(`Short one. ${"coliving, ".repeat(40)}`);
    expect(result.length).toBeLessThanOrEqual(160);
    expect(result).toMatch(/coliving…$/);
  });
});

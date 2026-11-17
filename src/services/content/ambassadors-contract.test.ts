import { describe, expect, it } from "vitest";
import { ambassadorsPageFixture } from "./fixtures";
import { requireCompleteAmbassadorsPage } from "./ambassadors-contract";

describe("Ambassadors page contract", () => {
  it("accepts the complete Figma-backed fixture", () => {
    expect(requireCompleteAmbassadorsPage(ambassadorsPageFixture)).toBe(ambassadorsPageFixture);
  });

  it("rejects an intro without its application CTA", () => {
    const { cta: _cta, ...intro } = ambassadorsPageFixture.intro;
    expect(() => requireCompleteAmbassadorsPage({ ...ambassadorsPageFixture, intro })).toThrow(
      "requires a primary CTA",
    );
  });

  it("rejects an intro without its hero image", () => {
    const { image: _image, ...intro } = ambassadorsPageFixture.intro;
    expect(() => requireCompleteAmbassadorsPage({ ...ambassadorsPageFixture, intro })).toThrow(
      "requires an image",
    );
  });

  it("rejects a page without FAQ items", () => {
    expect(() => requireCompleteAmbassadorsPage({
      ...ambassadorsPageFixture,
      faq: { ...ambassadorsPageFixture.faq!, items: [] },
    })).toThrow("requires at least one FAQ");
  });
});

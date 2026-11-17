import { describe, expect, it } from "vitest";
import { forInvestorsPageFixture } from "./fixtures";
import { requireCompleteInvestorsPage } from "./investors-contract";

describe("For Investors page contract", () => {
  it("accepts the complete Figma-backed fixture", () => {
    expect(requireCompleteInvestorsPage(forInvestorsPageFixture)).toBe(forInvestorsPageFixture);
  });

  it("keeps the approved Investors media mapped to its matching sections", () => {
    expect(forInvestorsPageFixture.intro.image).toBe("/images/investors/open-the-world.png");
    expect(forInvestorsPageFixture.benefits?.items.map(({ title, image }) => [title, image])).toEqual([
      ["Comfortable Homes, Built for Work", "/images/home/introduction/balcony-view.png"],
      ["Remote Community", "/images/investors/remote-community.png"],
      ["Dedicated Account Manager", "/images/investors/dedicated-account-manager.png"],
    ]);
    expect(forInvestorsPageFixture.features?.items.map(({ title, image }) => [title, image])).toEqual([
      ["Instant Approval", "/images/investors/instant-approval.png"],
      ["Flexible Membership Transfer", "/images/investors/flexible-membership-transfer.png"],
      ["Referral Incentive", "/images/investors/referral-incentive.png"],
    ]);
  });

  it("rejects a page without investment features", () => {
    const { features: _features, ...incomplete } = forInvestorsPageFixture;
    expect(() => requireCompleteInvestorsPage(incomplete)).toThrow(
      'missing the required "for-investors.features" content',
    );
  });

  it("rejects features without a request CTA", () => {
    expect(() => requireCompleteInvestorsPage({
      ...forInvestorsPageFixture,
      features: {
        ...forInvestorsPageFixture.features!,
        items: forInvestorsPageFixture.features!.items.map(({ cta: _cta, ...item }) => item),
      },
    })).toThrow("requires at least three features with CTAs");
  });

  it("rejects a page without FAQ items", () => {
    expect(() => requireCompleteInvestorsPage({
      ...forInvestorsPageFixture,
      faq: { ...forInvestorsPageFixture.faq!, items: [] },
    })).toThrow("requires at least one FAQ");
  });
});

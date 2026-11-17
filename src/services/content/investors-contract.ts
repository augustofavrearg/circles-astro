import type { ForInvestorsPage } from "@/domain/content";

export function requireCompleteInvestorsPage(page: Partial<ForInvestorsPage>): ForInvestorsPage {
  const requiredSections = ["seo", "intro", "benefits", "features", "band", "faq"] as const;
  for (const key of requiredSections) {
    if (!page[key] || typeof page[key] !== "object") {
      throw new Error(`CHPages item "for-investors" is missing the required "for-investors.${key}" content.`);
    }
  }
  if (!page.intro?.cta || !page.intro.secondaryCta) {
    throw new Error('CHPageSections item "for-investors.intro" requires both CTAs.');
  }
  if (page.benefits!.items.length < 3) {
    throw new Error('CHPageSections item "for-investors.benefits" requires at least three benefits.');
  }
  if (page.features!.items.length < 3 || page.features!.items.some((item) => !item.cta)) {
    throw new Error('CHPageSections item "for-investors.features" requires at least three features with CTAs.');
  }
  if (!page.band?.primaryCta || !page.band.secondaryCta) {
    throw new Error('CHPageSections item "for-investors.band" requires both CTAs.');
  }
  if (!page.faq?.items.length) {
    throw new Error('CHPages item "for-investors" requires at least one FAQ.');
  }
  return page as ForInvestorsPage;
}

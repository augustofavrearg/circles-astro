import type { AmbassadorsPage } from "@/domain/content";

export function requireCompleteAmbassadorsPage(page: Partial<AmbassadorsPage>): AmbassadorsPage {
  const requiredSections = ["seo", "intro", "faq"] as const;
  for (const key of requiredSections) {
    if (!page[key] || typeof page[key] !== "object") {
      throw new Error(`CHPages item "ambassadors" is missing the required "ambassadors.${key}" content.`);
    }
  }
  if (!page.intro?.cta) {
    throw new Error('CHPageSections item "ambassadors.intro" requires a primary CTA.');
  }
  if (!page.intro.image) {
    throw new Error('CHPageSections item "ambassadors.intro" requires an image.');
  }
  if (!page.faq?.items.length) {
    throw new Error('CHPages item "ambassadors" requires at least one FAQ.');
  }
  return page as AmbassadorsPage;
}

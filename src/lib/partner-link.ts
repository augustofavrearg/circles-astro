import type { Partner } from "@/domain/content";

export type PartnerLink = { href: string; label: string; isFallback: boolean };

/**
 * Where a partner row leads: its CMS `url` (website or social profile) when present, otherwise a
 * Google search for the partner name until the CMS has a real destination.
 */
export function partnerLink(partner: Pick<Partner, "name" | "href">): PartnerLink {
  const href = partner.href?.trim();
  if (href && /^https?:\/\//i.test(href)) return { href, label: `Visit ${partner.name}`, isFallback: false };

  const search = new URL("https://www.google.com/search");
  search.searchParams.set("q", partner.name);
  return { href: search.toString(), label: `Search ${partner.name} on Google`, isFallback: true };
}

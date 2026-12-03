import { routes } from "./navigation";

/**
 * URLs of the previous www.circles.house site, so its links and search results
 * keep working after the launch. Resolved in the middleware instead of with page
 * files, because Wix adds every page file to its sitemap.
 *
 * Old pages without an equivalent (member profiles, the 2023 accelerator
 * programs, `/crm`) are left as 404: Google treats unrelated redirects as errors.
 */
const PAGES: Record<string, string> = {
  "/booking": routes.location("barcelona"),
  "/around-circles": routes.location("barcelona"),
  "/workspace": routes.coworking("barcelona"),
  "/pricing-plans/list": routes.coworking("barcelona"),
  "/community": routes.lifeAtCircles,
  "/hub": routes.memberships,
  "/special-deals": routes.deals,
  "/presskit": routes.whatIsCircles,
  "/presskit-es": routes.whatIsCircles,
  "/presskit-cat": routes.whatIsCircles,
  "/conditions": routes.legal.terms,
  "/cancellation-policy": routes.legal.terms,
  "/cookies-policy": routes.legal.cookies,
  "/legal-notice": routes.legal.notice,
  "/privacy-policy": routes.legal.privacy,
};

/** Temporary until the house opens; then move them to PAGES with `routes.location("andorra")`. */
const TEMPORARY_PAGES: Record<string, string> = {
  "/and": routes.home,
  "/andorra": routes.home,
};

/** Old categories that were merged or misspelled. */
const CATEGORY_ALIASES: Record<string, string> = {
  "entrepreneurs-2": "entrepreneurs",
  "home-officde": "home-office",
};

export type LegacyRedirect = { location: string; status: 301 | 302 };

export function resolveLegacyRedirect(url: URL): LegacyRedirect | undefined {
  const path = url.pathname.replace(/\/+$/, "");
  const key = path.toLowerCase();

  const temporary = Object.hasOwn(TEMPORARY_PAGES, key) ? TEMPORARY_PAGES[key] : undefined;
  if (temporary) return { location: withQuery(temporary, url), status: 302 };

  const target = (Object.hasOwn(PAGES, key) ? PAGES[key] : undefined) ?? blogTarget(path);
  return target ? { location: withQuery(target, url), status: 301 } : undefined;
}

function blogTarget(path: string): string | undefined {
  const post = path.match(/^\/post\/([^/]+)$/i);
  if (post) return `${routes.posts}/${encodeSegment(post[1])}`;

  const category = path.match(/^\/blog\/categories\/([^/]+)(?:\/page\/\d+)?$/i)?.[1].toLowerCase();
  if (category) return `${routes.posts}?category=${encodeSegment(CATEGORY_ALIASES[category] ?? category)}`;

  if (/^\/blog(?:\/|$)/i.test(path)) return routes.posts;
  if (/^\/service-page\/[^/]+$/i.test(path)) return routes.coworking("barcelona");
  return undefined;
}

/** The path may arrive encoded or decoded, and a header only accepts the encoded form. */
function encodeSegment(segment: string): string {
  try {
    return encodeURIComponent(decodeURIComponent(segment));
  } catch {
    return encodeURIComponent(segment);
  }
}

/** Keeps campaign parameters such as `utm_source`. */
function withQuery(target: string, url: URL): string {
  if (!url.search) return target;
  return `${target}${target.includes("?") ? "&" : "?"}${url.search.slice(1)}`;
}

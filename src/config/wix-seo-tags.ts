/**
 * Wix's `htmlEmbeds` middleware (from `@wix/astro`) injects the dashboard SEO
 * tags (`<title>`, canonical, og:*, twitter:*) into every HTML response,
 * marked with a `wix-seo-tag` attribute. For CMS-driven dynamic routes Wix can
 * only produce one generic title per route, so there the CMS must be the only
 * SEO source. Everything else Wix injects (cookie consent, analytics) is kept.
 */

/**
 * Who owns the SEO tags, set with the `WIX_SEO_TAGS` environment variable:
 * - `keep` (default): Wix injects its tags everywhere, as before.
 * - `dynamic`: Wix owns static pages, the page itself owns dynamic routes and
 *   404s. Each page ends up with one title and one description.
 * - `all`: the injected tags are removed everywhere.
 *
 * Wix Blog posts render their own per-post tags (`wix-seo-tags`, plural, see
 * `WixSeoTags`), which are never removed; only the generic injected ones are.
 */
export type WixSeoTagsMode = "keep" | "dynamic" | "all";

export function parseWixSeoTagsMode(value: string | undefined): WixSeoTagsMode {
  const mode = value?.trim().toLowerCase();
  return mode === "dynamic" || mode === "all" ? mode : "keep";
}

export function shouldStripWixSeoTags(mode: WixSeoTagsMode, routePattern: string, status: number): boolean {
  if (mode === "keep") return false;
  return mode === "all" || status === 404 || routePattern.includes("[");
}

const WIX_SEO_TAG =
  /[ \t]*(?:<(title|script)\b[^>]*\bwix-seo-tag\b[^>]*>[\s\S]*?<\/\1\s*>|<(?:meta|link)\b[^>]*\bwix-seo-tag\b[^>]*>)[ \t]*\r?\n?/gi;

export function stripWixSeoTags(html: string): string {
  return html.replace(WIX_SEO_TAG, "");
}

const WIX_TITLE = /<title\b[^>]*\bwix-seo-tag\b[^>]*>\s*[^<\s]/i;
const WIX_DESCRIPTION = /<meta\b(?=[^>]*\bwix-seo-tag\b)(?=[^>]*\bname="description")(?=[^>]*\bcontent="\s*[^"\s])[^>]*>/i;
const WIX_CANONICAL = /<link\b(?=[^>]*\bwix-seo-tag\b)(?=[^>]*\brel="canonical")[^>]*>/i;
const OWN_TITLE = /<title\b(?![^>]*\bwix-seo-tag\b)[^>]*>[\s\S]*?<\/title\s*>/i;
const OWN_DESCRIPTION = /<meta\b(?![^>]*\bwix-seo-tag\b)(?=[^>]*\bname="description")[^>]*>/i;
const OWN_CANONICAL = /<link\b(?![^>]*\bwix-seo-tag\b)(?=[^>]*\brel="canonical")[^>]*>/i;

/**
 * For pages owned by Wix: drops our title and description only when Wix
 * provides them, so a page whose dashboard fields are empty never loses them.
 * Our canonical wins, because Wix builds its own from the requested host.
 */
export function preferWixSeoTags(head: string): string {
  let result = head;
  if (WIX_TITLE.test(result)) result = result.replace(OWN_TITLE, "");
  if (WIX_DESCRIPTION.test(result)) result = result.replace(OWN_DESCRIPTION, "");
  if (OWN_CANONICAL.test(result)) result = result.replace(WIX_CANONICAL, "");
  return result;
}

/**
 * Buffers the document until `</head>` (where Wix injects its SEO tags),
 * rewrites the head, then streams the rest of the body unchanged.
 */
export function createHeadRewriter(rewriteHead: (head: string) => string): TransformStream<string, string> {
  let buffer = "";
  let headDone = false;
  return new TransformStream({
    transform(chunk, controller) {
      if (headDone) {
        controller.enqueue(chunk);
        return;
      }
      buffer += chunk;
      const headEnd = buffer.search(/<\/head\s*>/i);
      if (headEnd === -1) return;
      controller.enqueue(rewriteHead(buffer.slice(0, headEnd)) + buffer.slice(headEnd));
      buffer = "";
      headDone = true;
    },
    flush(controller) {
      if (buffer) controller.enqueue(rewriteHead(buffer));
    },
  });
}

/** Leaves each HTML page with a single set of SEO tags, according to `mode`. */
export function resolveSeoTags(response: Response, mode: WixSeoTagsMode, routePattern: string): Response {
  if (mode === "keep") return response;
  if (!response.body || !response.headers.get("Content-Type")?.startsWith("text/html")) return response;
  const body = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(createHeadRewriter(
      shouldStripWixSeoTags(mode, routePattern, response.status) ? stripWixSeoTags : preferWixSeoTags,
    ))
    .pipeThrough(new TextEncoderStream());
  return new Response(body, response);
}

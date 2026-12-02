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
 * - `dynamic`: the CMS owns CMS-driven dynamic routes and 404s; Wix keeps
 *   static pages and Wix Blog posts.
 * - `all`: Wix SEO tags are removed everywhere except Wix Blog posts.
 */
export type WixSeoTagsMode = "keep" | "dynamic" | "all";

export function parseWixSeoTagsMode(value: string | undefined): WixSeoTagsMode {
  const mode = value?.trim().toLowerCase();
  return mode === "dynamic" || mode === "all" ? mode : "keep";
}

/** Dynamic routes whose SEO is owned by a Wix app instead of the CMS. */
const WIX_APP_SEO_ROUTES = new Set(["/posts/[slug]"]);

export function shouldStripWixSeoTags(mode: WixSeoTagsMode, routePattern: string, status: number): boolean {
  if (mode === "keep") return false;
  if (status === 404) return true;
  if (WIX_APP_SEO_ROUTES.has(routePattern)) return false;
  return mode === "all" || routePattern.includes("[");
}

const WIX_SEO_TAG =
  /[ \t]*(?:<(title|script)\b[^>]*\bwix-seo-tag\b[^>]*>[\s\S]*?<\/\1\s*>|<(?:meta|link)\b[^>]*\bwix-seo-tag\b[^>]*>)[ \t]*\r?\n?/gi;

export function stripWixSeoTags(html: string): string {
  return html.replace(WIX_SEO_TAG, "");
}

/**
 * Buffers the document until `</head>` (where Wix injects its SEO tags),
 * strips them there, then streams the rest of the body unchanged.
 */
export function createWixSeoTagStripper(): TransformStream<string, string> {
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
      controller.enqueue(stripWixSeoTags(buffer.slice(0, headEnd)) + buffer.slice(headEnd));
      buffer = "";
      headDone = true;
    },
    flush(controller) {
      if (buffer) controller.enqueue(headDone ? buffer : stripWixSeoTags(buffer));
    },
  });
}

export function stripWixSeoTagsFromResponse(response: Response): Response {
  if (!response.body || !response.headers.get("Content-Type")?.startsWith("text/html")) return response;
  const body = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(createWixSeoTagStripper())
    .pipeThrough(new TextEncoderStream());
  return new Response(body, response);
}

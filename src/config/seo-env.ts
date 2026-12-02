import { getSecret } from "astro:env/server";
import type { SeoEnvironment } from "@/config/seo";
import { parseWixSeoTagsMode, type WixSeoTagsMode } from "@/config/wix-seo-tags";

/**
 * Reads the indexing switch at request time from the server environment
 * (`wix env set` on Wix hosting, `.env` locally). Passing `import.meta.env`
 * as a whole object does not work: Vite only inlines private variables that
 * are accessed by name, so they never reached `getSeoPolicy`.
 */
export function readSeoEnvironment(): SeoEnvironment {
  return {
    SEO_ALLOW_INDEXING: getSecret("SEO_ALLOW_INDEXING"),
    SITE_URL: getSecret("SITE_URL"),
  };
}

/** Read at request time, so `wix env set WIX_SEO_TAGS` switches the mode. */
export function readWixSeoTagsMode(): WixSeoTagsMode {
  return parseWixSeoTagsMode(getSecret("WIX_SEO_TAGS"));
}

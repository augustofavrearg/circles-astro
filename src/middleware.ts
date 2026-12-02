import { defineMiddleware } from "astro:middleware";
import { applySeoResponseHeaders, getSeoPolicy } from "@/config/seo";
import { readSeoEnvironment, readWixSeoTagsMode } from "@/config/seo-env";
import { shouldStripWixSeoTags, stripWixSeoTagsFromResponse } from "@/config/wix-seo-tags";

// Wix's `htmlEmbeds` middleware runs inside this one (order "post"), so the
// response received here already contains the SEO tags it injected.
export const onRequest = defineMiddleware(async (context, next) => {
  let response = await next();
  const policy = getSeoPolicy(readSeoEnvironment(), context.url);

  if (shouldStripWixSeoTags(readWixSeoTagsMode(), context.routePattern, response.status)) {
    response = stripWixSeoTagsFromResponse(response);
  }

  applySeoResponseHeaders(response.headers, policy);
  return response;
});

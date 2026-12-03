import { defineMiddleware } from "astro:middleware";
import { resolveLegacyRedirect } from "@/config/legacy-redirects";
import { applySeoResponseHeaders, getSeoPolicy } from "@/config/seo";
import { readSeoEnvironment, readWixSeoTagsMode } from "@/config/seo-env";
import { resolveSeoTags } from "@/config/wix-seo-tags";

// Wix's `htmlEmbeds` middleware runs inside this one (order "post"), so the
// response received here already contains the SEO tags it injected.
export const onRequest = defineMiddleware(async (context, next) => {
  const redirect = resolveLegacyRedirect(context.url);
  if (redirect) return context.redirect(redirect.location, redirect.status);

  const response = resolveSeoTags(await next(), readWixSeoTagsMode(), context.routePattern);
  const policy = getSeoPolicy(readSeoEnvironment(), context.url);
  applySeoResponseHeaders(response.headers, policy);
  return response;
});

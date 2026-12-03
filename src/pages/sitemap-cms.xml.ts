import type { APIRoute } from "astro";
import { getSeoPolicy } from "@/config/seo";
import { readSeoEnvironment } from "@/config/seo-env";
import { getContentRepository } from "@/services/content/repository";
import { listCmsPaths, renderSitemap } from "@/services/content/sitemap";

/** Complements Wix's `/sitemap.xml`, whose name is reserved by the hosting. */
export const GET: APIRoute = async ({ url }) => {
  const { siteOrigin } = getSeoPolicy(readSeoEnvironment(), url);
  const paths = await listCmsPaths(await getContentRepository());
  return new Response(renderSitemap(paths, siteOrigin ?? url.origin), {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
};

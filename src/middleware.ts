import { defineMiddleware } from "astro:middleware";
import { applySeoResponseHeaders, getSeoPolicy } from "@/config/seo";
import { readSeoEnvironment } from "@/config/seo-env";

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  const policy = getSeoPolicy(readSeoEnvironment(), context.url);

  applySeoResponseHeaders(response.headers, policy);
  return response;
});

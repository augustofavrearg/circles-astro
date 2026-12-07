import { describe, expect, it } from "vitest";
import {
  createHeadRewriter,
  parseWixSeoTagsMode,
  preferWixSeoTags,
  preferWixDescriptionAndImage,
  resolveSeoTags,
  shouldStripWixSeoTags,
  stripWixSeoTags,
} from "./wix-seo-tags";

const WIX_HEAD = `<head>
<title>Circles House Barcelona</title>
<meta name="description" content="CMS description">
<script id=site-consent-policy src=https://static.parastorage.com/x.js defer=defer></script>
<title wix-seo-tag="true">Locations | Circles Headless</title>
<link wix-seo-tag="true" rel="canonical" href="https://example.wix-site-host.com/locations/barcelona">
<meta wix-seo-tag="true" property="og:title" content="Locations | Circles Headless">
<meta wix-seo-tag="true" name="twitter:card" content="summary_large_image">
</head><body><p>wix-seo-tag stays in body text</p></body>`;

describe("parseWixSeoTagsMode", () => {
  it("defaults to keep for missing or unknown values", () => {
    expect(parseWixSeoTagsMode(undefined)).toBe("keep");
    expect(parseWixSeoTagsMode("")).toBe("keep");
    expect(parseWixSeoTagsMode("off")).toBe("keep");
    expect(parseWixSeoTagsMode(" Dynamic ")).toBe("dynamic");
    expect(parseWixSeoTagsMode("ALL")).toBe("all");
  });
});

describe("shouldStripWixSeoTags", () => {
  it("never strips in keep mode", () => {
    expect(shouldStripWixSeoTags("keep", "/locations/[city]", 200)).toBe(false);
    expect(shouldStripWixSeoTags("keep", "/team", 404)).toBe(false);
  });

  it("dynamic mode strips dynamic routes and 404s only", () => {
    expect(shouldStripWixSeoTags("dynamic", "/locations/[city]", 200)).toBe(true);
    expect(shouldStripWixSeoTags("dynamic", "/locations/[city]/spaces/[space]", 200)).toBe(true);
    expect(shouldStripWixSeoTags("dynamic", "/legal/[slug]", 200)).toBe(true);
    expect(shouldStripWixSeoTags("dynamic", "/team", 404)).toBe(true);
    expect(shouldStripWixSeoTags("dynamic", "/team", 200)).toBe(false);
    expect(shouldStripWixSeoTags("dynamic", "/", 200)).toBe(false);
    expect(shouldStripWixSeoTags("dynamic", "/posts/[slug]", 200)).toBe(true);
  });

  it("all mode strips every page", () => {
    expect(shouldStripWixSeoTags("all", "/team", 200)).toBe(true);
    expect(shouldStripWixSeoTags("all", "/", 200)).toBe(true);
    expect(shouldStripWixSeoTags("all", "/locations/[city]", 200)).toBe(true);
    expect(shouldStripWixSeoTags("all", "/posts/[slug]", 200)).toBe(true);
  });
});

describe("stripWixSeoTags", () => {
  it("removes only wix-seo-tag elements", () => {
    const head = WIX_HEAD.slice(0, WIX_HEAD.indexOf("</head>"));
    const result = stripWixSeoTags(head);
    expect(result).not.toContain("wix-seo-tag");
    expect(result).toContain("<title>Circles House Barcelona</title>");
    expect(result).toContain('content="CMS description"');
    expect(result).toContain("site-consent-policy");
  });

  it("removes structured data scripts marked by Wix", () => {
    expect(stripWixSeoTags('<script type="application/ld+json" wix-seo-tag="true">{"a":1}</script><meta charset="utf-8">'))
      .toBe('<meta charset="utf-8">');
  });
});

it("keeps the per-post tags of Wix Blog", () => {
  const post = '<title wix-seo-tags="true">Post</title><meta property="og:title" content="Post" wix-seo-tags="true"/>';
  expect(stripWixSeoTags(`${post}<title wix-seo-tag="true">Posts | Site</title>`)).toBe(post);
});

describe("preferWixSeoTags", () => {
  const own = '<title>Own</title><meta name="description" content="Own"><link rel="canonical" href="https://www.circles.house/team">';

  it("keeps our tags when Wix has none or they are empty", () => {
    expect(preferWixSeoTags(own)).toBe(own);
    const empty = `${own}<title wix-seo-tag="true"> </title><meta wix-seo-tag="true" name="description" content="">`;
    expect(preferWixSeoTags(empty)).toBe(empty);
  });

  it("uses the Wix title and description, and our canonical", () => {
    const wix = '<title wix-seo-tag="true">Wix</title><meta wix-seo-tag="true" name="description" content="Wix">';
    expect(preferWixSeoTags(`${own}${wix}<link wix-seo-tag="true" rel="canonical" href="https://host.example/team">`))
      .toBe(`<link rel="canonical" href="https://www.circles.house/team">${wix}`);
  });

  it.each(["wix-seo-tag", "wix-seo-tags"])("uses our social image only when Wix has none (%s)", (marker) => {
    const images = '<meta property="og:image" content="/own.jpg"><meta property="og:image:width" content="1200"><meta name="twitter:image" content="/own.jpg">';
    const wixTitle = '<meta property="og:title" content="Wix">'.replace("<meta", `<meta ${marker}="true"`);
    const wixImage = `<meta property="og:image" content="https://static.wixstatic.com/a.jpg" ${marker}="true"/>`;
    expect(preferWixDescriptionAndImage(images + wixTitle)).toBe(images + wixTitle);
    expect(preferWixDescriptionAndImage(images + wixTitle + wixImage)).toBe(wixTitle + wixImage);
  });

  it("uses our description in posts only when Wix has none", async () => {
    const own = '<meta name="description" content="Own">';
    const post = '<title wix-seo-tags="true">Post</title>';
    const wix = '<meta name="description" content="Wix" wix-seo-tags="true"/>';
    const render = (head: string) =>
      resolveSeoTags(new Response(`${head}</head>`, { headers: { "Content-Type": "text/html" } }), "dynamic", "/posts/[slug]").text();
    expect(await render(own + post)).toBe(`${own}${post}</head>`);
    expect(await render(own + post + wix)).toBe(`${post}${wix}</head>`);
  });

  it("keeps the Wix canonical when we have none", () => {
    const canonical = '<link wix-seo-tag="true" rel="canonical" href="https://host.example/team">';
    expect(preferWixSeoTags(canonical)).toBe(canonical);
  });
});

async function runStream(chunks: string[]): Promise<string> {
  const stream = new ReadableStream<string>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(chunk));
      controller.close();
    },
  }).pipeThrough(createHeadRewriter(stripWixSeoTags));
  let out = "";
  for await (const chunk of stream as unknown as AsyncIterable<string>) out += chunk;
  return out;
}

describe("createHeadRewriter", () => {
  it("handles tags split across chunks and leaves the body untouched", async () => {
    const chunks = [WIX_HEAD.slice(0, 200), WIX_HEAD.slice(200, 260), WIX_HEAD.slice(260)];
    const result = await runStream(chunks);
    expect(result).not.toContain('wix-seo-tag="true"');
    expect(result).toContain("<p>wix-seo-tag stays in body text</p>");
    expect(result.match(/<title/g)).toHaveLength(1);
  });
});

describe("resolveSeoTags", () => {
  it("rewrites HTML responses and preserves status and headers", async () => {
    const response = new Response(WIX_HEAD, { status: 404, headers: { "Content-Type": "text/html", "X-Test": "1" } });
    const result = resolveSeoTags(response, "dynamic", "/team");
    expect(result.status).toBe(404);
    expect(result.headers.get("X-Test")).toBe("1");
    expect(await result.text()).not.toContain('wix-seo-tag="true"');
  });

  it("does not touch non-HTML responses", () => {
    const response = new Response("{}", { headers: { "Content-Type": "application/json" } });
    expect(resolveSeoTags(response, "dynamic", "/team")).toBe(response);
  });

  it("does not touch any page in keep mode", () => {
    const response = new Response(WIX_HEAD, { headers: { "Content-Type": "text/html" } });
    expect(resolveSeoTags(response, "keep", "/locations/[city]")).toBe(response);
  });

  it("gives static pages the Wix title and dynamic pages their own", async () => {
    const page = (route: string) =>
      resolveSeoTags(new Response(WIX_HEAD, { headers: { "Content-Type": "text/html" } }), "dynamic", route).text();
    const [fixed, dynamic] = await Promise.all([page("/team"), page("/locations/[city]")]);
    expect(fixed.match(/<title[^>]*>[^<]*/g)).toEqual(['<title wix-seo-tag="true">Locations | Circles Headless']);
    expect(dynamic.match(/<title[^>]*>[^<]*/g)).toEqual(["<title>Circles House Barcelona"]);
  });
});

import { describe, expect, it } from "vitest";
import {
  createWixSeoTagStripper,
  parseWixSeoTagsMode,
  shouldStripWixSeoTags,
  stripWixSeoTags,
  stripWixSeoTagsFromResponse,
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

  it("dynamic mode strips CMS dynamic routes and 404s only", () => {
    expect(shouldStripWixSeoTags("dynamic", "/locations/[city]", 200)).toBe(true);
    expect(shouldStripWixSeoTags("dynamic", "/locations/[city]/rooms/[room]", 200)).toBe(true);
    expect(shouldStripWixSeoTags("dynamic", "/legal/[slug]", 200)).toBe(true);
    expect(shouldStripWixSeoTags("dynamic", "/team", 404)).toBe(true);
    expect(shouldStripWixSeoTags("dynamic", "/team", 200)).toBe(false);
    expect(shouldStripWixSeoTags("dynamic", "/", 200)).toBe(false);
    expect(shouldStripWixSeoTags("dynamic", "/posts/[slug]", 200)).toBe(false);
  });

  it("all mode strips every page except Wix Blog posts", () => {
    expect(shouldStripWixSeoTags("all", "/team", 200)).toBe(true);
    expect(shouldStripWixSeoTags("all", "/", 200)).toBe(true);
    expect(shouldStripWixSeoTags("all", "/locations/[city]", 200)).toBe(true);
    expect(shouldStripWixSeoTags("all", "/posts/[slug]", 200)).toBe(false);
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

async function runStream(chunks: string[]): Promise<string> {
  const stream = new ReadableStream<string>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(chunk));
      controller.close();
    },
  }).pipeThrough(createWixSeoTagStripper());
  let out = "";
  for await (const chunk of stream as unknown as AsyncIterable<string>) out += chunk;
  return out;
}

describe("createWixSeoTagStripper", () => {
  it("handles tags split across chunks and leaves the body untouched", async () => {
    const chunks = [WIX_HEAD.slice(0, 200), WIX_HEAD.slice(200, 260), WIX_HEAD.slice(260)];
    const result = await runStream(chunks);
    expect(result).not.toContain('wix-seo-tag="true"');
    expect(result).toContain("<p>wix-seo-tag stays in body text</p>");
    expect(result.match(/<title/g)).toHaveLength(1);
  });
});

describe("stripWixSeoTagsFromResponse", () => {
  it("rewrites HTML responses and preserves status and headers", async () => {
    const response = new Response(WIX_HEAD, { status: 404, headers: { "Content-Type": "text/html", "X-Test": "1" } });
    const result = stripWixSeoTagsFromResponse(response);
    expect(result.status).toBe(404);
    expect(result.headers.get("X-Test")).toBe("1");
    expect(await result.text()).not.toContain('wix-seo-tag="true"');
  });

  it("does not touch non-HTML responses", () => {
    const response = new Response("{}", { headers: { "Content-Type": "application/json" } });
    expect(stripWixSeoTagsFromResponse(response)).toBe(response);
  });
});

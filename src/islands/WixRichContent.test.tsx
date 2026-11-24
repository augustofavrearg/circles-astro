import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { WixRichContent } from "./WixRichContent";

const content = {
  nodes: [
    {
      type: "IMAGE",
      id: "image-1",
      nodes: [],
      imageData: {
        containerData: { width: { size: "CONTENT" }, alignment: "CENTER" },
        image: { src: { id: "db3e41_example~mv2.jpg" }, width: 2400, height: 1600 },
        altText: "Barcelona at sunset",
      },
    },
  ],
};

describe("WixRichContent", () => {
  it("renders post images at full quality on the server, not as blurred placeholders", () => {
    const html = renderToString(<WixRichContent content={content} baseUrl="https://example.com" />);
    const sources = [...html.matchAll(/src="([^"]+db3e41_example[^"]+)"/g)].map((match) => match[1] ?? "");

    expect(sources.length).toBeGreaterThan(0);
    expect(sources.some((src) => /blur_/.test(src))).toBe(false);
  });
});

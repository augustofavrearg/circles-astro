import { describe, expect, it } from "vitest";
import { buildSocialTags, DEFAULT_SOCIAL_IMAGE, onlySocialImageTags } from "./social-tags";

const origin = "https://www.circles.house";
const read = (tags: ReturnType<typeof buildSocialTags>) =>
  Object.fromEntries(tags.map((tag) => ["property" in tag ? tag.property : tag.name, tag.content]));

describe("social tags", () => {
  it("describes the page with its own title, description and cropped Wix image", () => {
    const tags = read(buildSocialTags({
      title: "Barcelona",
      description: "A house",
      image: "https://static.wixstatic.com/media/house~mv2.png",
      canonicalUrl: `${origin}/locations/barcelona`,
      origin,
    }));
    expect(tags).toMatchObject({
      "og:title": "Barcelona",
      "og:description": "A house",
      "og:url": `${origin}/locations/barcelona`,
      "og:image": "https://static.wixstatic.com/media/house~mv2.png/v1/fill/w_1200,h_630,al_c,q_85/social.jpg",
      "og:image:width": "1200",
      "twitter:card": "summary_large_image",
      "twitter:title": "Barcelona",
    });
    expect(tags["twitter:image"]).toBe(tags["og:image"]);
  });

  it("can be reduced to the image, for static pages whose other tags come from Wix", () => {
    expect(Object.keys(read(onlySocialImageTags(buildSocialTags({ title: "Team", origin })))))
      .toEqual(["og:image", "og:image:width", "og:image:height", "twitter:image"]);
  });

  it("falls back to the default image with an absolute URL", () => {
    for (const image of [undefined, "", " "]) {
      const tags = read(buildSocialTags({ title: "Privacy", image, origin }));
      expect(tags["og:image"]).toBe(`${origin}${DEFAULT_SOCIAL_IMAGE}`);
      expect(tags["og:image:height"]).toBe("630");
    }
  });

  it("omits what it does not know", () => {
    const tags = read(buildSocialTags({ title: "Event", description: "", image: "/images/event.jpg", origin }));
    expect(tags["og:image"]).toBe(`${origin}/images/event.jpg`);
    for (const key of ["og:description", "twitter:description", "og:url", "og:image:width"]) expect(tags).not.toHaveProperty(key);
  });
});

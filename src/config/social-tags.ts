import { wixSocialImageUrl } from "../lib/wix-image";

/** Shared when a page has no image of its own (e.g. legal pages). */
export const DEFAULT_SOCIAL_IMAGE = "/images/shared/social/default.jpg";
const IMAGE_SIZE = { width: "1200", height: "630" };

export type SocialTag = { property: string; content: string } | { name: string; content: string };

type SocialTagsInput = {
  title: string;
  description?: string;
  /** Wix media URL or site path; falls back to the default image. */
  image?: string;
  canonicalUrl?: string;
  /** Makes site paths absolute: link previews ignore relative image URLs. */
  origin: string;
};

/** Wix writes the other social tags of static pages and blog posts, but often no image. */
export function onlySocialImageTags(tags: SocialTag[]): SocialTag[] {
  return tags.filter((tag) => "property" in tag ? tag.property.startsWith("og:image") : tag.name === "twitter:image");
}

/** Open Graph and Twitter tags for the pages whose SEO the CMS owns. */
export function buildSocialTags({ title, description, image, canonicalUrl, origin }: SocialTagsInput): SocialTag[] {
  const source = image?.trim() || DEFAULT_SOCIAL_IMAGE;
  const wixImage = wixSocialImageUrl(source);
  const imageUrl = wixImage ?? new URL(source, origin).toString();
  // Only Wix crops and the default image have a known size.
  const sized = Boolean(wixImage) || source === DEFAULT_SOCIAL_IMAGE;

  return [
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "Circles House" },
    { property: "og:title", content: title },
    ...(description ? [{ property: "og:description", content: description }] : []),
    ...(canonicalUrl ? [{ property: "og:url", content: canonicalUrl }] : []),
    { property: "og:image", content: imageUrl },
    ...(sized
      ? [
          { property: "og:image:width", content: IMAGE_SIZE.width },
          { property: "og:image:height", content: IMAGE_SIZE.height },
        ]
      : []),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    ...(description ? [{ name: "twitter:description", content: description }] : []),
    { name: "twitter:image", content: imageUrl },
  ];
}

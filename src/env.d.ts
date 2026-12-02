/// <reference types="astro/client" />

/** Short commit id of the build, injected by Vite `define`. */
declare const __CIRCLES_BUILD__: string;

interface ImportMetaEnv {
  readonly CONTENT_SOURCE?: "fixtures" | "wix";
  readonly CLOUDBEDS_ALLOWED_ORIGIN?: string;
  /** "true" exposes event programs in the frontend (planned for 2027). */
  readonly FEATURE_EVENT_PROGRAMS?: string;
  readonly FEATURE_MEMBERSHIPS?: string;
  readonly FEATURE_COMING_SOON_LOCATION_PAGES?: string;
  readonly PUBLIC_GOOGLE_MAPS_EMBED_API_KEY?: string;
  readonly SEO_ALLOW_INDEXING?: "true" | "false";
  readonly SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

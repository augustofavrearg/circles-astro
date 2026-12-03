/**
 * Product feature flags. A disabled feature keeps its code, CMS model and data untouched;
 * only the public frontend stops exposing it.
 */
export type FeatureFlags = {
  /**
   * Event programs (e.g. "Founders Month"): `/programs/*` pages, the program filter on `/events`,
   * program links in navigation and program labels on events. Planned for 2027; enable with
   * `FEATURE_EVENT_PROGRAMS=true`.
   */
  eventPrograms: boolean;
  /**
   * Paid memberships. Until launch the Home "Become a Member" section and `/memberships` show
   * "Coming soon" and their buttons join the waiting list instead; enable with `FEATURE_MEMBERSHIPS=true`.
   */
  memberships: boolean;
  /**
   * Public pages of Coming soon locations: `/locations/:city` with its rooms, spaces and stays, and
   * `/coworking/:city`. While disabled they return 404; a location's pages open as soon as its CMS
   * `status` is `open`. Enable with `FEATURE_COMING_SOON_LOCATION_PAGES=true`.
   */
  comingSoonLocationPages: boolean;
};

export function readFeatureFlags(env: Record<string, string | boolean | undefined>): FeatureFlags {
  return {
    eventPrograms: env.FEATURE_EVENT_PROGRAMS === "true",
    memberships: env.FEATURE_MEMBERSHIPS === "true",
    comingSoonLocationPages: env.FEATURE_COMING_SOON_LOCATION_PAGES === "true",
  };
}

export const features: FeatureFlags = readFeatureFlags(import.meta.env);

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
   * Paid memberships. Until launch the Home "Become a Member" section shows "Coming soon" and its
   * button joins the waiting list instead; enable with `FEATURE_MEMBERSHIPS=true`.
   */
  memberships: boolean;
};

export function readFeatureFlags(env: Record<string, string | boolean | undefined>): FeatureFlags {
  return {
    eventPrograms: env.FEATURE_EVENT_PROGRAMS === "true",
    memberships: env.FEATURE_MEMBERSHIPS === "true",
  };
}

export const features: FeatureFlags = readFeatureFlags(import.meta.env);

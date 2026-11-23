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
};

export function readFeatureFlags(env: Record<string, string | boolean | undefined>): FeatureFlags {
  return { eventPrograms: env.FEATURE_EVENT_PROGRAMS === "true" };
}

export const features: FeatureFlags = readFeatureFlags(import.meta.env);

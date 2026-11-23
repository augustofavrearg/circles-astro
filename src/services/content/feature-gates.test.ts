import { describe, expect, it } from "vitest";
import type { ContentRepository, EventSummary } from "@/domain/content";
import { readFeatureFlags } from "../../config/features";
import { siteNavigation } from "../../config/navigation";
import { withFeatureGates, withoutProgramNavigation } from "./feature-gates";

const event = {
  slug: "jam",
  title: "Jam",
  city: "barcelona",
  program: { slug: "founders-month", name: "Founders Month" },
} as EventSummary;

const base = {
  getSiteSettings: async () => ({ navigation: siteNavigation }),
  getHomePage: async () => ({ happeningNow: { events: [{ title: "Jam", detail: event }] } }),
  getProgramPage: async () => ({ slug: "founders-month" }),
  getPrograms: async () => [{ slug: "founders-month", name: "Founders Month" }],
  getEvents: async (filters?: { programs?: string[] }) => (filters?.programs ? [] : [event]),
  getEvent: async () => event,
} as unknown as ContentRepository;

const hrefs = (items: readonly { status: string; href?: string; children?: readonly unknown[] }[]): string[] =>
  items.flatMap((item) => [
    ...(item.href ? [item.href] : []),
    ...hrefs((item.children ?? []) as never),
  ]);

describe("event programs feature flag", () => {
  it("is disabled unless FEATURE_EVENT_PROGRAMS is exactly true", () => {
    expect(readFeatureFlags({}).eventPrograms).toBe(false);
    expect(readFeatureFlags({ FEATURE_EVENT_PROGRAMS: "false" }).eventPrograms).toBe(false);
    expect(readFeatureFlags({ FEATURE_EVENT_PROGRAMS: "true" }).eventPrograms).toBe(true);
  });

  it("removes program links from every navigation area", () => {
    expect(hrefs(siteNavigation.header.primary).some((href) => href.startsWith("/programs/"))).toBe(true);
    const navigation = withoutProgramNavigation(siteNavigation);
    expect(hrefs([...navigation.header.primary, ...navigation.footer.main]).some((href) => href.startsWith("/programs/"))).toBe(false);
    expect(hrefs(navigation.header.primary)).toContain("/events");
  });

  it("hides programs from the frontend while disabled", async () => {
    const gated = withFeatureGates(base, { eventPrograms: false });

    expect(await gated.getProgramPage("founders-month")).toBeUndefined();
    expect(await gated.getPrograms()).toEqual([]);
    expect((await gated.getEvents({ programs: ["founders-month"] })).map((item) => item.program)).toEqual([undefined]);
    expect((await gated.getEvent("jam"))?.program).toBeUndefined();
    expect((await gated.getHomePage()).happeningNow.events[0]?.detail?.program).toBeUndefined();
    const settings = await gated.getSiteSettings();
    expect(hrefs(settings.navigation!.header.primary).some((href) => href.startsWith("/programs/"))).toBe(false);
  });

  it("leaves the repository untouched when enabled", () => {
    expect(withFeatureGates(base, { eventPrograms: true })).toBe(base);
  });
});

import type { ContentRepository, EventSummary, Link, SiteSettings } from "@/domain/content";
import type { NavigationItem, SiteNavigation } from "@/domain/navigation";
import type { FeatureFlags } from "@/config/features";
import { routes, siteNavigation } from "../../config/navigation";
import { whatsappLinks } from "../../lib/whatsapp";

const PROGRAMS_PREFIX = routes.program("");

function isProgramLink(item: NavigationItem): boolean {
  return item.status === "link" && item.href.startsWith(PROGRAMS_PREFIX);
}

function withoutProgramLinks(items: readonly NavigationItem[]): NavigationItem[] {
  return items
    .filter((item) => !isProgramLink(item))
    .map((item) => item.status === "link" && item.children
      ? { ...item, children: withoutProgramLinks(item.children) }
      : item);
}

export function withoutProgramNavigation(navigation: SiteNavigation): SiteNavigation {
  return {
    header: {
      ...navigation.header,
      locations: withoutProgramLinks(navigation.header.locations),
      primary: withoutProgramLinks(navigation.header.primary),
    },
    footer: {
      main: withoutProgramLinks(navigation.footer.main),
      extras: withoutProgramLinks(navigation.footer.extras),
      legal: withoutProgramLinks(navigation.footer.legal),
    },
  };
}

export function withoutEventProgram<T extends EventSummary>(event: T): T {
  if (!event.program) return event;
  const { program: _program, ...rest } = event;
  return rest as T;
}

/** Until memberships launch, the Home invitation and `/memberships` show "Coming soon" and join the waiting list. */
export const membershipWaitlistCta: Link = { label: "Join the waiting list", href: whatsappLinks.membershipWaitlist };

/**
 * Hides disabled features from every page by gating the repository the frontend reads.
 * The underlying repository (and the CMS data) still supports them.
 */
export function withFeatureGates(repository: ContentRepository, flags: FeatureFlags): ContentRepository {
  let gated = repository;
  if (!flags.eventPrograms) gated = withoutEventPrograms(gated);
  if (!flags.memberships) gated = withMembershipWaitlist(gated);
  if (!flags.comingSoonLocationPages) gated = withoutComingSoonLocationPages(gated);
  return gated;
}

function withMembershipWaitlist(repository: ContentRepository): ContentRepository {
  return {
    ...repository,
    async getHomePage() {
      const page = await repository.getHomePage();
      return { ...page, memberships: { ...page.memberships, comingSoon: true, cta: membershipWaitlistCta } };
    },
    async getMembershipsPage() {
      const page = await repository.getMembershipsPage();
      return {
        ...page,
        intro: { ...page.intro, comingSoon: true, cta: membershipWaitlistCta },
        band: { ...page.band, primaryCta: membershipWaitlistCta },
      };
    },
  };
}

function withoutEventPrograms(repository: ContentRepository): ContentRepository {
  return {
    ...repository,
    async getSiteSettings(): Promise<SiteSettings> {
      const settings = await repository.getSiteSettings();
      // Always return navigation so the layout never falls back to the ungated static menu.
      return { ...settings, navigation: withoutProgramNavigation(settings.navigation ?? siteNavigation) };
    },
    async getHomePage() {
      const page = await repository.getHomePage();
      return {
        ...page,
        happeningNow: {
          ...page.happeningNow,
          events: page.happeningNow.events.map((event) =>
            event.detail ? { ...event, detail: withoutEventProgram(event.detail) } : event),
        },
      };
    },
    async getProgramPage() {
      return undefined;
    },
    async getPrograms() {
      return [];
    },
    async getEvents(filters) {
      const events = await repository.getEvents(filters && { ...filters, programs: undefined });
      return events.map(withoutEventProgram);
    },
    async getEvent(slug) {
      const event = await repository.getEvent(slug);
      return event && withoutEventProgram(event);
    },
  };
}

/** Coming soon houses keep their CMS content, but their own pages answer 404 until they open. */
function withoutComingSoonLocationPages(repository: ContentRepository): ContentRepository {
  const isComingSoon = async (city: string) => {
    const slug = city.toLowerCase();
    return (await repository.getSearchLocations()).some((location) => location.slug === slug && location.comingSoon);
  };
  return {
    ...repository,
    async getLocationPage(slug) {
      return (await isComingSoon(slug)) ? undefined : repository.getLocationPage(slug);
    },
    async getLocationSpace(location, space) {
      return (await isComingSoon(location)) ? undefined : repository.getLocationSpace(location, space);
    },
    async getRoom(location, room) {
      return (await isComingSoon(location)) ? undefined : repository.getRoom(location, room);
    },
    async getCoworkingPage(city) {
      return (await isComingSoon(city)) ? undefined : repository.getCoworkingPage(city);
    },
    async getStayCampaign(location, period) {
      return (await isComingSoon(location)) ? undefined : repository.getStayCampaign(location, period);
    },
  };
}

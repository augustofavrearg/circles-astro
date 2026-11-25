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

/** Until memberships launch, the Home invitation is a "Coming soon" card that joins the waiting list. */
export const membershipWaitlistCta: Link = { label: "Join the waiting list", href: whatsappLinks.membershipWaitlist };

/**
 * Hides disabled features from every page by gating the repository the frontend reads.
 * The underlying repository (and the CMS data) still supports them.
 */
export function withFeatureGates(repository: ContentRepository, flags: FeatureFlags): ContentRepository {
  let gated = repository;
  if (!flags.eventPrograms) gated = withoutEventPrograms(gated);
  if (!flags.memberships) gated = withMembershipWaitlist(gated);
  return gated;
}

function withMembershipWaitlist(repository: ContentRepository): ContentRepository {
  return {
    ...repository,
    async getHomePage() {
      const page = await repository.getHomePage();
      return { ...page, memberships: { ...page.memberships, comingSoon: true, cta: membershipWaitlistCta } };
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

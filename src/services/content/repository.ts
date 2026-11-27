import type { ContentRepository } from "@/domain/content";
import { features } from "../../config/features";
import { isPastEvent } from "../../domain/event-time";
import { withFeatureGates } from "./feature-gates";
import {
  ambassadorsPageFixture,
  coworkingPagesFixture,
  dealsFixture,
  dealsPageFixture,
  eventsFixture,
  eventsPageFixture,
  forInvestorsPageFixture,
  homePageFixture,
  lifePageFixture,
  locationPagesFixture,
  locationSpacesFixture,
  membershipsPageFixture,
  partnershipsPageFixture,
  programPagesFixture,
  programsFixture,
  roomsFixture,
  roomsPageFixture,
  siteSettingsFixture,
  stayCampaignsFixture,
  teamMembersFixture,
  teamPageFixture,
  whatIsCirclesPageFixture,
} from "./fixtures";

const isComingSoonFixtureLocation = (slug: string) =>
  homePageFixture.searchLocations.some((location) => location.slug === slug && location.comingSoon);

export const fixtureRepository: ContentRepository = {
  async getSiteSettings() {
    return siteSettingsFixture;
  },
  async getHomePage() {
    return homePageFixture;
  },
  async getRoomsPage() {
    return roomsPageFixture;
  },
  async getSearchLocations() {
    return homePageFixture.searchLocations;
  },
  async getAmbassadorsPage() {
    return ambassadorsPageFixture;
  },
  async getPartnershipsPage() {
    return partnershipsPageFixture;
  },
  async getForInvestorsPage() {
    return forInvestorsPageFixture;
  },
  async getTeamPage() {
    return teamPageFixture;
  },
  async getTeamMembers() {
    return teamMembersFixture;
  },
  async getWhatIsCirclesPage() {
    return whatIsCirclesPageFixture;
  },
  async getMembershipsPage() {
    return membershipsPageFixture;
  },
  async getLifePage() {
    return lifePageFixture;
  },
  async getLocationPage(slug: string) {
    const page = locationPagesFixture.find((item) => item.slug === slug);
    return page && { ...page, comingSoon: isComingSoonFixtureLocation(slug) };
  },
  async getLocationSpaces(location: string) {
    return locationSpacesFixture.filter((space) => space.location.slug === location);
  },
  async getLocationSpace(location: string, space: string) {
    return locationSpacesFixture.find((item) => item.location.slug === location && item.routeSlug === space);
  },
  async getCoworkingPage(city: string) {
    const page = coworkingPagesFixture.find((item) => item.city === city);
    return page && { ...page, comingSoon: isComingSoonFixtureLocation(city) };
  },
  async getMonthPage(slug: string) {
    return stayCampaignsFixture.find((campaign) => campaign.legacyRouteParam === slug)?.page;
  },
  async getStayCampaign(location: string, period: string) {
    return stayCampaignsFixture.find((campaign) => campaign.location.slug === location && campaign.period === period);
  },
  async getStayCampaignByLegacySlug(slug: string) {
    return stayCampaignsFixture.find((campaign) => campaign.legacyRouteParam === slug);
  },
  async getProgramPage(slug: string) {
    return programPagesFixture.find((page) => page.slug === slug);
  },
  async getPrograms() {
    return programsFixture;
  },
  async getDeals() {
    return dealsFixture;
  },
  async getDealsPage() {
    return dealsPageFixture;
  },
  async getPartners() {
    return partnershipsPageFixture.partners.items;
  },
  async getEventsPage() {
    return { ...eventsPageFixture, cities: eventsPageFixture.cities.filter((city) => !isComingSoonFixtureLocation(city.slug)) };
  },
  async getEvents(filters = {}) {
    const programEvents = programPagesFixture.flatMap((program) => program.events);
    const events = [...new Map([...eventsFixture, ...programEvents].map((event) => [event.slug, event])).values()];
    return events.filter((event) => {
      // Coming soon houses keep their events hidden until they open, as in the Wix repository.
      if (isComingSoonFixtureLocation(event.city)) return false;
      // Ended events are left out unless asked for, as in the Wix repository.
      if (!filters.includePast && isPastEvent(event)) return false;
      if (filters.locations?.length && !filters.locations.includes(event.city)) return false;
      if (filters.programs?.length && (!event.program || !filters.programs.includes(event.program.slug))) return false;
      if (filters.month && event.monthKey !== filters.month) return false;
      return true;
    });
  },
  async getEvent(slug: string) {
    // An event page stays reachable after the event, as in the Wix repository.
    return (await this.getEvents({ includePast: true })).find((event) => event.slug === slug);
  },
  async getRooms(location?: string) {
    return location ? roomsFixture.filter((room) => room.locationId === location) : roomsFixture;
  },
  async getRoom(location: string, room: string) {
    const match = roomsFixture.find((candidate) =>
      candidate.locationId === location && candidate.id === room && candidate.discoverable);
    if (!match?.href) return undefined;
    return {
      ...match,
      discoverable: true,
      href: match.href,
      gallery: match.gallery ?? [],
      seo: {
        title: `${match.name} · ${match.locationName} · Circles House`,
        description: match.description ?? `Explore ${match.name} at ${match.locationName}.`,
      },
    };
  },
  async getPostsPage(page = 1, pageSize = 18, category) {
    const allItems = homePageFixture.news.items.map((item) => ({
      ...item,
      slug: item.href.split("/").filter(Boolean).at(-1) ?? "news",
      href: `/posts/${item.href.split("/").filter(Boolean).at(-1) ?? "news"}`,
      body: [{ type: "paragraph" as const, text: item.excerpt }],
      seo: { title: item.title, description: item.excerpt },
    }));
    const safePage = Math.max(1, Math.floor(page));
    const safePageSize = Math.max(1, Math.floor(pageSize));
    const categories = [...new Set(allItems.map((item) => item.category))]
      .map((label) => ({
        label,
        slug: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        postCount: allItems.filter((item) => item.category === label).length,
      }))
      .sort((left, right) => left.label.localeCompare(right.label));
    const activeCategory = category ? categories.find((item) => item.slug === category) : undefined;
    const filteredItems = activeCategory
      ? allItems.filter((item) => item.category === activeCategory.label)
      : category
        ? []
        : allItems;
    const total = filteredItems.length;
    return {
      items: filteredItems.slice((safePage - 1) * safePageSize, safePage * safePageSize),
      categories,
      ...(activeCategory ? { activeCategory } : {}),
      page: safePage,
      pageSize: safePageSize,
      total,
      pageCount: Math.max(1, Math.ceil(total / safePageSize)),
    };
  },
  async getPost(slug: string) {
    return (await this.getPostsPage(1, 100)).items.find((article) => article.slug === slug);
  },
  async getLegalPage() {
    return undefined;
  },
};

let repositoryPromise: Promise<ContentRepository> | undefined;

export async function getContentRepository(): Promise<ContentRepository> {
  return withFeatureGates(await getBaseRepository(), features);
}

async function getBaseRepository(): Promise<ContentRepository> {
  if (import.meta.env.CONTENT_SOURCE === "wix") {
    repositoryPromise ??= import("./wix-cms").then(({ wixCmsRepository }) => wixCmsRepository);
    return repositoryPromise;
  }

  if (import.meta.env.SEO_ALLOW_INDEXING === "true") {
    throw new Error("CONTENT_SOURCE=wix is required when SEO_ALLOW_INDEXING=true; fixture content cannot be published as production content.");
  }

  return fixtureRepository;
}

import type { ContentRepository } from "../../domain/content";
import { routes } from "../../config/navigation";

/**
 * Paths of every public page built from the CMS. Wix's own `/sitemap.xml` only
 * knows static pages and blog posts, so those are left out here.
 *
 * Coming soon houses and spaces, past events and past stays are not listed.
 * CHPages `noIndex` is ignored on purpose: the seed left it on for every page.
 */
export async function listCmsPaths(repository: ContentRepository, now = new Date()): Promise<string[]> {
  const [locations, events, programs] = await Promise.all([
    repository.getSearchLocations(),
    repository.getEvents(),
    repository.getPrograms(),
  ]);
  const open = locations.filter((location) => !location.comingSoon);
  const openSlugs = new Set(open.map((location) => location.slug));
  const locationPaths = await Promise.all(open.map(({ slug }) => listLocationPaths(repository, slug, now)));
  const legalPaths = await Promise.all(Object.values(routes.legal).map(async (path) =>
    (await repository.getLegalPage(path.split("/").at(-1)!)) ? [path] : []));

  return [...new Set([
    ...locationPaths.flat(),
    ...events.filter((event) => openSlugs.has(event.city)).map((event) => routes.event(event.slug)),
    ...programs.map((program) => routes.program(program.slug)),
    ...legalPaths.flat(),
  ])];
}

async function listLocationPaths(repository: ContentRepository, slug: string, now: Date): Promise<string[]> {
  const [page, coworking, rooms, spaces, stays] = await Promise.all([
    repository.getLocationPage(slug),
    repository.getCoworkingPage(slug),
    repository.getRooms(slug),
    repository.getLocationSpaces(slug),
    repository.getStayPeriods(slug),
  ]);
  const currentMonth = now.toISOString().slice(0, 7);
  return [
    ...(page ? [routes.location(slug)] : []),
    ...(coworking ? [routes.coworking(slug)] : []),
    routes.cityRooms(slug),
    ...rooms.filter((room) => room.discoverable && room.href).map((room) => routes.locationRoom(slug, room.id)),
    ...spaces.filter((space) => space.status !== "comingSoon").map((space) => routes.locationSpace(slug, space.routeSlug)),
    ...stays.filter((period) => period >= currentMonth).map((period) => routes.stayCampaign(slug, period)),
  ];
}

export function renderSitemap(paths: readonly string[], origin: string): string {
  const urls = paths.map((path) =>
    `  <url><loc>${new URL(path, origin).href.replaceAll("&", "&amp;").replaceAll("'", "&apos;")}</loc></url>\n`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("")}</urlset>\n`;
}

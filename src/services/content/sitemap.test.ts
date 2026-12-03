import { describe, expect, it } from "vitest";
import type { ContentRepository } from "../../domain/content";
import { readFeatureFlags } from "../../config/features";
import { withFeatureGates } from "./feature-gates";
import { fixtureRepository } from "./repository";
import { listCmsPaths, renderSitemap } from "./sitemap";

const now = new Date("2026-12-03T12:00:00Z");
const repository = {
  getSearchLocations: async () => [
    { slug: "barcelona", name: "Barcelona", city: "Barcelona" },
    { slug: "andorra", name: "Andorra", city: "Andorra", comingSoon: true },
  ],
  getLocationPage: async (slug: string) => ({ slug }),
  getCoworkingPage: async (city: string) => ({ city }),
  getRooms: async () => [
    { id: "king-studio", discoverable: true, href: "/locations/barcelona/rooms/king-studio" },
    { id: "queen-room", discoverable: false },
  ],
  getLocationSpaces: async () => [
    { routeSlug: "kitchen", status: "active" },
    { routeSlug: "spa", status: "comingSoon" },
  ],
  getStayPeriods: async () => ["2026-11", "2026-12", "2027-06"],
  getEvents: async () => [{ slug: "movie-night", city: "barcelona" }, { slug: "breakfast", city: "andorra" }],
  getPrograms: async () => [{ slug: "founders-month" }],
  getLegalPage: async (slug: string) => (slug === "terms" ? undefined : { slug }),
} as unknown as ContentRepository;

describe("CMS sitemap", () => {
  it("lists only published pages of open houses, without past or coming soon content", async () => {
    expect(await listCmsPaths(withFeatureGates(repository, readFeatureFlags({})), now)).toEqual([
      "/locations/barcelona",
      "/coworking/barcelona",
      "/rooms/barcelona",
      "/locations/barcelona/rooms/king-studio",
      "/locations/barcelona/spaces/kitchen",
      "/locations/barcelona/stays/2026-12",
      "/locations/barcelona/stays/2027-06",
      "/events/movie-night",
      "/legal/cookies",
      "/legal/notice",
      "/legal/privacy",
    ]);
  });

  it("adds programs once the feature is enabled, and skips houses without a coworking page", async () => {
    const paths = await listCmsPaths({ ...repository, getCoworkingPage: async () => undefined }, now);
    expect(paths).toContain("/programs/founders-month");
    expect(paths).not.toContain("/coworking/barcelona");
  });

  it("works with the fixture repository", async () => {
    const paths = await listCmsPaths(fixtureRepository, now);
    expect(paths).toContain("/locations/barcelona/stays/2027-06");
    expect(paths.some((path) => path.includes("andorra"))).toBe(false);
  });

  it("renders absolute, escaped URLs", () => {
    const xml = renderSitemap(["/events/rock-&-roll", "/events/café"], "https://www.circles.house");
    expect(xml).toContain("<loc>https://www.circles.house/events/rock-&amp;-roll</loc>");
    expect(xml).toContain("<loc>https://www.circles.house/events/caf%C3%A9</loc>");
  });
});

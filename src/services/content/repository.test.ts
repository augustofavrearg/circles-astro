import { describe, expect, it } from "vitest";
import { fixtureRepository } from "./repository";

describe("event discovery repository contract", () => {
  it("uses OR within a filter dimension and AND across dimensions", async () => {
    const events = await fixtureRepository.getEvents({
      locations: ["barcelona", "andorra"],
      programs: ["founders-month"],
      month: "2027-06",
    });

    expect(events).toHaveLength(3);
    expect(events.every((event) => event.city === "barcelona")).toBe(true);
    expect(events.every((event) => event.program?.slug === "founders-month")).toBe(true);
    expect(events.every((event) => event.monthKey === "2027-06")).toBe(true);

    await expect(fixtureRepository.getEvents({
      locations: ["andorra"],
      programs: ["founders-month"],
    })).resolves.toEqual([]);
  });

  it("resolves canonical events and location-period stay campaigns independently", async () => {
    await expect(fixtureRepository.getEvent("movie-night-2027-06")).resolves.toMatchObject({
      city: "barcelona",
      program: { slug: "founders-month" },
    });
    await expect(fixtureRepository.getStayCampaign("barcelona", "2027-06")).resolves.toMatchObject({
      campaignKey: "barcelona-2027-06",
      legacyRouteParam: "june",
    });
    await expect(fixtureRepository.getStayCampaignByLegacySlug("june")).resolves.toMatchObject({
      period: "2027-06",
    });
    await expect(fixtureRepository.getMonthPage("june")).resolves.toMatchObject({
      slug: "june",
      seo: { title: "June at Circles House Barcelona · Circles House" },
    });
  });

  it("exposes only discoverable spaces within their location", async () => {
    await expect(fixtureRepository.getLocationSpaces("barcelona")).resolves.toMatchObject([
      { routeSlug: "kitchen", location: { slug: "barcelona" } },
      { routeSlug: "rooftop", location: { slug: "barcelona" } },
    ]);
    await expect(fixtureRepository.getLocationSpace("barcelona", "kitchen")).resolves.toMatchObject({
      slug: "barcelona-kitchen",
      gallery: expect.arrayContaining([expect.stringContaining("db3e41_04874786")]),
    });
    await expect(fixtureRepository.getLocationSpaces("andorra")).resolves.toHaveLength(2);
    await expect(fixtureRepository.getLocationSpace("andorra", "restaurant")).resolves.toMatchObject({
      slug: "andorra-restaurant",
      status: "comingSoon",
    });
    await expect(fixtureRepository.getLocationSpace("barcelona", "booths")).resolves.toBeUndefined();
  });

  it("keeps coliving-only spaces out of the coworking catalog", async () => {
    const page = await fixtureRepository.getCoworkingPage("barcelona");
    expect(page?.spaces.items.map(({ title }) => title)).not.toContain("Kitchen");
    expect(page?.spaces.items.map(({ title }) => title)).toEqual(expect.arrayContaining(["Coworking", "Social club", "Gym", "Booths"]));
  });

  it("shows the complete Barcelona coliving catalog on Life at Circles", async () => {
    const page = await fixtureRepository.getLifePage();
    expect(page.spaces.eyebrow).toBe("Spaces");
    expect(page.spaces.items.map(({ title }) => title)).toEqual([
      "Kitchen",
      "Coworking",
      "Social club",
      "Living room",
      "Gym",
      "Booths",
      "Rooftop",
    ]);
  });

  it("resolves only rooms opted into location-scoped detail routing", async () => {
    await expect(fixtureRepository.getRoom("barcelona", "king-studio-terrace-sea-view")).resolves.toMatchObject({
      discoverable: true,
      href: "/locations/barcelona/rooms/king-studio-terrace-sea-view",
      locationId: "barcelona",
    });
    await expect(fixtureRepository.getRoom("barcelona", "king-studio")).resolves.toBeUndefined();
    await expect(fixtureRepository.getRoom("andorra", "king-studio-terrace-sea-view")).resolves.toBeUndefined();
  });

  it("filters the posts archive by a stable category slug", async () => {
    await expect(fixtureRepository.getPostsPage(1, 18, "news")).resolves.toMatchObject({
      activeCategory: { slug: "news", label: "News" },
      total: 1,
      items: [{ category: "News" }],
    });
    const missingCategory = await fixtureRepository.getPostsPage(1, 18, "missing");
    expect(missingCategory).toMatchObject({
      total: 0,
      items: [],
    });
    expect(missingCategory).not.toHaveProperty("activeCategory");
  });
});

describe("Past events", () => {
  it("are left out of listings unless asked for, and keep their page", async () => {
    const slug = "community-dinner-2026-10";
    expect((await fixtureRepository.getEvents()).some((event) => event.slug === slug)).toBe(false);
    expect((await fixtureRepository.getEvents({ includePast: true })).some((event) => event.slug === slug)).toBe(true);
    expect((await fixtureRepository.getEvent(slug))?.slug).toBe(slug);
  });
});

describe("Coming soon locations", () => {
  it("hide their events and event filters until the house opens", async () => {
    const events = await fixtureRepository.getEvents();
    expect(events.length).toBeGreaterThan(0);
    expect(events.some((event) => event.city === "andorra")).toBe(false);
    expect((await fixtureRepository.getEventsPage()).cities.map((city) => city.slug)).not.toContain("andorra");
  });
});

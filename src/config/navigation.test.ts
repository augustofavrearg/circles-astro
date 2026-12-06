import { describe, expect, it } from "vitest";
import { routes, siteNavigation } from "./navigation";

describe("site navigation", () => {
  it("does not expose an authentication action", () => {
    expect("login" in siteNavigation.header.actions).toBe(false);
  });

  it("uses canonical routes instead of home anchors", () => {
    expect(routes.home).toBe("/home");
    const links = siteNavigation.header.primary.filter((item) => item.status === "link");
    expect(links.every((item) => !item.href.includes("#"))).toBe(true);
    expect(links.find((item) => item.label === "Coliving")?.href).toBe(routes.location("barcelona"));
    expect(links.find((item) => item.label === "Happening now")?.href).toBe(routes.events);
    expect(links.some((item) => item.href === routes.posts)).toBe(false);
    expect(links.find((item) => item.label === "Deals")?.href).toBe(routes.deals);
    expect(siteNavigation.header.primary
      .flatMap((item) => "children" in item ? item.children ?? [] : [])
      .some((item) => item.status === "link" && item.href.startsWith("/months/")))
      .toBe(false);
    expect(routes.cityEvents("barcelona")).toBe("/events?location=barcelona");
    expect(routes.stayCampaign("barcelona", "2027-06")).toBe("/locations/barcelona/stays/2027-06");
    expect(routes.cityRooms("barcelona")).toBe("/rooms/barcelona");
    expect(routes.locationRoom("barcelona", "panoramic-loft")).toBe("/locations/barcelona/rooms/panoramic-loft");
    expect(routes.locationSpace("andorra", "restaurant")).toBe("/locations/andorra/spaces/restaurant");
  });

  it("provides the location data used by the desktop location menus", () => {
    expect(siteNavigation.header.locations).toEqual([
      expect.objectContaining({ status: "link", label: "Barcelona, Spain", image: "/images/locations/barcelona/house-exterior.png" }),
      expect.objectContaining({ status: "comingSoon", label: "Andorra, Andorra", image: "/images/locations/andorra/landscape.png" }),
    ]);
  });

  it("publishes implemented content routes and contains no co-owner entry", () => {
    expect(siteNavigation.footer.extras.find((item) => item.label === "News")).toEqual({
      status: "link",
      label: "News",
      href: "/posts",
    });
    expect(siteNavigation.footer.extras.some((item) => item.label.toLowerCase().includes("co-owner"))).toBe(false);
    expect(siteNavigation.footer.extras.map((item) => item.label)).toEqual([
      "About",
      "Team",
      "Partnerships",
      "For investors",
      "Ambassadors",
      "News",
    ]);
    expect(siteNavigation.footer.legal.every((item) => item.status === "link")).toBe(true);
  });

  it("keeps Community and About out of the header", () => {
    const labels = siteNavigation.header.primary.map((item) => item.label);
    expect(labels).not.toContain("Community");
    expect(labels).not.toContain("About");
    expect(siteNavigation.footer.main.map((item) => item.label)).toContain("Community");
  });

  it("lists only events in Happening now; Coming soon houses stay in the house menus", () => {
    const events = siteNavigation.header.primary.find((item) => item.label === "Happening now");
    expect(events?.status === "link" && events.children?.every((item) => item.status === "link")).toBe(true);
    expect(siteNavigation.header.locations.some((item) => item.status === "comingSoon")).toBe(true);
  });
});

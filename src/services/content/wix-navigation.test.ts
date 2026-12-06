import { describe, expect, it } from "vitest";
import { siteNavigation } from "../../config/navigation";
import { buildSiteNavigation } from "./wix-navigation";

const link = (itemKey: string, label: string, routeKey: string, extra: Record<string, unknown> = {}) => ({
  itemKey,
  label,
  routeKey,
  status: "active",
  published: true,
  ...extra,
});

const locations = [
  { slug: "barcelona", shortName: "Barcelona", country: "Spain", status: "open", published: true },
  { slug: "andorra", shortName: "Andorra", country: "Andorra", status: "comingSoon", published: true },
];
const pages = [{ routeKey: "coworking", routeParam: "barcelona" }];

const records = [
  link("home", "Home", "home", { inHeader: true }),
  link("coliving", "Coliving", "location", { routeParam: "barcelona", inHeader: true, footerColumn: "main" }),
  link("coworking", "Coworking", "coworking", { routeParam: "barcelona", inHeader: true, footerColumn: "main" }),
  link("community", "Community", "life-at-circles", { footerColumn: "main" }),
  link("events", "Happening now", "events", { inHeader: true, footerColumn: "main" }),
  link("events.all", "All events", "events", { parentKey: "events" }),
  link("book", "Book a Stay", "rooms", { inHeader: true, isButton: true, footerColumn: "main" }),
  link("about", "About", "what-is-circles", { footerColumn: "extras" }),
  link("terms", "Terms & Conditions", "terms", { footerColumn: "legal" }),
];

describe("buildSiteNavigation", () => {
  const navigation = buildSiteNavigation(records, locations, pages);
  const labels = (items: readonly { label: string }[]) => items.map((item) => item.label);

  it("puts each record where inHeader and footerColumn say", () => {
    expect(labels(navigation.header.primary)).toEqual(["Home", "Coliving", "Coworking", "Happening now"]);
    expect(labels(navigation.footer.main)).toEqual(["Coliving", "Coworking", "Community", "Happening now", "Book a Stay"]);
    expect(labels(navigation.footer.extras)).toEqual(["About"]);
    expect(labels(navigation.footer.legal)).toEqual(["Terms & Conditions"]);
  });

  it("uses the isButton record as the header button and keeps it out of the link list", () => {
    expect(navigation.header.actions.book).toMatchObject({ status: "link", label: "Book a Stay", href: "/rooms" });
  });

  it("derives the house menus from Locations and titles them from the label", () => {
    const [, coliving, coworking] = navigation.header.primary;
    expect(coliving).toMatchObject({ menuLabel: "Coliving at", href: "/locations/barcelona" });
    expect(coliving.status === "link" && labels(coliving.children ?? [])).toEqual(["Barcelona, Spain", "Andorra, Andorra"]);
    expect(coworking.status === "link" && coworking.children?.map((item) => item.status)).toEqual(["link", "comingSoon"]);
  });

  it("nests children by parentKey and adds nothing else to the events menu", () => {
    const events = navigation.header.primary[3];
    expect(events.status === "link" && labels(events.children ?? [])).toEqual(["All events"]);
  });

  it("shows footer links without their submenus", () => {
    expect(navigation.footer.main.every((item) => item.status !== "link" || !item.children)).toBe(true);
  });

  it("falls back to the sample menu when the collection is empty", () => {
    expect(buildSiteNavigation([], locations, pages).footer).toEqual(siteNavigation.footer);
  });
});

import { siteNavigation } from "../../config/navigation";
import type { NavigationItem, SiteNavigation } from "../../domain/navigation";
import {
  asBoolean,
  asText,
  mapCoworkingLocationNavigationItem,
  mapLocationNavigationItem,
  mapNavigationItem,
  type WixRecord,
} from "./wix-mappers";

export const footerColumns = ["main", "extras", "legal"] as const;
type FooterColumn = (typeof footerColumns)[number];

/**
 * Builds the header and footer from CHNavigationItems. Each record is one link: `inHeader` puts it in
 * the header, `footerColumn` in a footer column, and `isButton` makes it the header button. The only
 * derived content is the list of houses under the `location` and `coworking` links, taken from
 * CHLocations so that a new house, open or Coming soon, appears there without a navigation record.
 */
export function buildSiteNavigation(
  records: readonly WixRecord[],
  locations: readonly WixRecord[],
  pages: readonly WixRecord[],
): SiteNavigation {
  const locationItems = locations
    .map(mapLocationNavigationItem)
    .filter((item): item is NavigationItem => Boolean(item));
  const coworkingSlugs = new Set(
    pages
      .filter((page) => asText(page.routeKey) === "coworking")
      .map((page) => asText(page.routeParam))
      .filter(Boolean),
  );
  const coworkingItems = locations
    .map((location) => mapCoworkingLocationNavigationItem(location, coworkingSlugs.has(asText(location.slug))))
    .filter((item): item is NavigationItem => Boolean(item));
  const headerLocations = locationItems.length ? locationItems : siteNavigation.header.locations;

  // An empty collection means the CMS could not be read as expected: keep a usable site.
  if (records.length === 0) {
    return { ...siteNavigation, header: { ...siteNavigation.header, locations: headerLocations } };
  }

  const childrenOf = Map.groupBy(records, (item) => asText(item.parentKey));
  const roots = records.filter((item) => !asText(item.parentKey));

  const mapHeaderItem = (item: WixRecord): NavigationItem => {
    const routeKey = asText(item.routeKey);
    const houses = routeKey === "location" ? locationItems : routeKey === "coworking" ? coworkingItems : [];
    if (houses.length) return mapNavigationItem({ ...item, menuLabel: `${asText(item.label)} at` }, houses);

    return mapNavigationItem(item, (childrenOf.get(asText(item.itemKey)) ?? []).map(mapHeaderItem));
  };

  const headerRecords = roots.filter((item) => asBoolean(item.inHeader));
  const button = headerRecords.find((item) => asBoolean(item.isButton));
  const inFooter = (column: FooterColumn) =>
    roots.filter((item) => asText(item.footerColumn).toLowerCase() === column).map((item) => mapNavigationItem(item));

  return {
    header: {
      locations: headerLocations,
      primary: headerRecords.filter((item) => !asBoolean(item.isButton)).map(mapHeaderItem),
      actions: { book: button ? mapNavigationItem(button) : siteNavigation.header.actions.book },
    },
    footer: {
      main: inFooter("main"),
      extras: inFooter("extras"),
      legal: inFooter("legal"),
    },
  };
}

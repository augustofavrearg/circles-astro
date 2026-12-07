import { routes } from "../../config/navigation";
import { coworkingAmenityIconKeys } from "../../domain/content";
import type {
  CoworkingAmenity,
  Deal,
  EventSummary,
  FaqBlock,
  FaqItem,
  LegalPage,
  Link,
  MembershipPlan,
  Partner,
  PersonType,
  SiteSettings,
  SocialNetwork,
  Space,
  TeamMember,
  Testimonial,
} from "@/domain/content";
import type { NavigationItem } from "@/domain/navigation";
import type { Room } from "@/domain/booking";

export type WixRecord = Record<string, unknown>;

const socialNetworks = new Set<SocialNetwork>(["whatsapp", "instagram", "tiktok", "linkedin", "facebook", "youtube", "pinterest"]);

export function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function asBoolean(value: unknown): boolean {
  return value === true;
}

/**
 * CHLocations.status only allows `open` or `comingSoon` (fixed options in Wix). Only `open` opens a
 * house: any other value, or none, keeps it closed, so a typo can never publish a house by mistake.
 */
export function isComingSoonLocation(location: WixRecord | undefined): boolean {
  return location !== undefined && asText(location.status) !== "open";
}

/**
 * CHLocations.label: short extra information shown with the house, e.g. "Members only" or
 * "Coming soon". It describes; `status` decides what can be visited and booked.
 */
export function locationLabel(location: WixRecord | undefined): string | undefined {
  return asText(location?.label) || undefined;
}

/** Location order everywhere, Home included: open houses before Coming soon ones, then `sortOrder`. */
export function compareLocations(left: WixRecord, right: WixRecord): number {
  return Number(isComingSoonLocation(left)) - Number(isComingSoonLocation(right)) ||
    Number(left.sortOrder ?? 0) - Number(right.sortOrder ?? 0);
}

export function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Normalizes Wix date fields, including SDK Date objects and REST `$date` payloads. */
export function asDateOnly(value: unknown): string | undefined {
  const serialized = value && typeof value === "object" ? (value as WixRecord).$date : undefined;
  const source = serialized ?? value;
  const date = source instanceof Date
    ? source
    : typeof source === "string" || typeof source === "number"
      ? new Date(source)
      : undefined;
  return date && !Number.isNaN(date.valueOf()) ? date.toISOString().slice(0, 10) : undefined;
}

export function asTextList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asText).filter(Boolean) : [];
}

export function hasAccessScope(space: WixRecord, scope: string): boolean {
  return asTextList(space.accessScopes).includes(scope);
}

function richText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  return asText(((value as WixRecord).textData as WixRecord | undefined)?.text);
}

function richNodeText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const record = value as WixRecord;
  const ownText = richText(record);
  if (ownText) return ownText;
  return Array.isArray(record.nodes)
    ? record.nodes.map(richNodeText).filter(Boolean).join(" ")
    : "";
}

export function richContentBlocks(value: unknown): FaqBlock[] {
  if (typeof value === "string") {
    return value
      .split(/\n\s*\n/)
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => ({ type: "paragraph" as const, text }));
  }
  if (!value || typeof value !== "object") return [];
  const nodes = (value as WixRecord).nodes;
  if (!Array.isArray(nodes)) return [];

  return nodes.flatMap((node): FaqBlock[] => {
    if (!node || typeof node !== "object") return [];
    const record = node as WixRecord;
    const type = asText(record.type);
    if (type === "PARAGRAPH" || type === "HEADING" || type === "BLOCKQUOTE") {
      const text = richNodeText(record).trim();
      return text ? [{ type: "paragraph", text }] : [];
    }
    if (type === "BULLETED_LIST" || type === "ORDERED_LIST") {
      const listNodes = Array.isArray(record.nodes) ? record.nodes : [];
      const listItems = listNodes.map(richNodeText).map((text) => text.trim()).filter(Boolean);
      return listItems.length ? [{ type: "list", items: listItems }] : [];
    }
    return [];
  });
}

export function referenceId(value: unknown): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  return asText((value as WixRecord)._id) || asText((value as WixRecord).id);
}

/** Normalizes Wix Image, Video, Media Gallery, Document, Link and URL field payloads. */
export function wixUrl(value: unknown): string {
  if (typeof value === "string") {
    const source = value.trim();
    const imageMatch = source.match(/^wix:image:\/\/v1\/([^/]+)/);
    if (imageMatch) return `https://static.wixstatic.com/media/${imageMatch[1]}`;
    const videoMatch = source.match(/^wix:video:\/\/v1\/([^/]+)/);
    if (videoMatch) return `https://video.wixstatic.com/video/${videoMatch[1]}/file`;
    const documentMatch = source.match(/^wix:document:\/\/v1\/([^/]+)/);
    if (documentMatch) return `https://static.wixstatic.com/ugd/${documentMatch[1]}`;
    return source;
  }
  if (!value || typeof value !== "object") return "";

  const record = value as WixRecord;
  for (const candidate of [record.url, record.href, record.src, record.uri, record.fileUrl]) {
    const normalized = wixUrl(candidate);
    if (normalized) return normalized;
  }
  for (const nested of [record.image, record.video, record.document, record.media, record.imageInfo, record.imageData, record.fileInfo]) {
    const normalized = wixUrl(nested);
    if (normalized) return normalized;
  }
  return "";
}

export function wixGallery(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(wixUrl).filter(Boolean);
}

/** Normalizes Wix media values and removes duplicates while preserving editorial order. */
export function uniqueWixUrls(...values: unknown[]): string[] {
  return [...new Set(values.flatMap((value) => Array.isArray(value) ? value.map(wixUrl) : [wixUrl(value)]).filter(Boolean))];
}

export function resolveCmsHref(routeKey: unknown, routeParam?: unknown, anchor?: unknown, externalUrl?: unknown): string {
  const external = wixUrl(externalUrl);
  const key = asText(routeKey);
  const parameter = asText(routeParam);
  const fragment = asText(anchor).replace(/^#/, "");

  let href = external;
  if (key) {
    switch (key) {
      case "home": href = routes.home; break;
      case "rooms": href = parameter ? routes.cityRooms(parameter) : routes.rooms; break;
      case "deals": href = routes.deals; break;
      case "memberships": href = routes.memberships; break;
      case "life-at-circles":
      case "lifeAtCircles": href = routes.lifeAtCircles; break;
      case "what-is-circles":
      case "whatIsCircles": href = routes.whatIsCircles; break;
      case "team": href = routes.team; break;
      case "for-investors":
      case "forInvestors": href = routes.forInvestors; break;
      case "partnerships": href = routes.partnerships; break;
      case "ambassadors": href = routes.ambassadors; break;
      case "events": href = parameter ? routes.cityEvents(parameter) : routes.events; break;
      case "news": href = routes.posts; break;
      case "posts": href = routes.posts; break;
      case "location": href = routes.location(requireRouteParam(key, parameter)); break;
      case "coworking": href = routes.coworking(requireRouteParam(key, parameter)); break;
      // Retired /months pages: CMS records that still use the key get no link instead of an error.
      case "month": return "";
      case "program": href = routes.program(requireRouteParam(key, parameter)); break;
      case "terms": href = routes.legal.terms; break;
      case "cookies": href = routes.legal.cookies; break;
      case "notice": href = routes.legal.notice; break;
      case "privacy": href = routes.legal.privacy; break;
      default: throw new Error(`Unknown Wix CMS routeKey "${key}".`);
    }
  }

  if (!href) return "";
  return fragment ? `${href}#${encodeURIComponent(fragment)}` : href;
}

function requireRouteParam(routeKey: string, parameter: string): string {
  if (!parameter) throw new Error(`Wix CMS routeKey "${routeKey}" requires routeParam.`);
  return parameter;
}

export function mapCmsLink(item: WixRecord, prefix = ""): Link | undefined {
  const capitalized = prefix ? `${prefix[0].toUpperCase()}${prefix.slice(1)}` : "";
  const label = asText(item[`${prefix}${prefix ? "CtaLabel" : "linkLabel"}`]) || asText(item[`${prefix}Label`]);
  const href = resolveCmsHref(
    item[`${prefix}${prefix ? "RouteKey" : "routeKey"}`] ?? item[`${capitalized}RouteKey`],
    item[`${prefix}${prefix ? "RouteParam" : "routeParam"}`] ?? item[`${capitalized}RouteParam`],
    item[`${prefix}${prefix ? "Anchor" : "anchor"}`] ?? item[`${capitalized}Anchor`],
    item[`${prefix}${prefix ? "ExternalUrl" : "externalUrl"}`] ?? item[`${capitalized}ExternalUrl`],
  );
  return label && href ? { label, href } : undefined;
}

export function mapSiteSettings(item: WixRecord, socialItems: WixRecord[]): SiteSettings {
  const template = asText(item.copyrightTemplate);
  const copyright = template.replaceAll("{year}", String(new Date().getFullYear()));
  return {
    promotion: asText(item.promotionText) || undefined,
    newsletter: {
      title: asText(item.newsletterTitle),
      description: asText(item.newsletterDescription),
      consentText: asText(item.newsletterConsentText),
    },
    footer: { image: wixUrl(item.footerImage) || undefined },
    contact: {
      about: asText(item.contactAbout),
      phone: asText(item.contactPhone),
      email: asText(item.contactEmail) || undefined,
      address: asText(item.contactAddress),
      copyright,
    },
    socials: socialItems.flatMap((social) => {
      const network = asText(social.networkKey) as SocialNetwork;
      const href = wixUrl(social.url);
      if (!socialNetworks.has(network) || !href) return [];
      return [{ network, label: asText(social.label) || network, href }];
    }),
  };
}

export type LocationLookup = Map<string, { slug: string; name: string; timezone: string; shortName?: string }>;

const bathroomLabels: Record<string, string> = {
  private: "Private bathroom",
  shared: "Shared bathroom",
  sharedInRoom: "Shared in-room bathroom",
};

/**
 * The room's tags: size and bathroom from their own CMS fields, then the free `features` (things
 * that are neither an amenity nor the views, such as "Couple friendly").
 */
export function roomFeatures(item: WixRecord): string[] {
  const size = asNumber(item.sizeM2);
  return [
    size ? `${size} m²` : "",
    bathroomLabels[asText(item.bathroom)] ?? "",
    ...asTextList(item.features),
  ].filter(Boolean);
}

/** A room can be listed only with an HTTPS Cloudbeds link and a published house. */
export function isBookableRoom(item: WixRecord, locations: LocationLookup): boolean {
  return Boolean(httpsUrl(wixUrl(item.bookingUrl)) && locations.has(referenceId(item.location)) && (asText(item.slug) || asText(item._id)));
}

export function mapRoom(item: WixRecord, locations: LocationLookup): Room {
  const id = asText(item.slug) || asText(item._id);
  const bookingUrl = wixUrl(item.bookingUrl);
  const location = locations.get(referenceId(item.location));
  const occupancyType = asText(item.occupancyType).toLowerCase();
  const discoverable = asBoolean(item.discoverable);
  if (!id || !bookingUrl || !location) throw new Error(`CHRooms item "${id || "unknown"}" is missing slug, bookingUrl or a valid CHLocations reference.`);
  return {
    id,
    name: asText(item.name) || "Room",
    locationId: location.slug,
    locationName: location.name,
    occupancyType: occupancyType === "private" || occupancyType === "shared" ? occupancyType : undefined,
    description: asText(item.description) || undefined,
    bookingUrl,
    // "Barcelona House": written from the house, never typed per room.
    houseLabel: `${location.shortName || location.name} House`,
    // The first photo of the gallery is the room's cover everywhere.
    gallery: wixGallery(item.gallery),
    features: roomFeatures(item),
    views: asText(item.views) || undefined,
    floorPlan: wixUrl(item.floorPlan) || undefined,
    price: asText(item.priceValue) ? { label: asText(item.priceLabel) || "Starting from", value: asText(item.priceValue) } : undefined,
    discoverable,
    href: discoverable ? routes.locationRoom(location.slug, id) : undefined,
  };
}

export function mapDeal(item: WixRecord): Deal {
  const slug = asText(item.slug) || asText(item._id);
  const title = asText(item.title);
  if (!slug || !title) throw new Error("CHDeals item is missing slug or title.");
  const ctaLabel = asText(item.ctaLabel);
  const ctaHref = resolveCmsHref(item.routeKey, undefined, undefined, item.externalUrl);
  return {
    slug,
    eyebrow: asText(item.eyebrow),
    title,
    description: asText(item.description),
    terms: asText(item.terms),
    cta: ctaLabel && ctaHref ? { label: ctaLabel, href: ctaHref } : undefined,
    image: wixUrl(item.image) || undefined,
  };
}

/** Keeps scheduled promotions inside their inclusive CMS validity window. */
export function isActiveDeal(item: WixRecord, now = new Date()): boolean {
  const startsOn = asDate(item.startsOn);
  if (startsOn && now < startsOn) return false;

  const endsOn = asDate(item.endsOn);
  if (!endsOn) return true;
  const inclusiveEnd = new Date(endsOn);
  inclusiveEnd.setUTCHours(23, 59, 59, 999);
  return now <= inclusiveEnd;
}

function asDate(value: unknown): Date | undefined {
  const serialized = value && typeof value === "object" ? (value as WixRecord).$date : undefined;
  const source = serialized ?? value;
  const date = source instanceof Date ? source : typeof source === "string" || typeof source === "number" ? new Date(source) : undefined;
  return date && !Number.isNaN(date.valueOf()) ? date : undefined;
}

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

/**
 * The event's program, when it can be shown: the program is published and the event takes place
 * at one of its houses (or the program runs at all of them). Otherwise the event is shown without
 * a program, never with an error; `npm run cms:audit` reports the broken link.
 */
export function eventProgram(item: WixRecord, programs: Map<string, WixRecord>): WixRecord | undefined {
  const program = programs.get(referenceId(item.program));
  if (!program) return undefined;
  if (asText(program.locationScope) === "all") return program;
  const selectedLocations = Array.isArray(program.locations) ? program.locations.map(referenceId).filter(Boolean) : [];
  return selectedLocations.includes(referenceId(item.location)) ? program : undefined;
}

/** The event's date window, or undefined when the start is missing or the optional end is invalid or precedes it. */
function eventWindow(item: WixRecord): { startsAt: Date; endsAt?: Date } | undefined {
  const startsAt = asDate(item.startsAt);
  if (!startsAt) return undefined;

  const hasEndsAt = item.endsAt !== undefined && item.endsAt !== null && item.endsAt !== "";
  const endsAt = hasEndsAt ? asDate(item.endsAt) : undefined;
  if (hasEndsAt && !endsAt) return undefined;
  if (endsAt && endsAt < startsAt) return undefined;
  return { startsAt, endsAt };
}

/** Events with a valid date window, past ones included (the `/events` "Past events" block). */
export function hasValidEventDates(item: WixRecord): boolean {
  return eventWindow(item) !== undefined;
}

/**
 * Keeps events whose start date has not arrived. The optional end is still validated, but it does
 * not decide listing placement: a mistyped future end must not make an old event look upcoming.
 */
export function isCurrentOrUpcomingEvent(item: WixRecord, now = new Date()): boolean {
  const window = eventWindow(item);
  return window !== undefined && window.startsAt >= now;
}

export function mapEvent(item: WixRecord, locations: LocationLookup, programs = new Map<string, WixRecord>()): EventSummary {
  const slug = asText(item.slug) || asText(item._id);
  const title = asText(item.title);
  const location = locations.get(referenceId(item.location));
  const startsAt = asDate(item.startsAt);
  if (!slug || !title || !location || !startsAt) {
    throw new Error(`CHEvents item "${slug || "unknown"}" is missing slug, title, startsAt or a valid CHLocations reference.`);
  }
  const endsAt = asDate(item.endsAt);
  const timeZone = asText(item.timezone) || location.timezone;
  if (!timeZone || !isValidTimeZone(timeZone)) {
    throw new Error(`CHEvents item "${slug}" is missing a valid timezone.`);
  }
  const month = new Intl.DateTimeFormat("en", { month: "short", timeZone }).format(startsAt);
  const monthParts = new Intl.DateTimeFormat("en", { year: "numeric", month: "2-digit", timeZone }).formatToParts(startsAt);
  const monthKey = `${monthParts.find((part) => part.type === "year")?.value}-${monthParts.find((part) => part.type === "month")?.value}`;
  const day = new Intl.DateTimeFormat("en", { day: "numeric", timeZone }).format(startsAt);
  const dateLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", timeZone }).format(startsAt);
  const startTime = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone, timeZoneName: endsAt ? undefined : "short" }).format(startsAt);
  const endTime = endsAt ? new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" }).format(endsAt) : "";
  const program = eventProgram(item, programs);
  const programSlug = asText(program?.slug);
  const programName = asText(program?.name);
  return {
    slug,
    city: location.slug,
    locationName: location.name,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt?.toISOString(),
    monthKey,
    program: programSlug && programName ? { slug: programSlug, name: programName } : undefined,
    title,
    subtitle: asText(item.subtitle) || undefined,
    month,
    day,
    dateLabel,
    timeLabel: endTime ? `${startTime} - ${endTime}` : startTime,
    image: wixUrl(item.image) || undefined,
    href: routes.event(slug),
    bookingUrl: httpsUrl(item.externalUrl),
  };
}

/** An absolute HTTPS URL, or undefined: registration links must never be relative or insecure. */
function httpsUrl(value: unknown): string | undefined {
  const text = asText(value).trim();
  if (!text) return undefined;
  try {
    const url = new URL(text);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function mapTeamMember(item: WixRecord): TeamMember {
  const slug = asText(item.slug) || asText(item._id);
  const name = asText(item.name);
  if (!slug || !name) throw new Error("CHPeople item is missing slug or name.");
  return {
    slug,
    name,
    role: asText(item.role),
    bio: asText(item.bio) || undefined,
    photo: wixUrl(item.photo) || undefined,
    href: wixUrl(item.profileUrl) || undefined,
  };
}

export function mapFaq(item: WixRecord): FaqItem {
  return {
    question: asText(item.question),
    answer: richContentBlocks(item.answer),
  };
}

export function mapTestimonial(item: WixRecord): Testimonial {
  return {
    quote: asText(item.quote),
    author: asText(item.authorName),
    source: asText(item.sourceLabel),
    href: wixUrl(item.sourceUrl) || undefined,
  };
}

/** Published testimonials about one location (already ordered by `sortOrder`), for its location page. */
export function locationTestimonials(records: readonly WixRecord[], locationId: string): Testimonial[] {
  if (!locationId) return [];
  return records
    .filter((item) => asBoolean(item.published) && referenceId(item.location) === locationId)
    .map(mapTestimonial);
}

export function mapPartner(item: WixRecord): Partner {
  return {
    slug: asText(item.slug) || asText(item._id),
    name: asText(item.name),
    description: asText(item.description),
    logo: wixUrl(item.logo) || undefined,
    href: wixUrl(item.url) || undefined,
    featured: asBoolean(item.featured),
  };
}

export function mapMembershipPlan(item: WixRecord): MembershipPlan {
  return {
    label: asText(item.label),
    price: asText(item.priceValue),
    note: asText(item.note) || undefined,
  };
}

const coworkingAmenityIcons = new Set<string>(coworkingAmenityIconKeys);

/** Amenities shown with an icon (Coworking, Life @ Circles): same visibility and order as amenityLabels. */
export function amenityIcons(records: WixRecord[]) {
  const unique = new Map(
    records
      .filter((amenity) => asBoolean(amenity.published) && asText(amenity.label))
      .map((amenity) => [asText(amenity.amenityKey) || asText(amenity.label), amenity]),
  );
  return [...unique.values()]
    .sort((left, right) => Number(left.sortOrder ?? 0) - Number(right.sortOrder ?? 0))
    .map((amenity) => ({ icon: mapCoworkingAmenityIcon(amenity.iconKey), label: asText(amenity.label) }));
}

/** Exact keys only: an unknown or empty iconKey shows a warning instead of a wrong icon. */
export function mapCoworkingAmenityIcon(value: unknown): CoworkingAmenity {
  const key = asText(value).trim().toLowerCase();
  return coworkingAmenityIcons.has(key) ? (key as CoworkingAmenity) : "missing";
}

function dateLabel(value: unknown): string {
  const date = asDate(value);
  return date
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(date)
    : "";
}

export function mapLegalPage(item: WixRecord): LegalPage {
  const slug = asText(item.slug) || asText(item._id);
  return {
    slug,
    title: asText(item.title),
    body: richContentBlocks(item.body),
    seo: {
      title: asText(item.seoTitle) || asText(item.title),
      description: asText(item.seoDescription),
    },
    version: asText(item.version) || undefined,
    effectiveFrom: dateLabel(item.effectiveFrom) || undefined,
  };
}

/**
 * Who can use a space, written from CHSpaces.accessScopes so the label never contradicts them.
 * `public` wins: a place open to everyone is open to residents and coworkers too.
 */
export function spaceAccessLabel(space: WixRecord): string | undefined {
  const scopes = asTextList(space.accessScopes);
  if (scopes.includes("public")) return "Open to everyone";
  const coliving = scopes.includes("coliving");
  const coworking = scopes.includes("coworking");
  if (coliving && coworking) return "Residents & coworkers";
  if (coliving) return "Residents only";
  if (coworking) return "Coworkers only";
  return undefined;
}

/** CHSpaces.status is `active` or `comingSoon`; a house that is not open makes all its spaces Coming soon. */
export function isComingSoonSpace(space: WixRecord, location?: WixRecord): boolean {
  return asText(space.status) === "comingSoon" || isComingSoonLocation(location);
}

export function mapSpace(item: WixRecord, location?: WixRecord): Space {
  const locationSlug = asText(location?.slug);
  const routeSlug = asText(item.routeSlug);
  return {
    category: asText(item.categoryLabel),
    title: asText(item.title),
    description: asText(item.description) || undefined,
    access: spaceAccessLabel(item),
    address: asText(location?.address) || undefined,
    comingSoon: isComingSoonSpace(item, location),
    image: wixUrl(item.image) || undefined,
    href: locationSlug
      ? asBoolean(item.discoverable) && routeSlug
        ? routes.locationSpace(locationSlug, routeSlug)
        : routes.location(locationSlug)
      : undefined,
  };
}

/** `menuLabel` is not a CMS field: the navigation builder sets it on the house menus. */
export function mapNavigationItem(item: WixRecord, children: readonly NavigationItem[] = []): NavigationItem {
  const label = asText(item.label);
  const status = asText(item.status).toLowerCase().replaceAll("-", "");
  if (status === "hidden") return { status: "hidden", label };
  if (status === "comingsoon") return { status: "comingSoon", label, badge: "Coming soon" };
  const href = resolveCmsHref(item.routeKey, item.routeParam, undefined, item.externalUrl);
  if (!href) return { status: "hidden", label };
  return {
    status: "link",
    label,
    href,
    menuLabel: asText(item.menuLabel) || undefined,
    children: children.length ? children : undefined,
  };
}

export function mapLocationNavigationItem(location: WixRecord): NavigationItem | undefined {
  const slug = asText(location.slug);
  if (!slug || !asBoolean(location.published)) return undefined;
  const place = asText(location.shortName) || asText(location.city) || asText(location.name) || slug;
  const country = asText(location.country);
  const label = [place, country].filter(Boolean).join(", ");
  const image = wixUrl(location.cardImage) || wixUrl(location.heroImage) || undefined;
  if (isComingSoonLocation(location)) return { status: "comingSoon", label, badge: locationLabel(location) ?? "Coming soon", image };
  return { status: "link", label, href: routes.location(slug), image };
}

export function mapCoworkingLocationNavigationItem(location: WixRecord, available: boolean): NavigationItem | undefined {
  const slug = asText(location.slug);
  if (!slug || !asBoolean(location.published)) return undefined;
  const place = asText(location.shortName) || asText(location.city) || asText(location.name) || slug;
  const country = asText(location.country);
  const shared = {
    label: [place, country].filter(Boolean).join(", "),
    image: wixUrl(location.cardImage) || wixUrl(location.heroImage) || undefined,
  };

  if (available && !isComingSoonLocation(location)) return { status: "link", ...shared, href: routes.coworking(slug) };
  // A closed house shows its own label; an open house whose coworking is not published yet says Coming soon.
  const badge = isComingSoonLocation(location) ? locationLabel(location) ?? "Coming soon" : "Coming soon";
  return { status: "comingSoon", ...shared, badge };
}

/** Exact match against CHPeople.personTypes; the allowed roles are `personTypes` in src/domain/content.ts. */
export function hasPersonType(item: WixRecord, type: PersonType): boolean {
  return asTextList(item.personTypes).includes(type);
}

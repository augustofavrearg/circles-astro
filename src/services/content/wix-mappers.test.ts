import { describe, expect, it } from "vitest";
import {
  asDateOnly,
  compareLocations,
  hasPersonType,
  isBookableRoom,
  isComingSoonSpace,
  spaceAccessLabel,
  isComingSoonLocation,
  locationLabel,
  hasAccessScope,
  amenityIcons,
  mapCoworkingAmenityIcon,
  mapTestimonial,
  locationTestimonials,
  mapDeal,
  mapEvent,
  mapFaq,
  mapCoworkingLocationNavigationItem,
  mapNavigationItem,
  mapLocationNavigationItem,
  mapRoom,
  mapSiteSettings,
  mapSpace,
  isActiveDeal,
  hasValidEventDates,
  isCurrentOrUpcomingEvent,
  resolveCmsHref,
  richContentBlocks,
  uniqueWixUrls,
  eventProgram,
  wixUrl,
  type LocationLookup,
} from "./wix-mappers";

const locations: LocationLookup = new Map([
  ["location-id", { slug: "barcelona", name: "Circles House Barcelona", timezone: "Europe/Madrid", shortName: "Barcelona" }],
]);

describe("Wix CMS canonical mappers", () => {
  it("matches spaces only against explicit access scopes", () => {
    expect(hasAccessScope({ accessScopes: ["coworking", "coliving"] }, "coworking")).toBe(true);
    expect(hasAccessScope({ accessScopes: ["coliving"] }, "coworking")).toBe(false);
    expect(hasAccessScope({ spaceType: "coworking" }, "coworking")).toBe(false);
  });

  it("maps global newsletter content from CHSiteSettings", () => {
    expect(mapSiteSettings({
      newsletterTitle: "Stay in the circle",
      newsletterDescription: "News from Circles House.",
      newsletterConsentText: "I agree to receive updates.",
      copyrightTemplate: "© {year} Circles House",
    }, [])).toMatchObject({
      newsletter: {
        title: "Stay in the circle",
        description: "News from Circles House.",
        consentText: "I agree to receive updates.",
      },
    });
  });

  it("maps the contact email only when CHSiteSettings has one", () => {
    expect(mapSiteSettings({ contactEmail: "hello@example.com" }, []).contact.email).toBe("hello@example.com");
    expect(mapSiteSettings({ contactEmail: "" }, []).contact.email).toBeUndefined();
  });

  it("resolves internal route keys without storing internal URLs in Wix", () => {
    expect(resolveCmsHref("home")).toBe("/home");
    expect(resolveCmsHref("location", "barcelona", "rooms")).toBe("/locations/barcelona#rooms");
    expect(resolveCmsHref("events", "barcelona")).toBe("/events?location=barcelona");
    expect(resolveCmsHref("memberships")).toBe("/memberships");
    expect(resolveCmsHref("for-investors")).toBe("/investors");
    expect(resolveCmsHref("month", "june")).toBe("");
    expect(resolveCmsHref("program", "founders-month")).toBe("/programs/founders-month");
    expect(() => resolveCmsHref("co-owners")).toThrow(/Unknown Wix CMS routeKey/);
  });

  it("maps every published location to a selectable navigation destination", () => {
    expect(mapLocationNavigationItem({
      slug: "andorra",
      shortName: "Andorra",
      country: "Andorra",
      published: true,
      status: "open",
    })).toMatchObject({
      status: "link",
      label: "Andorra, Andorra",
      href: "/locations/andorra",
    });
    expect(mapLocationNavigationItem({ slug: "hidden", published: false })).toBeUndefined();
  });

  it("marks a Coming soon location as such in navigation, coworking and spaces", () => {
    const andorra = { slug: "andorra", shortName: "Andorra", country: "Andorra", published: true, status: "comingSoon" };

    expect(isComingSoonLocation(andorra)).toBe(true);
    expect(isComingSoonLocation({ status: "open" })).toBe(false);
    expect(mapLocationNavigationItem(andorra)).toEqual({
      status: "comingSoon",
      label: "Andorra, Andorra",
      badge: "Coming soon",
      image: undefined,
    });
    expect(mapCoworkingLocationNavigationItem(andorra, true)).toMatchObject({ status: "comingSoon", badge: "Coming soon" });
    // The house label replaces the default badge text.
    expect(mapLocationNavigationItem({ ...andorra, label: "Opening 2027" })).toMatchObject({ badge: "Opening 2027" });
    expect(mapSpace({ title: "Coworking", status: "active" }, andorra).comingSoon).toBe(true);
  });

  it("writes a space's access label from its access scopes", () => {
    expect(spaceAccessLabel({ accessScopes: ["coworking", "coliving"] })).toBe("Residents & coworkers");
    expect(spaceAccessLabel({ accessScopes: ["coliving"] })).toBe("Residents only");
    expect(spaceAccessLabel({ accessScopes: ["coworking"] })).toBe("Coworkers only");
    expect(spaceAccessLabel({ accessScopes: ["coliving", "public"] })).toBe("Open to everyone");
    expect(spaceAccessLabel({})).toBeUndefined();
  });

  it("marks a space Coming soon by its own status or its house's", () => {
    expect(isComingSoonSpace({ status: "active" }, { status: "open" })).toBe(false);
    expect(isComingSoonSpace({ status: "comingSoon" }, { status: "open" })).toBe(true);
    expect(isComingSoonSpace({ status: "active" }, { status: "comingSoon" })).toBe(true);
  });

  it("matches CHPeople roles exactly", () => {
    expect(hasPersonType({ personTypes: ["team", "house-manager"] }, "house-manager")).toBe(true);
    expect(hasPersonType({ personTypes: ["House-Manager"] }, "house-manager")).toBe(false);
    expect(hasPersonType({}, "team")).toBe(false);
  });

  it("prioritizes open locations over Coming soon ones, then sortOrder", () => {
    const andorra = { slug: "andorra", status: "comingSoon", sortOrder: 2 };
    const barcelona = { slug: "barcelona", status: "open", sortOrder: 10 };
    const lisbon = { slug: "lisbon", status: "open", sortOrder: 5 };

    expect([andorra, barcelona, lisbon].sort(compareLocations).map(({ slug }) => slug))
      .toEqual(["lisbon", "barcelona", "andorra"]);
  });

  it("opens a location only with status open and reads its label", () => {
    expect(isComingSoonLocation({ status: "open" })).toBe(false);
    expect(isComingSoonLocation({ status: "comingSoon" })).toBe(true);
    // Anything else, a typo or no status at all, keeps the house closed.
    expect(isComingSoonLocation({ status: "Open " })).toBe(true);
    expect(isComingSoonLocation({})).toBe(true);
    expect(isComingSoonLocation(undefined)).toBe(false);
    expect(locationLabel({ label: "Members only" })).toBe("Members only");
    expect(locationLabel({ label: "" })).toBeUndefined();
  });

  it("maps coworking locations only when their published page is available", () => {
    const location = {
      slug: "barcelona",
      shortName: "Barcelona",
      country: "Spain",
      published: true,
      status: "open",
    };

    expect(mapCoworkingLocationNavigationItem(location, true)).toMatchObject({
      status: "link",
      label: "Barcelona, Spain",
      href: "/coworking/barcelona",
    });
    expect(mapCoworkingLocationNavigationItem({ ...location, slug: "andorra", shortName: "Andorra", country: "Andorra" }, false)).toEqual({
      status: "comingSoon",
      label: "Andorra, Andorra",
      image: undefined,
      badge: "Coming soon",
    });
  });

  it("normalizes Wix program dates", () => {
    expect(asDateOnly("2027-06-01")).toBe("2027-06-01");
    expect(asDateOnly({ $date: "2027-06-30T00:00:00.000Z" })).toBe("2027-06-30");
    expect(asDateOnly("not-a-date")).toBeUndefined();
  });

  it("normalizes Wix media fields", () => {
    expect(wixUrl("wix:image://v1/abc123/photo.jpg#originWidth=1200")).toBe("https://static.wixstatic.com/media/abc123");
    expect(wixUrl("wix:video://v1/video123/clip.mp4#posterUri=poster.jpg")).toBe("https://video.wixstatic.com/video/video123/file");
    expect(wixUrl({ image: { url: "https://static.wixstatic.com/media/example" } })).toBe("https://static.wixstatic.com/media/example");
  });

  it("deduplicates Wix media while preserving its editorial order", () => {
    const primary = "wix:image://v1/primary/photo.jpg#originWidth=1200";
    const secondary = "wix:image://v1/secondary/photo.jpg#originWidth=1200";

    expect(uniqueWixUrls(primary, [{ src: primary }, { src: secondary }])).toEqual([
      "https://static.wixstatic.com/media/primary",
      "https://static.wixstatic.com/media/secondary",
    ]);
  });

  it("maps CHRooms through its CHLocations reference", () => {
    expect(
      mapRoom(
        {
          slug: "garden-room",
          name: "Garden room",
          location: "location-id",
          bookingUrl: { url: "https://booking.example/room" },
          occupancyType: "private",
          discoverable: true,
          sizeM2: 16,
          bathroom: "sharedInRoom",
          features: ["Couple friendly"],
          published: true,
        },
        locations,
      ),
    ).toMatchObject({
      id: "garden-room",
      locationId: "barcelona",
      locationName: "Circles House Barcelona",
      houseLabel: "Barcelona House",
      bookingUrl: "https://booking.example/room",
      occupancyType: "private",
      features: ["16 m²", "Shared in-room bathroom", "Couple friendly"],
      discoverable: true,
      href: "/locations/barcelona/rooms/garden-room",
    });
  });

  it("lists a room only with an HTTPS booking link and a published house", () => {
    const room = { slug: "room", location: "location-id", bookingUrl: "https://hotels.cloudbeds.com/room" };
    expect(isBookableRoom(room, locations)).toBe(true);
    expect(isBookableRoom({ ...room, bookingUrl: { url: "https://hotels.cloudbeds.com/room" } }, locations)).toBe(true);
    expect(isBookableRoom({ ...room, bookingUrl: "" }, locations)).toBe(false);
    expect(isBookableRoom({ ...room, bookingUrl: "http://insecure.example" }, locations)).toBe(false);
    expect(isBookableRoom({ ...room, location: "unpublished-id" }, locations)).toBe(false);
  });

  it("does not invent detail routes for non-discoverable rooms", () => {
    expect(mapRoom({
      slug: "private-inventory-room",
      name: "Private inventory room",
      location: "location-id",
      bookingUrl: "https://booking.example/room",
    }, locations).href).toBeUndefined();
  });

  it("maps CHDeals routeKey and externalUrl", () => {
    expect(mapDeal({ slug: "long-stay", title: "Long stay", ctaLabel: "See rooms", routeKey: "rooms" }).cta).toEqual({
      label: "See rooms",
      href: "/rooms",
    });
    expect(mapDeal({ slug: "partner", title: "Partner", ctaLabel: "Open", externalUrl: { url: "https://example.com" } }).cta).toEqual({
      label: "Open",
      href: "https://example.com",
    });
  });

  it("keeps deals only inside their inclusive validity window", () => {
    const now = new Date("2026-11-13T12:00:00.000Z");

    expect(isActiveDeal({ startsOn: "2026-11-13", endsOn: "2026-11-13" }, now)).toBe(true);
    expect(isActiveDeal({ startsOn: "2026-11-14" }, now)).toBe(false);
    expect(isActiveDeal({ endsOn: "2026-11-12" }, now)).toBe(false);
    expect(isActiveDeal({}, now)).toBe(true);
  });

  it("links only discoverable CHSpaces to their location-scoped detail route", () => {
    const location = { slug: "andorra", address: "Andorra" };
    expect(mapSpace({ title: "Restaurant", routeSlug: "restaurant", discoverable: true }, location).href)
      .toBe("/locations/andorra/spaces/restaurant");
    expect(mapSpace({ title: "Booths", routeSlug: "booths", discoverable: false }, location).href)
      .toBe("/locations/andorra");
  });

  it("derives event labels and city from canonical event data", () => {
    const event = mapEvent(
      {
        slug: "movie-night",
        title: "Movie Night",
        location: { _id: "location-id" },
        startsAt: "2026-08-18T19:00:00.000Z",
        endsAt: "2026-08-18T21:30:00.000Z",
        timezone: "Europe/Madrid",
      },
      locations,
    );
    expect(event).toMatchObject({ slug: "movie-night", city: "barcelona", month: "Aug", day: "18" });
    expect(event.dateLabel).toContain("August 18");
  });

  it("exposes only absolute HTTPS registration links from externalUrl", () => {
    const base = { slug: "hiit", title: "HIIT", location: "location-id", startsAt: "2026-08-18T07:00:00.000Z", timezone: "Europe/Madrid" };
    expect(mapEvent({ ...base, externalUrl: "https://lu.ma/hiit" }, locations).bookingUrl).toBe("https://lu.ma/hiit");
    expect(mapEvent({ ...base, externalUrl: "http://lu.ma/hiit" }, locations).bookingUrl).toBeUndefined();
    expect(mapEvent({ ...base, externalUrl: "/events/hiit" }, locations).bookingUrl).toBeUndefined();
    expect(mapEvent(base, locations).bookingUrl).toBeUndefined();
  });

  it("accepts Wix extended-date payloads and rejects invalid timezones", () => {
    const event = mapEvent(
      {
        slug: "christmas-innovation-jam",
        title: "Christmas Innovation Jam",
        location: "location-id",
        startsAt: { $date: "2026-12-25T03:00:00.000Z" },
        endsAt: { $date: "2026-12-25T20:00:00.000Z" },
        timezone: "Europe/Madrid",
      },
      locations,
    );

    expect(event).toMatchObject({ month: "Dec", day: "25" });
    expect(() =>
      mapEvent(
        {
          slug: "invalid-timezone",
          title: "Invalid timezone",
          location: "location-id",
          startsAt: "2026-12-25T03:00:00.000Z",
          timezone: "Europe/Barcelona",
        },
        locations,
      ),
    ).toThrow('CHEvents item "invalid-timezone" is missing a valid timezone.');
  });

  it("shows an event's program only when it is published and held at one of its houses", () => {
    const programs = new Map([
      ["program-id", { _id: "program-id", locationScope: "selected", locations: ["location-id"] }],
      ["andorra-program", { _id: "andorra-program", locationScope: "selected", locations: ["andorra-id"] }],
      ["multi", { _id: "multi", locationScope: "selected", locations: ["location-id", "andorra-id"] }],
      ["global", { _id: "global", locationScope: "all" }],
    ]);

    expect(eventProgram({ slug: "standalone" }, programs)).toBeUndefined();
    expect(eventProgram({ location: "location-id", program: "program-id" }, programs)?._id).toBe("program-id");
    // Unpublished (absent from the map) or held elsewhere: no program, no error.
    expect(eventProgram({ location: "location-id", program: "missing-id" }, programs)).toBeUndefined();
    expect(eventProgram({ location: "location-id", program: "andorra-program" }, programs)).toBeUndefined();
    expect(eventProgram({ location: "andorra-id", program: "multi" }, programs)?._id).toBe("multi");
    expect(eventProgram({ location: "third-id", program: "global" }, programs)?._id).toBe("global");
    // The legacy single `location` field is no longer read.
    expect(eventProgram({ location: "location-id", program: "legacy" }, new Map([["legacy", { _id: "legacy", location: "location-id" }]]))).toBeUndefined();
  });

  it("keeps only events with valid current or future start dates", () => {
    const now = new Date("2026-11-06T12:00:00.000Z");

    expect(isCurrentOrUpcomingEvent({
      startsAt: "2026-11-01T10:00:00.000Z",
      endsAt: "2026-12-25T23:59:00.000Z",
    }, now)).toBe(false);
    expect(isCurrentOrUpcomingEvent({
      startsAt: "2026-07-23T17:00:00.000Z",
      endsAt: "2027-07-23T18:30:00.000Z",
    }, now)).toBe(false);
    expect(isCurrentOrUpcomingEvent({ startsAt: "2026-12-01T10:00:00.000Z" }, now)).toBe(true);
    expect(isCurrentOrUpcomingEvent({ startsAt: "2026-11-01T10:00:00.000Z" }, now)).toBe(false);
    expect(isCurrentOrUpcomingEvent({ startsAt: "not-a-date" }, now)).toBe(false);
    expect(isCurrentOrUpcomingEvent({
      startsAt: "2026-12-25T10:00:00.000Z",
      endsAt: "2026-12-24T10:00:00.000Z",
    }, now)).toBe(false);
  });

  it("keeps past events with valid dates when the listing includes them", () => {
    expect(hasValidEventDates({ startsAt: "2026-11-01T10:00:00.000Z", endsAt: "2026-11-01T12:00:00.000Z" })).toBe(true);
    expect(hasValidEventDates({ startsAt: "2026-11-01T10:00:00.000Z" })).toBe(true);
    expect(hasValidEventDates({ startsAt: "not-a-date" })).toBe(false);
    expect(hasValidEventDates({ startsAt: "2026-12-25T10:00:00.000Z", endsAt: "2026-12-24T10:00:00.000Z" })).toBe(false);
  });

  it("maps Wix Rich Content paragraphs and lists into frontend FAQ blocks", () => {
    const answer = {
      nodes: [
        { type: "PARAGRAPH", nodes: [{ type: "TEXT", textData: { text: "First answer", decorations: [] } }] },
        {
          type: "BULLETED_LIST",
          nodes: [
            { type: "LIST_ITEM", nodes: [{ type: "PARAGRAPH", nodes: [{ type: "TEXT", textData: { text: "One", decorations: [] } }] }] },
            { type: "LIST_ITEM", nodes: [{ type: "PARAGRAPH", nodes: [{ type: "TEXT", textData: { text: "Two", decorations: [] } }] }] },
          ],
        },
      ],
    };
    expect(richContentBlocks(answer)).toEqual([
      { type: "paragraph", text: "First answer" },
      { type: "list", items: ["One", "Two"] },
    ]);
    expect(mapFaq({ question: "Question?", answer })).toEqual({
      question: "Question?",
      answer: [
        { type: "paragraph", text: "First answer" },
        { type: "list", items: ["One", "Two"] },
      ],
    });
  });

  it("maps CMS navigation status and route keys", () => {
    expect(mapNavigationItem({ label: "News", status: "active", routeKey: "news" })).toEqual({
      status: "link",
      label: "News",
      href: "/posts",
      menuLabel: undefined,
      children: undefined,
    });
    expect(mapNavigationItem({ label: "Spa Andorra", status: "comingSoon" })).toEqual({
      status: "comingSoon",
      label: "Spa Andorra",
      badge: "Coming soon",
    });
    expect(mapNavigationItem({ label: "Barcelona rooms", status: "active", routeKey: "rooms", routeParam: "barcelona" })).toMatchObject({
      href: "/rooms/barcelona",
    });
    expect(mapNavigationItem({ label: "Partner", status: "active", externalUrl: "https://example.com/" })).toMatchObject({
      href: "https://example.com/",
    });
  });

  it("shows icon amenities like the other lists: published only, in sortOrder, without repeats", () => {
    const wifi = { amenityKey: "wifi", label: "Wi-Fi", iconKey: "wifi", published: true, sortOrder: 30 };
    const booths = { amenityKey: "booths", label: "Booths", iconKey: "booths", published: true, sortOrder: 10 };
    const hidden = { amenityKey: "gym", label: "Gym", iconKey: "gym", published: false, sortOrder: 20 };
    expect(amenityIcons([wifi, hidden, booths, wifi])).toEqual([
      { icon: "booths", label: "Booths" },
      { icon: "wifi", label: "Wi-Fi" },
    ]);
  });

  it("accepts only exact icon keys and marks anything else as missing", () => {
    expect(mapCoworkingAmenityIcon("booths")).toBe("booths");
    expect(mapCoworkingAmenityIcon(" Air-Conditioning ")).toBe("air-conditioning");
    expect(mapCoworkingAmenityIcon("phone-booth")).toBe("missing");
    expect(mapCoworkingAmenityIcon("briefcase")).toBe("missing");
    expect(mapCoworkingAmenityIcon("")).toBe("missing");
  });

});

describe("CHTestimonials", () => {
  const review = (key: string, location: unknown, published = true) => ({
    testimonialKey: key,
    quote: `Quote ${key}`,
    authorName: `Author ${key}`,
    sourceLabel: "Google",
    published,
    location,
  });

  it("maps the visible review fields", () => {
    expect(mapTestimonial({ ...review("ana", "bcn"), sourceUrl: "https://g.co/review/1" })).toEqual({
      quote: "Quote ana",
      author: "Author ana",
      source: "Google",
      href: "https://g.co/review/1",
    });
    expect(mapTestimonial(review("ana", "bcn")).href).toBeUndefined();
  });

  it("keeps only published reviews of the requested location, in their given order", () => {
    const records = [
      review("first", "bcn"),
      review("other-house", { _id: "and" }),
      review("hidden", "bcn", false),
      review("second", { _id: "bcn" }),
      review("no-house", undefined),
    ];
    expect(locationTestimonials(records, "bcn").map((item) => item.author)).toEqual(["Author first", "Author second"]);
    expect(locationTestimonials(records, "")).toEqual([]);
  });
});

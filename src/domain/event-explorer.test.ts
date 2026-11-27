import { describe, expect, it } from "vitest";
import {
  eventExplorerHref,
  eventsHeading,
  filterEvents,
  groupEventsByMonth,
  locationOptions,
  monthLabel,
  parseEventExplorerFilters,
  programOptions,
  selectLocation,
  showProgramFilter,
} from "./event-explorer";

const founders = { slug: "founders", name: "Founders Month" };
const christmas = { slug: "christmas", name: "Christmas at Circles" };
const events = [
  { id: "a", city: "barcelona", program: founders, monthKey: "2027-02", startsAt: "2027-02-10T10:00:00Z" },
  { id: "b", city: "barcelona", program: christmas, monthKey: "2026-12", startsAt: "2026-12-20T10:00:00Z" },
  { id: "c", city: "andorra", program: founders, monthKey: "2027-02", startsAt: "2027-02-06T09:00:00Z" },
  { id: "d", city: "andorra", monthKey: undefined, startsAt: undefined },
];
const cities = [
  { slug: "barcelona", name: "Barcelona" },
  { slug: "andorra", name: "Andorra" },
  { slug: "lisbon", name: "Lisbon" },
];
const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("event explorer filters", () => {
  it("reads filters from the URL, ignoring blanks and malformed months", () => {
    expect(parseEventExplorerFilters(new URLSearchParams("location=andorra&program=%20&month=2027-13"))).toEqual({ location: "andorra", program: undefined, month: undefined });
    expect(parseEventExplorerFilters(new URLSearchParams("month=2027-02"))).toEqual({ location: undefined, program: undefined, month: "2027-02" });
  });

  it("builds stable /events links", () => {
    expect(eventExplorerHref({})).toBe("/events");
    expect(eventExplorerHref({ month: "2027-02", location: "andorra", program: "founders" })).toBe("/events?location=andorra&program=founders&month=2027-02");
  });

  it("combines location, program and month", () => {
    expect(ids(filterEvents(events, {}))).toEqual(["a", "b", "c", "d"]);
    expect(ids(filterEvents(events, { location: "andorra" }))).toEqual(["c", "d"]);
    expect(ids(filterEvents(events, { program: "founders", month: "2027-02" }))).toEqual(["a", "c"]);
  });

  it("offers only cities with events, keeping a selected empty one", () => {
    expect(locationOptions(events, cities)).toEqual([
      { slug: "barcelona", name: "Barcelona", count: 2 },
      { slug: "andorra", name: "Andorra", count: 2 },
    ]);
    expect(locationOptions(events, cities, "lisbon").map((city) => city.slug)).toEqual(["barcelona", "andorra", "lisbon"]);
  });

  it("scopes programs to the selected location and shows the row only for a real choice", () => {
    expect(programOptions(events, {})).toEqual([{ ...founders, count: 2 }, { ...christmas, count: 1 }]);
    const andorra = programOptions(events, { location: "andorra" });
    expect(andorra).toEqual([{ ...founders, count: 1 }]);
    expect(showProgramFilter(andorra, { location: "andorra" })).toBe(false);
    expect(showProgramFilter(programOptions(events, {}), {})).toBe(true);
  });

  it("keeps a selected program without events so it can be cleared", () => {
    const options = programOptions(events, { location: "andorra", program: "christmas" }, [christmas]);
    expect(options).toContainEqual({ ...christmas, count: 0 });
    expect(showProgramFilter(options, { program: "christmas" })).toBe(true);
  });

  it("drops a program that has no events in the newly selected location", () => {
    expect(selectLocation(events, { program: "christmas" }, "andorra")).toEqual({ location: "andorra", program: undefined });
    expect(selectLocation(events, { program: "founders" }, "andorra")).toEqual({ location: "andorra", program: "founders" });
    expect(selectLocation(events, { location: "andorra", program: "founders" }, undefined)).toEqual({ location: undefined, program: "founders" });
  });
});

describe("event month groups", () => {
  it("labels months in English", () => {
    expect(monthLabel("2027-02")).toBe("February 2027");
  });

  it("orders months and events chronologically, undated last", () => {
    expect(groupEventsByMonth(events).map((group) => [group.label, ids(group.events)])).toEqual([
      ["December 2026", ["b"]],
      ["February 2027", ["c", "a"]],
      ["Date to be announced", ["d"]],
    ]);
  });

  it("reverses months and events for the past list, keeping undated items last", () => {
    expect(groupEventsByMonth(events, "desc").map((group) => [group.label, ids(group.events)])).toEqual([
      ["February 2027", ["a", "c"]],
      ["December 2026", ["b"]],
      ["Date to be announced", ["d"]],
    ]);
  });
});

describe("events heading", () => {
  const page = {
    title: "Live Surrounded by Nature",
    subtitle: "Subtitle",
    eyebrows: { all: "Happening now", andorra: "Coliving @ Circles Andorra" },
    cities,
    listingHeadings: {
      all: { title: "Happening now" },
      locations: { barcelona: { eyebrow: "Coliving @ Circles Barcelona", title: "Barcelona events" } },
      programs: {},
    },
  };

  it("prefers program, then location, then the default heading", () => {
    expect(eventsHeading(page, { location: "barcelona", program: "founders" }, [founders])).toEqual({ eyebrow: "Program", title: "Founders Month" });
    expect(eventsHeading(page, { location: "barcelona" }, [])).toEqual({ eyebrow: "Coliving @ Circles Barcelona", title: "Barcelona events" });
    expect(eventsHeading(page, { location: "andorra" }, [])).toEqual({ eyebrow: "Coliving @ Circles Andorra", title: "Live Surrounded by Nature at Andorra", subtitle: "Subtitle" });
    expect(eventsHeading(page, {}, [])).toEqual({ title: "Happening now" });
  });
});

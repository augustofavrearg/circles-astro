import { describe, expect, it } from "vitest";
import { isPastEvent, splitPastEvents } from "./event-time";

const now = new Date("2026-11-27T12:00:00.000Z");

describe("isPastEvent", () => {
  it("is past once its start date has passed, regardless of a later end date", () => {
    expect(isPastEvent({ startsAt: "2026-07-23T17:00:00.000Z", endsAt: "2027-07-23T18:30:00.000Z" }, now)).toBe(true);
  });

  it("keeps an event whose start date is now or in the future", () => {
    expect(isPastEvent({ startsAt: "2026-11-27T12:00:00.000Z", endsAt: "2026-11-27T13:00:00.000Z" }, now)).toBe(false);
    expect(isPastEvent({ startsAt: "2027-02-06T09:00:00.000Z", endsAt: "2027-02-06T11:00:00.000Z" }, now)).toBe(false);
  });

  it("uses the start time when the event has no end", () => {
    expect(isPastEvent({ startsAt: "2026-11-27T11:59:00.000Z" }, now)).toBe(true);
    expect(isPastEvent({ startsAt: "2026-11-27T12:01:00.000Z" }, now)).toBe(false);
  });

  it("never treats an undated or invalid event as past", () => {
    expect(isPastEvent({}, now)).toBe(false);
    expect(isPastEvent({ startsAt: "not a date" }, now)).toBe(false);
  });
});

describe("splitPastEvents", () => {
  const event = (slug: string, endsAt: string) => ({ slug, startsAt: endsAt, endsAt });

  it("lists upcoming events soonest first and past events most recent first", () => {
    const { upcoming, past } = splitPastEvents([
      event("old", "2026-09-01T10:00:00.000Z"),
      event("later", "2027-06-04T10:00:00.000Z"),
      event("recent", "2026-11-20T10:00:00.000Z"),
      event("next", "2026-12-25T10:00:00.000Z"),
    ], now);
    expect(upcoming.map(({ slug }) => slug)).toEqual(["next", "later"]);
    expect(past.map(({ slug }) => slug)).toEqual(["recent", "old"]);
  });

  it("puts undated events after dated upcoming events", () => {
    const items: { slug: string; startsAt?: string; endsAt?: string }[] = [
      { slug: "undated" },
      event("dated", "2027-01-10T10:00:00.000Z"),
    ];
    const { upcoming } = splitPastEvents(items, now);
    expect(upcoming.map(({ slug }) => slug)).toEqual(["dated", "undated"]);
  });

  it("caps the past events", () => {
    const events = Array.from({ length: 5 }, (_, index) => event(`past-${index}`, `2026-10-0${index + 1}T10:00:00.000Z`));
    expect(splitPastEvents(events, now, 2).past.map(({ slug }) => slug)).toEqual(["past-4", "past-3"]);
  });
});

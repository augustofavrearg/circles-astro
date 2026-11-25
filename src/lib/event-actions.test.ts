import { describe, expect, it } from "vitest";
import { eventDialogActions } from "./event-actions";

const event = { city: "barcelona", locationName: "Circles House Barcelona", program: { slug: "founders", name: "Founders Program" } };

describe("eventDialogActions", () => {
  it("links to the location's events and the event's program", () => {
    expect(eventDialogActions(event, "/events")).toEqual([
      { label: "More events in Circles House Barcelona", href: "/events?location=barcelona" },
      { label: "View Founders Program", href: "/programs/founders" },
    ]);
  });

  it("omits links to the current page and missing programs", () => {
    expect(eventDialogActions(event, "/programs/founders")).toEqual([
      { label: "More events in Circles House Barcelona", href: "/events?location=barcelona" },
    ]);
    expect(eventDialogActions({ city: "andorra" }, "/events?location=andorra")).toEqual([]);
  });

  it("puts the external registration page first when the event has one", () => {
    expect(eventDialogActions({ ...event, bookingUrl: "https://lu.ma/abc" }, "/events?location=barcelona")).toEqual([
      { label: "Book now", href: "https://lu.ma/abc", external: true },
      { label: "View Founders Program", href: "/programs/founders" },
    ]);
  });
});

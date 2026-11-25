import { describe, expect, it } from "vitest";
import { addDays, clampGuests, guestsDetail, guestsFromParams, guestsLabel, isIsoDate, monthGrid, pickDate, stayDatesLabel, stayFromParams } from "./booking-search";

describe("booking search calendar", () => {
  it("starts weeks on Monday and fills the edges with the neighbouring months (Figma November 2025)", () => {
    const grid = monthGrid(new Date(2025, 10, 1));
    expect(grid).toHaveLength(35);
    expect(grid.slice(0, 6).map((cell) => [cell.day, cell.inMonth])).toEqual([
      [27, false], [28, false], [29, false], [30, false], [31, false], [1, true],
    ]);
    expect(grid.at(-1)).toEqual({ iso: "2025-11-30", day: 30, inMonth: true });
  });

  it("only adds the rows a month needs", () => {
    expect(monthGrid(new Date(2025, 11, 1))).toHaveLength(35);
    expect(monthGrid(new Date(2026, 1, 1))).toHaveLength(35);
    expect(monthGrid(new Date(2026, 2, 1))).toHaveLength(42);
  });

  it("validates real ISO dates", () => {
    expect(isIsoDate("2026-11-25")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("25/11/2026")).toBe(false);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("picks check-in, then a later check-out, and restarts on an earlier day", () => {
    const empty = { checkIn: "", checkOut: "" };
    expect(pickDate(empty, "2026-12-01", "checkIn")).toEqual({ checkIn: "2026-12-01", checkOut: "", done: false });
    expect(pickDate({ checkIn: "2026-12-01", checkOut: "" }, "2026-12-05", "checkOut")).toEqual({ checkIn: "2026-12-01", checkOut: "2026-12-05", done: true });
    expect(pickDate({ checkIn: "2026-12-05", checkOut: "" }, "2026-12-03", "checkOut")).toEqual({ checkIn: "2026-12-03", checkOut: "", done: false });
    expect(pickDate({ checkIn: "2026-12-01", checkOut: "2026-12-10" }, "2026-12-04", "checkIn")).toEqual({ checkIn: "2026-12-04", checkOut: "2026-12-10", done: false });
    expect(pickDate({ checkIn: "2026-12-01", checkOut: "2026-12-10" }, "2026-12-12", "checkIn")).toEqual({ checkIn: "2026-12-12", checkOut: "", done: false });
  });
});

describe("booking search guests", () => {
  it("keeps one adult and four guests at most", () => {
    expect(clampGuests({ adults: 0, children: 0 })).toEqual({ adults: 1, children: 0 });
    expect(clampGuests({ adults: 3, children: 3 })).toEqual({ adults: 3, children: 1 });
    expect(clampGuests({ adults: 9, children: 0 })).toEqual({ adults: 4, children: 0 });
  });

  it("reads adults and children, with the older guests count as adults", () => {
    expect(guestsFromParams(new URLSearchParams("adults=2&children=1"))).toEqual({ adults: 2, children: 1 });
    expect(guestsFromParams(new URLSearchParams("guests=3"))).toEqual({ adults: 3, children: 0 });
    expect(guestsFromParams(new URLSearchParams("adults=abc"))).toBeUndefined();
    expect(guestsFromParams(new URLSearchParams(""))).toBeUndefined();
  });

  it("summarises the party", () => {
    expect(guestsLabel({ adults: 1, children: 0 })).toBe("1 guest");
    expect(guestsLabel({ adults: 2, children: 1 })).toBe("3 guests");
  });
});

describe("booking search stay", () => {
  it("reads a valid stay and drops a check-out before check-in", () => {
    expect(stayFromParams(new URLSearchParams("checkin=2026-12-03&checkout=2026-12-09&adults=2&children=1"))).toEqual({
      checkIn: "2026-12-03", checkOut: "2026-12-09", guests: { adults: 2, children: 1 },
    });
    expect(stayFromParams(new URLSearchParams("checkin=2026-12-09&checkout=2026-12-03")).checkOut).toBeUndefined();
    expect(stayFromParams(new URLSearchParams(""))).toEqual({ checkIn: undefined, checkOut: undefined, guests: undefined });
  });

  it("labels the chosen dates and party", () => {
    expect(stayDatesLabel({ checkIn: "2026-12-03", checkOut: "2026-12-09" })).toBe("3 Dec – 9 Dec");
    expect(stayDatesLabel({ checkIn: "2026-12-03" })).toBeUndefined();
    expect(guestsDetail({ adults: 1, children: 0 })).toBe("1 adult");
    expect(guestsDetail({ adults: 2, children: 1 })).toBe("2 adults, 1 child");
  });
});

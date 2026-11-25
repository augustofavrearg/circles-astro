/**
 * Pure helpers behind the booking search bar (BookingSearch.tsx): the calendar grid, ISO dates and
 * the guest counters. Kept free of React and of the "@/" alias so Vitest can import them.
 */

export type CalendarDay = { iso: string; day: number; inMonth: boolean };

export const MAX_GUESTS = 4;
export const MIN_ADULTS = 1;

const pad = (value: number) => String(value).padStart(2, "0");

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isIsoDate(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function fromIsoDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(iso: string, days: number): string {
  const date = fromIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

/** First day of the month `offset` months after the month of `month` (any day in it). */
export function addMonths(month: Date, offset: number): Date {
  return new Date(month.getFullYear(), month.getMonth() + offset, 1);
}

/**
 * Figma "Dropdown - Calendar" (868:5608): weeks start on Monday and the leading and trailing days of
 * the neighbouring months fill the first and last rows. Only the rows the month needs are returned.
 */
export function monthGrid(month: Date): CalendarDay[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const leading = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Math.ceil((leading + daysInMonth) / 7) * 7;
  return Array.from({ length: cells }, (_, index) => {
    const date = new Date(first.getFullYear(), first.getMonth(), index - leading + 1);
    return { iso: toIsoDate(date), day: date.getDate(), inMonth: date.getMonth() === first.getMonth() };
  });
}

/**
 * Picking a day: the first click (or any click while editing check-in) sets check-in; a later day
 * then sets check-out. A day on or before check-in restarts the range from that day.
 */
export function pickDate(
  range: { checkIn: string; checkOut: string },
  day: string,
  editing: "checkIn" | "checkOut",
): { checkIn: string; checkOut: string; done: boolean } {
  if (editing === "checkOut" && range.checkIn && day > range.checkIn) {
    return { checkIn: range.checkIn, checkOut: day, done: true };
  }
  const checkOut = range.checkOut && range.checkOut > day ? range.checkOut : "";
  return { checkIn: day, checkOut, done: false };
}

export type Guests = { adults: number; children: number };

/** Figma "Dropdown - Guests" (868:5577): at least one adult and no more than MAX_GUESTS in total. */
export function clampGuests({ adults, children }: Guests): Guests {
  const safeAdults = Math.min(MAX_GUESTS, Math.max(MIN_ADULTS, Math.trunc(adults) || MIN_ADULTS));
  const safeChildren = Math.min(MAX_GUESTS - safeAdults, Math.max(0, Math.trunc(children) || 0));
  return { adults: safeAdults, children: safeChildren };
}

/** Reads `adults`/`children`, falling back to the older single `guests` count as adults. */
export function guestsFromParams(params: URLSearchParams): Guests | undefined {
  const adults = params.get("adults") ?? params.get("guests");
  if (adults === null || !/^\d+$/.test(adults)) return undefined;
  const children = params.get("children");
  return clampGuests({ adults: Number(adults), children: children && /^\d+$/.test(children) ? Number(children) : 0 });
}

export function guestsLabel({ adults, children }: Guests): string {
  const total = adults + children;
  return `${total} ${total === 1 ? "guest" : "guests"}`;
}

/** The stay a visitor searched for, read from ?checkin=&checkout=&adults=&children= (any part may be missing). */
export type Stay = { checkIn?: string; checkOut?: string; guests?: Guests };

export function stayFromParams(params: URLSearchParams): Stay {
  const checkIn = params.get("checkin");
  const checkOut = params.get("checkout");
  const validIn = isIsoDate(checkIn) ? checkIn : undefined;
  const validOut = isIsoDate(checkOut) && (!validIn || checkOut > validIn) ? checkOut : undefined;
  return { checkIn: validIn, checkOut: validOut, guests: guestsFromParams(params) };
}

const shortDate = (iso: string, withYear = false) =>
  fromIsoDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });

/** "3 Dec – 9 Dec" when both dates are chosen, otherwise undefined. */
export function stayDatesLabel(stay: Stay | undefined, withYear = false): string | undefined {
  if (!stay?.checkIn || !stay.checkOut) return undefined;
  return `${shortDate(stay.checkIn, withYear)} – ${shortDate(stay.checkOut, withYear)}`;
}

/** "2 adults, 1 child". */
export function guestsDetail({ adults, children }: Guests): string {
  const parts = [`${adults} ${adults === 1 ? "adult" : "adults"}`];
  if (children) parts.push(`${children} ${children === 1 ? "child" : "children"}`);
  return parts.join(", ");
}

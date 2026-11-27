import type { EventListingHeading, EventsPage, EventSummary } from "./content";

/** The `/events` filters. Each one holds at most one slug (or a YYYY-MM month). */
export type EventExplorerFilters = { location?: string; program?: string; month?: string };

export type FilterOption = { slug: string; name: string; count: number };
export type EventMonthGroup = { key: string; label: string; events: EventSummary[] };
export type EventSortOrder = "asc" | "desc";

type Named = { slug: string; name: string };
type ExplorerEvent = Pick<EventSummary, "city" | "program" | "monthKey" | "startsAt">;

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;
const UNDATED = "undated";

export function parseEventExplorerFilters(params: URLSearchParams): EventExplorerFilters {
  const location = params.get("location")?.trim() || undefined;
  const program = params.get("program")?.trim() || undefined;
  const month = params.get("month")?.trim();
  return { location, program, month: month && MONTH_KEY.test(month) ? month : undefined };
}

/** Canonical `/events` URL for a filter combination; also the no-JS link of every control. */
export function eventExplorerHref(filters: EventExplorerFilters): string {
  const params = new URLSearchParams();
  if (filters.location) params.set("location", filters.location);
  if (filters.program) params.set("program", filters.program);
  if (filters.month) params.set("month", filters.month);
  const query = params.toString();
  return query ? `/events?${query}` : "/events";
}

export function hasActiveFilters(filters: EventExplorerFilters): boolean {
  return Boolean(filters.location || filters.program || filters.month);
}

export function filterEvents<T extends ExplorerEvent>(events: T[], filters: EventExplorerFilters): T[] {
  return events.filter((event) =>
    (!filters.location || event.city === filters.location)
    && (!filters.program || event.program?.slug === filters.program)
    && (!filters.month || event.monthKey === filters.month));
}

/**
 * Location switcher options: cities with upcoming events, counted over every event so the
 * switcher stays stable while programs change. A selected city is kept even when it is empty.
 */
export function locationOptions(events: ExplorerEvent[], cities: Named[], selected?: string): FilterOption[] {
  return cities
    .map((city) => ({ ...city, count: events.filter((event) => event.city === city.slug).length }))
    .filter((city) => city.count > 0 || city.slug === selected);
}

/** Programs with events in the selected location and month, in first-appearance order. */
export function programOptions(events: ExplorerEvent[], filters: EventExplorerFilters, programs: Named[] = []): FilterOption[] {
  const scoped = filterEvents(events, { location: filters.location, month: filters.month });
  const options = new Map<string, FilterOption>();
  for (const event of scoped) {
    if (!event.program) continue;
    const option = options.get(event.program.slug) ?? { ...event.program, count: 0 };
    option.count += 1;
    options.set(option.slug, option);
  }
  if (filters.program && !options.has(filters.program)) {
    const name = programs.find((program) => program.slug === filters.program)?.name ?? filters.program;
    options.set(filters.program, { slug: filters.program, name, count: 0 });
  }
  return [...options.values()];
}

/** The program row only earns its space when there is a real choice, or a program to clear. */
export function showProgramFilter(options: FilterOption[], filters: EventExplorerFilters): boolean {
  return options.length >= 2 || Boolean(filters.program);
}

/**
 * Changing location drops a program that has no events there, so a switch never lands on an
 * empty list by accident.
 */
export function selectLocation(events: ExplorerEvent[], filters: EventExplorerFilters, location?: string): EventExplorerFilters {
  const next = { ...filters, location };
  if (next.program && filterEvents(events, next).length === 0) next.program = undefined;
  return next;
}

export function monthLabel(monthKey: string): string {
  if (!MONTH_KEY.test(monthKey)) return monthKey;
  return new Date(`${monthKey}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Month sections in the requested direction; undated events always stay last. */
export function groupEventsByMonth<T extends ExplorerEvent>(events: T[], order: EventSortOrder = "asc"): (Omit<EventMonthGroup, "events"> & { events: T[] })[] {
  const sorted = [...events].sort((left, right) => {
    const leftTime = Date.parse(left.startsAt ?? "");
    const rightTime = Date.parse(right.startsAt ?? "");
    const leftDated = Number.isFinite(leftTime);
    const rightDated = Number.isFinite(rightTime);
    if (!leftDated || !rightDated) return leftDated ? -1 : rightDated ? 1 : 0;
    return order === "asc" ? leftTime - rightTime : rightTime - leftTime;
  });
  const groups = new Map<string, T[]>();
  for (const event of sorted) {
    const key = event.monthKey && MONTH_KEY.test(event.monthKey) ? event.monthKey : UNDATED;
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => {
      if (left === UNDATED || right === UNDATED) return left === UNDATED ? 1 : -1;
      return order === "asc" ? left.localeCompare(right) : right.localeCompare(left);
    })
    .map(([key, items]) => ({ key, label: key === UNDATED ? "Date to be announced" : monthLabel(key), events: items }));
}

/** Page heading for the current selection: program first, then location, then the default. */
export function eventsHeading(page: Pick<EventsPage, "title" | "subtitle" | "eyebrows" | "cities" | "listingHeadings">, filters: EventExplorerFilters, programs: Named[]): EventListingHeading {
  const program = filters.program ? programs.find((item) => item.slug === filters.program) : undefined;
  if (program) return page.listingHeadings.programs[program.slug] ?? { eyebrow: "Program", title: program.name };
  const location = filters.location ? page.cities.find((city) => city.slug === filters.location) : undefined;
  if (location) {
    return page.listingHeadings.locations[location.slug] ?? {
      eyebrow: page.eyebrows[location.slug],
      title: `${page.title} at ${location.name}`,
      subtitle: page.subtitle,
    };
  }
  return page.listingHeadings.all;
}

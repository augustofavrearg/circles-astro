type DatedEvent = { startsAt?: string; endsAt?: string };

/** Most recent past events listed on `/events`; older ones drop off. */
export const PAST_EVENTS_LIMIT = 12;

function startTime(event: DatedEvent): number {
  const value = Date.parse(event.startsAt ?? "");
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
}

/**
 * The listing is based on the event date (`startsAt`): once that instant has passed, the event
 * belongs to the archive. `endsAt` is deliberately ignored because it is optional and a stale or
 * mistyped end year must not keep an old event in "Upcoming events". Undated events never are past.
 */
export function isPastEvent(event: DatedEvent, now: Date = new Date()): boolean {
  const start = startTime(event);
  return Number.isFinite(start) && start < now.getTime();
}

/**
 * Splits a listing into upcoming events, soonest first, and past events, most recent first and
 * capped at `pastLimit`. Undated events remain upcoming and are placed after dated events.
 */
export function splitPastEvents<T extends DatedEvent>(
  events: T[],
  now: Date = new Date(),
  pastLimit = PAST_EVENTS_LIMIT,
): { upcoming: T[]; past: T[] } {
  const upcoming: T[] = [];
  const past: T[] = [];
  for (const event of events) (isPastEvent(event, now) ? past : upcoming).push(event);
  upcoming.sort((a, b) => startTime(a) - startTime(b));
  past.sort((a, b) => startTime(b) - startTime(a));
  return { upcoming, past: past.slice(0, Math.max(pastLimit, 0)) };
}

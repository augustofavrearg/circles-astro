import type { EventSummary, Link } from "../domain/content";
import { routes } from "../config/navigation";

/** A modal action; `external` ones open another site (the event's registration page) in a new tab. */
export type EventAction = Link & { external?: boolean };

/** Registration fallback while an event-specific Luma URL is still missing from Wix. */
export const LUMA_HOME_URL = "https://lu.ma/";

/**
 * Actions at the bottom of the event modal. Upcoming events lead with registration; past events
 * never expose registration and instead lead back to the upcoming list for the same location.
 * The optional program page follows. Links to the page the visitor is already on are left out.
 */
export function eventDialogActions(
  event: Pick<EventSummary, "city" | "locationName" | "program" | "bookingUrl">,
  currentPath: string,
  past = false,
): EventAction[] {
  const actions: EventAction[] = past
    ? [{ label: "View upcoming events", href: `${routes.cityEvents(event.city)}#events-upcoming` }]
    : [
        { label: "Book a spot", href: event.bookingUrl ?? LUMA_HOME_URL, external: true },
        { label: `More events in ${event.locationName ?? event.city}`, href: routes.cityEvents(event.city) },
      ];
  if (event.program) actions.push({ label: `View ${event.program.name}`, href: routes.program(event.program.slug) });
  return actions.filter((action) => action.href !== currentPath);
}

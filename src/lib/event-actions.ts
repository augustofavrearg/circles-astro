import type { EventSummary, Link } from "../domain/content";
import { routes } from "../config/navigation";

/** A modal action; `external` ones open another site (the event's registration page) in a new tab. */
export type EventAction = Link & { external?: boolean };

/**
 * Actions at the bottom of the event modal: "Book now" on the event's registration page (Luma)
 * when the CMS has one, then more events at the same location and, when the event belongs to a
 * program, the program page. Links to the page the visitor is already on are left out.
 */
export function eventDialogActions(
  event: Pick<EventSummary, "city" | "locationName" | "program" | "bookingUrl">,
  currentPath: string,
): EventAction[] {
  const actions: EventAction[] = [];
  if (event.bookingUrl) actions.push({ label: "Book now", href: event.bookingUrl, external: true });
  actions.push({ label: `More events in ${event.locationName ?? event.city}`, href: routes.cityEvents(event.city) });
  if (event.program) actions.push({ label: `View ${event.program.name}`, href: routes.program(event.program.slug) });
  return actions.filter((action) => action.href !== currentPath);
}

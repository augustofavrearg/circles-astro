import type { EventSummary, Link } from "../domain/content";
import { routes } from "../config/navigation";

/** A modal action; `external` ones open another site (the event's registration page) in a new tab. */
export type EventAction = Link & { external?: boolean };

/** Registration fallback while an event-specific Luma URL is still missing from Wix. */
export const LUMA_HOME_URL = "https://lu.ma/";

/**
 * Actions at the bottom of the event modal: registration is always first and uses the event's
 * Luma page when the CMS has one, otherwise Luma home. More events at the same location and the
 * optional program page follow. Links to the page the visitor is already on are left out.
 */
export function eventDialogActions(
  event: Pick<EventSummary, "city" | "locationName" | "program" | "bookingUrl">,
  currentPath: string,
): EventAction[] {
  const actions: EventAction[] = [
    { label: "Book a spot", href: event.bookingUrl ?? LUMA_HOME_URL, external: true },
  ];
  actions.push({ label: `More events in ${event.locationName ?? event.city}`, href: routes.cityEvents(event.city) });
  if (event.program) actions.push({ label: `View ${event.program.name}`, href: routes.program(event.program.slug) });
  return actions.filter((action) => action.href !== currentPath);
}

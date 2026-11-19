import type { EventSummary, Link } from "../domain/content";
import { routes } from "../config/navigation";

/**
 * Follow-up links shown at the bottom of the event modal: more events at the same location and,
 * when the event belongs to a program, the program page. Links to the page the visitor is already
 * on are left out.
 */
export function eventDialogActions(event: Pick<EventSummary, "city" | "locationName" | "program">, currentPath: string): Link[] {
  const actions: Link[] = [
    { label: `More events in ${event.locationName ?? event.city}`, href: routes.cityEvents(event.city) },
  ];
  if (event.program) actions.push({ label: `View ${event.program.name}`, href: routes.program(event.program.slug) });
  return actions.filter((action) => action.href !== currentPath);
}

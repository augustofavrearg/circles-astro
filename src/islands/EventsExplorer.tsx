import { IconX } from "@tabler/icons-react";
import { useMemo, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { EventsPage, EventSummary } from "@/domain/content";
import {
  eventExplorerHref,
  eventsHeading,
  filterEvents,
  groupEventsByMonth,
  hasActiveFilters,
  locationOptions,
  monthLabel,
  programOptions,
  selectLocation,
  showProgramFilter,
  type EventExplorerFilters,
} from "@/domain/event-explorer";
import { isPlainClick } from "@/lib/plain-click";
import { DropLabel } from "@/components/ui/DropLabel";
import { EventDialog } from "./EventDialog";
import { EventRow } from "./EventList";

type Props = {
  page: Pick<EventsPage, "title" | "subtitle" | "eyebrows" | "cities" | "listingHeadings">;
  /** Every upcoming event; filtering happens here, instantly, without reloading the page. */
  events: EventSummary[];
  /** Recent events that have ended, most recent first; listed last under "Past events". */
  pastEvents?: EventSummary[];
  programs: { slug: string; name: string }[];
  initialFilters: EventExplorerFilters;
};

/**
 * `/events` agenda. Figma "Events - Barcelona": heading, the All | city switcher, then event rows —
 * here grouped by month. A program row appears only when there is a real choice. Every control is
 * a real `/events?…` link, so the server-rendered page still filters without JavaScript; with it,
 * a plain click filters in place and keeps the URL in sync for sharing and reloads.
 */
export function EventsExplorer({ page, events, pastEvents = [], programs, initialFilters }: Props) {
  const [filters, setFilters] = useState(initialFilters);
  const [selected, setSelected] = useState<EventSummary | null>(null);

  const allEvents = useMemo(() => [...events, ...pastEvents], [events, pastEvents]);
  const visible = useMemo(() => filterEvents(events, filters), [events, filters]);
  const groups = useMemo(() => groupEventsByMonth(visible), [visible]);
  const visiblePast = useMemo(() => filterEvents(pastEvents, filters), [pastEvents, filters]);
  const pastGroups = useMemo(() => groupEventsByMonth(visiblePast, "desc"), [visiblePast]);
  // Stagger position of each month heading: its rows follow it, the next month continues the count.
  const enterOffsets = useMemo(() => groups.reduce<number[]>((offsets, _group, index) =>
    [...offsets, index === 0 ? 0 : offsets[index - 1]! + groups[index - 1]!.events.length + 1], []), [groups]);
  const pastEnterOffsets = useMemo(() => pastGroups.reduce<number[]>((offsets, _group, index) =>
    [...offsets, index === 0 ? 0 : offsets[index - 1]! + pastGroups[index - 1]!.events.length + 1], []), [pastGroups]);
  const locations = useMemo(() => locationOptions(allEvents, page.cities, filters.location), [allEvents, page.cities, filters.location]);
  const programChoices = useMemo(() => programOptions(allEvents, filters, programs), [allEvents, filters, programs]);
  const heading = eventsHeading(page, filters, programs);
  const active = hasActiveFilters(filters);
  const visibleCount = visible.length + visiblePast.length;

  function apply(clickEvent: MouseEvent<HTMLAnchorElement>, next: EventExplorerFilters) {
    if (!isPlainClick(clickEvent)) return;
    clickEvent.preventDefault();
    setFilters(next);
    window.history.replaceState(window.history.state, "", eventExplorerHref(next));
  }

  const link = (next: EventExplorerFilters, children: ReactNode, className: string, current?: boolean, label?: string) => (
    <a
      href={eventExplorerHref(next)}
      onClick={(clickEvent) => apply(clickEvent, next)}
      aria-current={current ? "true" : undefined}
      aria-label={label}
      className={className}
    >
      {children}
    </a>
  );

  const segment = (isCurrent: boolean) =>
    `flex h-6.5 min-w-22 items-center justify-center rounded-md px-4 text-detail whitespace-nowrap transition-colors ${isCurrent ? "bg-black text-white" : "text-black/45 hover:text-black"}`;
  const chip = (isCurrent: boolean) =>
    `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] whitespace-nowrap transition-colors ${isCurrent ? "border-black bg-black text-white" : "border-black/20 hover:border-black"}`;

  return (
    <>
      <header className="px-4 pt-12 lg:px-6">
        <p className="text-detail uppercase">{heading.eyebrow ?? "Events"}</p>
        <h1 className="mt-2.5 max-w-full text-balance break-words font-display text-h1">{heading.title}</h1>
        {heading.subtitle && <p className="mt-4 max-w-[640px] text-[0.9375rem] lg:text-[0.875rem]">{heading.subtitle}</p>}
      </header>

      <section aria-label="Filter events" className="mt-10 px-4 lg:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <nav aria-label="Location" className="scrollbar-none -mx-4 max-w-[calc(100%+2rem)] overflow-x-auto px-4 lg:mx-0 lg:max-w-full lg:px-0">
            <div className="inline-flex rounded-lg bg-black/8 p-0.5">
              {link(selectLocation(allEvents, filters, undefined), "All", segment(!filters.location), !filters.location)}
              {locations.map((location) =>
                <span key={location.slug} className="contents">
                  {link(selectLocation(allEvents, filters, location.slug), location.name, segment(filters.location === location.slug), filters.location === location.slug)}
                </span>)}
            </div>
          </nav>
          <p className="flex items-center gap-4 text-detail text-black/55" aria-live="polite">
            <span>{visibleCount === 1 ? "1 event" : `${visibleCount} events`}</span>
            {active && link({}, "Clear filters", "text-black underline underline-offset-4 hover:opacity-55")}
          </p>
        </div>

        {(showProgramFilter(programChoices, filters) || filters.month) && (
          <nav aria-label="More filters" className="scrollbar-none -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
            {showProgramFilter(programChoices, filters) && (
              <>
                {link({ ...filters, program: undefined }, "All programs", chip(!filters.program), !filters.program)}
                {programChoices.map((program) =>
                  <span key={program.slug} className="contents">
                    {link({ ...filters, program: program.slug }, program.name, chip(filters.program === program.slug), filters.program === program.slug)}
                  </span>)}
              </>
            )}
            {filters.month && link(
              { ...filters, month: undefined },
              <>{monthLabel(filters.month)}<IconX size={13} stroke={1.75} aria-hidden="true" /></>,
              chip(true),
              true,
              `Remove ${monthLabel(filters.month)} filter`,
            )}
          </nav>
        )}
      </section>

      <section aria-label="Events" className="mt-12 px-4 lg:mt-14 lg:px-6">
        <section aria-labelledby="events-upcoming">
          <div className="flex items-end justify-between gap-6 border-b border-black/16 pb-4">
            <h2 id="events-upcoming" className="font-display text-[2.25rem] leading-none lg:text-[2.75rem]">Upcoming events</h2>
            <span className="text-detail text-black/45">{visible.length}</span>
          </div>
          {groups.length > 0 ? (
            // Keyed by the filters so every change replays the staggered entrance of the new list.
            <div key={`upcoming-${eventExplorerHref(filters)}`} className="mt-8 flex flex-col gap-12">
              {groups.map((group, groupIndex) => (
                <section key={group.key} aria-labelledby={`events-upcoming-${group.key}`}>
                  <h3
                    id={`events-upcoming-${group.key}`}
                    className="event-row-enter flex items-baseline justify-between gap-4 border-b border-black/12 pb-3 text-detail uppercase"
                    style={{ "--enter-index": Math.min(enterOffsets[groupIndex] ?? 0, 8) } as CSSProperties}
                  >
                    {group.label}
                    <span className="text-black/45">{group.events.length}</span>
                  </h3>
                  <div className="mt-4 flex flex-col gap-2">
                    {group.events.map((event, index) =>
                      <EventRow key={event.slug} event={event} onOpen={setSelected} headingLevel={4} enterIndex={(enterOffsets[groupIndex] ?? 0) + index + 1} />)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-start gap-4 bg-surface p-6">
              <p className="text-body">No upcoming events match these filters.</p>
              {active && link({}, <DropLabel label="See all events" />, "nav-drop inline-flex h-10 items-center rounded-full bg-black px-6 text-cta text-white")}
            </div>
          )}
        </section>

        {/* Ended events mirror the month structure, newest month and event first. */}
        {pastGroups.length > 0 && (
          <section key={`past-${eventExplorerHref(filters)}`} aria-labelledby="events-past" className="mt-20 lg:mt-28">
            <div className="flex items-end justify-between gap-6 border-b border-black/16 pb-4">
              <h2 id="events-past" className="font-display text-[2.25rem] leading-none lg:text-[2.75rem]">Past events</h2>
              <span className="text-detail text-black/45">{visiblePast.length}</span>
            </div>
            <div className="mt-8 flex flex-col gap-12">
              {pastGroups.map((group, groupIndex) => (
                <section key={group.key} aria-labelledby={`events-past-${group.key}`}>
                  <h3
                    id={`events-past-${group.key}`}
                    className="event-row-enter flex items-baseline justify-between gap-4 border-b border-black/12 pb-3 text-detail uppercase"
                    style={{ "--enter-index": Math.min(pastEnterOffsets[groupIndex] ?? 0, 8) } as CSSProperties}
                  >
                    {group.label}
                    <span className="text-black/45">{group.events.length}</span>
                  </h3>
                  <div className="mt-4 flex flex-col gap-2">
                    {group.events.map((event, index) =>
                      <EventRow key={event.slug} event={event} onOpen={setSelected} headingLevel={4} enterIndex={(pastEnterOffsets[groupIndex] ?? 0) + index + 1} past />)}
                  </div>
                </section>
              ))}
            </div>
          </section>
        )}
      </section>

      <EventDialog event={selected} onClose={() => setSelected(null)} />
    </>
  );
}

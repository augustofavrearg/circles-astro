import { IconArrowNarrowRight } from "@tabler/icons-react";
import { useState, type CSSProperties, type MouseEvent } from "react";
import type { EventSummary } from "@/domain/content";
import { routes } from "@/config/navigation";
import { isPlainClick } from "@/lib/plain-click";
import { wixImageUrl } from "@/lib/wix-image";
import { EventDateBadge } from "@/components/ui/EventDateBadge";
import { EventDialog } from "./EventDialog";

type RowProps = {
  event: EventSummary;
  onOpen: (event: EventSummary) => void;
  headingLevel?: 2 | 3 | 4;
  /** Position in a list that enters with a staggered fade (see .event-row-enter in global.css). */
  enterIndex?: number;
  /** The event has ended (the /events "Past events" block): use the inverted card palette. */
  past?: boolean;
};

/**
 * Figma event row. Desktop: one row — optional thumbnail, title + subtitle, date, arrow.
 * Mobile: a stacked card — thumbnail, title, subtitle, date. The row stays a real link to the
 * event page (no-JS, modifier-click, crawlers); a plain click calls `onOpen` instead.
 */
export function EventRow({ event, onOpen, headingLevel = 2, enterIndex, past = false }: RowProps) {
  const Heading = headingLevel === 4 ? "h4" : headingLevel === 3 ? "h3" : "h2";
  const href = event.href ?? routes.event(event.slug);

  function open(clickEvent: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainClick(clickEvent)) return;
    clickEvent.preventDefault();
    onOpen(event);
  }

  return (
    <article
      className={`event-row relative min-w-0 p-6 lg:flex lg:min-h-[188px] lg:items-center lg:gap-6 ${past ? "event-row-past" : ""} ${enterIndex === undefined ? "" : "event-row-enter"}`}
      style={enterIndex === undefined ? undefined : { "--enter-index": Math.min(enterIndex, 8) } as CSSProperties}
    >
      {event.image && <img src={wixImageUrl(event.image, 270)} alt="" loading="lazy" decoding="async" className="size-[135px] shrink-0 object-cover" />}
      <div className={`min-w-0 lg:flex-1 ${event.image ? "mt-10 lg:mt-0" : ""}`}>
        <Heading className="break-words font-display text-[2.125rem] leading-[1.2]">
          <a href={href} onClick={open} aria-haspopup="dialog" className="after:absolute after:inset-0">
            {event.title}
          </a>
        </Heading>
        {event.subtitle && <p className="mt-1 text-[0.9375rem] lg:text-[0.875rem]">{event.subtitle}</p>}
      </div>
      <div className="mt-6 flex items-center gap-3 lg:mt-0 lg:w-[260px] lg:shrink-0">
        <EventDateBadge month={event.month} day={event.day} past={past} inverse={past} className="event-row-date" />
        <div className="min-w-0">
          <p className="text-[0.9375rem]">{event.dateLabel}</p>
          <p className={`text-detail ${past ? "text-white/55" : "text-black/50"}`}>{event.timeLabel}</p>
        </div>
      </div>
      <span aria-hidden="true" className={`event-row-arrow hidden h-7 w-12 shrink-0 items-center justify-center rounded-full lg:flex ${past ? "bg-paper text-black" : "bg-black text-white"}`}>
        <IconArrowNarrowRight size={16} stroke={1.5} />
      </span>
    </article>
  );
}

/** Event rows with their shared modal. Renders only the rows, so the caller's wrapper controls spacing. */
export function EventList({ events }: { events: EventSummary[] }) {
  const [selected, setSelected] = useState<EventSummary | null>(null);

  return (
    <>
      {events.map((event) => <EventRow key={event.slug} event={event} onOpen={setSelected} />)}
      <EventDialog event={selected} onClose={() => setSelected(null)} />
    </>
  );
}

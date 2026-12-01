import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from "react";
import type { CircleEvent, EventSummary, Link } from "@/domain/content";
import { alternatingMediaPlaceholder, mediaPlaceholderClass, USE_MEDIA_PLACEHOLDERS } from "@/config/media";
import { isPlainClick } from "@/lib/plain-click";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";
import { DropLabel } from "@/components/ui/DropLabel";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { EventDialog } from "./EventDialog";
import { ScrollButtons } from "./ScrollButtons";
import { VIEW_ALL_CLASS } from "@/lib/view-all";

const MAX_VISIBLE_EVENTS = 10;

/**
 * "Happening now" carousel. `initialCity`: the city selected on load (the location pages start on
 * their own city). A card's CTA stays a real link to the event page (no-JS, modifier-click,
 * crawlers); a plain click opens the event modal when the card carries its CMS event.
 */
export function EventsFilter({
  events,
  cities,
  viewAll,
  initialCity = "all",
}: {
  events: CircleEvent[];
  cities: string[];
  viewAll: Link;
  initialCity?: string;
}) {
  const [city, setCity] = useState(initialCity);
  const [selected, setSelected] = useState<EventSummary | null>(null);
  const visible = useMemo(
    () => (city === "all" ? events : events.filter((event) => event.city === city)).slice(0, MAX_VISIBLE_EVENTS),
    [city, events],
  );
  const trackId = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const loopKey = visible.map((event) => `${event.city}:${event.title}`).join("|");

  useInfiniteCarousel(trackRef, visible.length > 1, loopKey);

  function open(clickEvent: MouseEvent<HTMLAnchorElement>, event: CircleEvent) {
    if (!event.detail || !isPlainClick(clickEvent)) return;
    clickEvent.preventDefault();
    setSelected(event.detail);
  }

  const group = (copy: "before" | "main" | "after") => (
    <div
      className="events-loop-group flex gap-4 pr-4 lg:gap-12 lg:pr-12"
      aria-hidden={copy === "main" ? undefined : true}
    >
      {visible.map((event, index) => (
        <article
          data-event-card
          key={`${copy}-${event.city}-${event.title}-${index}`}
          className="group relative h-[680px] w-[389px] max-w-[calc(100vw-3rem)] shrink-0 snap-start overflow-hidden lg:h-[720px] lg:w-[540px] lg:max-w-none"
        >
          {USE_MEDIA_PLACEHOLDERS || !event.image ? (
            <span aria-hidden className={`absolute inset-0 ${mediaPlaceholderClass(alternatingMediaPlaceholder(index))}`} />
          ) : (
            <img
              src={wixImageUrl(event.image, 960)}
              srcSet={wixImageSrcSet(event.image)}
              sizes="(min-width: 1024px) 540px, calc(100vw - 3rem)"
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          )}
          <span className="absolute top-4 left-4 max-w-[calc(100%_-_2rem)] truncate rounded bg-black/60 px-4 py-1 text-detail capitalize text-white backdrop-blur-[4px] transition-all duration-300 lg:top-8 lg:left-8 lg:group-hover:top-4 lg:group-hover:left-4">
            {event.detail?.locationName ?? event.city}
          </span>
          <div className="absolute inset-x-4 bottom-4 bg-white p-6 transition-all duration-300 lg:inset-x-8 lg:bottom-8 lg:group-hover:inset-x-4 lg:group-hover:bottom-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-xs bg-red text-[0.9375rem] leading-none text-white">
                <span>{event.month}</span>
                <span>{event.day}</span>
              </div>
              <div className="min-w-0">
                <p className="text-[0.9375rem]">{event.dateLabel}</p>
                <p className="text-detail text-black/50">{event.timeLabel}</p>
              </div>
            </div>
            <h3 className="mt-7 font-display text-[2rem] leading-[1.15] lg:text-[2.5rem]">{event.title}</h3>
            <div className="grid grid-rows-[1fr] transition-[grid-template-rows] duration-300 lg:grid-rows-[0fr] lg:group-hover:grid-rows-[1fr]">
              <p className="overflow-hidden text-body text-black/60">
                <span className="block pt-3">{event.description}</span>
                {event.cta && (
                  <a
                    href={event.cta.href}
                    onClick={(clickEvent) => open(clickEvent, event)}
                    aria-haspopup={event.detail ? "dialog" : undefined}
                    tabIndex={copy === "main" ? undefined : -1}
                    className="nav-drop mt-6 inline-flex h-10 min-w-37 items-center justify-center rounded-full bg-black px-6 text-cta text-white">
                    <DropLabel label={event.cta.label} />
                  </a>
                )}
              </p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <div>
      <div className="grid gap-3 px-4 lg:flex lg:items-center lg:justify-between lg:gap-4 lg:px-6">
        <div className="scrollbar-none min-w-0 overflow-x-auto">
          <div className="inline-flex rounded-lg bg-black/8 p-0.5" role="group" aria-label="Filter events by city">
            {["all", ...cities].map((option) => (
              <InteractiveButton
                motion="toggle"
                key={option}
                onClick={() => setCity(option)}
                aria-pressed={city === option}
                className={`h-8.5 min-w-22 shrink-0 rounded-md px-4 text-detail capitalize lg:h-6.5 ${city === option ? "bg-black text-white" : "text-black/45 hover:text-black"}`}
              >
                {option === "all" ? "All" : option}
              </InteractiveButton>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-4 lg:ml-auto lg:justify-start">
          <a
            href={viewAll.href}
            className={VIEW_ALL_CLASS}
          >
            <DropLabel label={viewAll.label || "View all"} />
          </a>
          {visible.length > 1 && <ScrollButtons targetId={trackId} label="event" byCard cardSelector="[data-event-card]" className="shrink-0" />}
        </div>
      </div>
      <div ref={trackRef} id={trackId} className="scrollbar-none mt-8 snap-x scroll-px-4 overflow-x-auto px-4 pb-3 lg:mt-18 lg:scroll-px-6 lg:px-6">
        <div className="flex w-max">
          {visible.length > 1 && group("before")}
          {group("main")}
          {visible.length > 1 && group("after")}
        </div>
      </div>

      <EventDialog event={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

/** Keeps the viewport in the middle copy so either edge can be crossed indefinitely. */
function useInfiniteCarousel(
  trackRef: { current: HTMLDivElement | null },
  enabled: boolean,
  resetKey: string,
) {
  useEffect(() => {
    const track = trackRef.current;
    if (!track || !enabled) return;
    const groups = [...track.querySelectorAll<HTMLElement>(".events-loop-group")];
    if (groups.length !== 3) return;

    const groupWidth = () => groups[1]?.offsetWidth ?? 0;
    const center = () => {
      const width = groupWidth();
      if (width > 0) track.scrollLeft = width;
    };
    const wrap = () => {
      const width = groupWidth();
      if (width <= track.clientWidth) return;
      if (track.scrollLeft < width * 0.5) track.scrollLeft += width;
      else if (track.scrollLeft > width * 1.5) track.scrollLeft -= width;
    };

    const frame = requestAnimationFrame(center);
    track.addEventListener("scroll", wrap, { passive: true });
    window.addEventListener("resize", center);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", wrap);
      window.removeEventListener("resize", center);
    };
  }, [enabled, resetKey, trackRef]);
}

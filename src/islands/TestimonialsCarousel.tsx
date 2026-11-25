import { IconArrowNarrowLeft, IconArrowNarrowRight, IconArrowUpRight } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { InteractiveButton } from "../components/ui/InteractiveButton";
import type { Testimonial } from "../domain/content";
import { wrapLoop } from "../lib/center-focus";
import { scrollByCard } from "../lib/scroll-by-card";

const DESKTOP_QUERY = "(min-width: 64rem)";
const DRIFT_SPEED = 24;
const RESUME_AFTER_MS = 2500;
const DRAG_THRESHOLD = 6;
const GOOGLE_REVIEWS_URL =
  "https://www.google.com/maps/search/?api=1&query=Circles%20House%20Coliving%20Coworking%20Barcelona";

/**
 * A slow, readable desktop loop. Mobile keeps the native swipe/snap row used elsewhere on the
 * site. Editorial sourceUrl values win; the Google business listing keeps legacy testimonials
 * useful until their individual source links are completed in Wix.
 */
export function TestimonialsCarousel({ testimonials }: { testimonials: Testimonial[] }) {
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const viewportId = useId();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const drag = useRef({ active: false, moved: false, startX: 0, startScroll: 0 });

  useAutoDrift(viewportRef, desktop);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!desktop || event.pointerType !== "mouse" || event.button !== 0 || !viewportRef.current) return;
    drag.current = { active: true, moved: false, startX: event.clientX, startScroll: viewportRef.current.scrollLeft };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const viewport = viewportRef.current;
    const state = drag.current;
    if (!viewport || !state.active) return;
    const delta = event.clientX - state.startX;
    if (!state.moved && Math.abs(delta) > DRAG_THRESHOLD) {
      state.moved = true;
      setDragging(true);
      viewport.setPointerCapture(event.pointerId);
    }
    if (state.moved) viewport.scrollLeft = state.startScroll - delta;
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current.active) return;
    drag.current.active = false;
    setDragging(false);
    if (viewportRef.current?.hasPointerCapture(event.pointerId)) viewportRef.current.releasePointerCapture(event.pointerId);
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!drag.current.moved) return;
    event.preventDefault();
    event.stopPropagation();
    drag.current.moved = false;
  }

  function move(direction: 1 | -1) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const card = viewport.querySelector(".testimonial-group:not([aria-hidden]) figure");
    scrollByCard(viewport, direction, card);
  }

  const group = (copy: "before" | "main" | "after") => (
    <div
      className={`testimonial-group pr-12 lg:pl-6 ${copy === "main" ? "flex" : "hidden lg:flex"}`}
      aria-hidden={copy === "main" ? undefined : true}
    >
      {testimonials.map((testimonial, index) => (
        <TestimonialCard
          key={`${copy}-${testimonial.author}-${index}`}
          testimonial={testimonial}
          hidden={copy !== "main"}
        />
      ))}
    </div>
  );

  return (
    <div className="mt-8 lg:mt-10">
      {testimonials.length > 1 && (
        <div className="flex justify-end gap-4 px-4 lg:px-6">
          <InteractiveButton
            onClick={() => move(-1)}
            aria-controls={viewportId}
            aria-label="Previous review"
            className="flex h-8.5 w-12 items-center justify-center rounded-full bg-black text-white"
          >
            <IconArrowNarrowLeft aria-hidden size={17} />
          </InteractiveButton>
          <InteractiveButton
            onClick={() => move(1)}
            aria-controls={viewportId}
            aria-label="Next review"
            className="flex h-8.5 w-12 items-center justify-center rounded-full bg-black text-white"
          >
            <IconArrowNarrowRight aria-hidden size={17} />
          </InteractiveButton>
        </div>
      )}

      <div
        ref={viewportRef}
        id={viewportId}
        role="region"
        aria-roledescription="carousel"
        aria-label="Member reviews. Swipe or drag to browse."
        className={`scrollbar-none mt-6 snap-x scroll-px-4 overflow-x-auto px-4 lg:mt-8 lg:snap-none lg:scroll-px-0 lg:px-0 ${dragging ? "cursor-grabbing select-none" : "lg:cursor-grab"}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={onClickCapture}
      >
        <div className="flex w-max lg:px-0">
          {group("before")}
          {group("main")}
          {group("after")}
        </div>
      </div>
    </div>
  );
}

function TestimonialCard({ testimonial, hidden }: { testimonial: Testimonial; hidden: boolean }) {
  const href = testimonial.href || GOOGLE_REVIEWS_URL;
  return (
    <figure className="flex min-h-[272px] w-[313px] shrink-0 snap-start flex-col border-r border-black/12 pr-6 not-first:pl-12 box-content lg:w-[405px]">
      <blockquote className="line-clamp-4 font-display text-[1.25rem] leading-[1.1]">{testimonial.quote}</blockquote>
      <figcaption className="mt-auto flex items-end gap-4 pt-10">
        <div className="min-w-0 flex-1 text-[0.9375rem] leading-[1.45]">
          <p>{testimonial.author}</p>
          <p className="text-black/50">{testimonial.source}</p>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          tabIndex={hidden ? -1 : undefined}
          aria-label={`View the source of ${testimonial.author}'s review`}
          className="group/source flex h-8.5 shrink-0 items-center gap-2 rounded-full bg-black px-4 text-[0.75rem] text-white outline-offset-3 transition-colors focus-visible:outline-2 focus-visible:outline-black"
        >
          <span>View</span>
          <IconArrowUpRight className="transition-transform group-hover/source:-translate-y-0.5 group-hover/source:translate-x-0.5 group-focus-visible/source:-translate-y-0.5 group-focus-visible/source:translate-x-0.5" size={14} stroke={1.75} />
        </a>
      </figcaption>
    </figure>
  );
}

function useAutoDrift(viewportRef: { current: HTMLDivElement | null }, enabled: boolean) {
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !enabled) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canDrift = !reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const groups = [...viewport.querySelectorAll<HTMLElement>(".testimonial-group")];
    const groupWidth = () => groups[1]?.offsetWidth ?? 0;
    let position = 0;
    let lastWritten = -1;
    let lastTime = performance.now();
    let resumeAt = 0;
    let hovered = false;
    let frame = 0;

    const write = (next: number) => {
      position = wrapLoop(next, groupWidth());
      viewport.scrollLeft = position;
      lastWritten = viewport.scrollLeft;
    };

    write(groupWidth());

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (Math.abs(viewport.scrollLeft - lastWritten) > 1) {
        resumeAt = now + RESUME_AFTER_MS;
        write(viewport.scrollLeft);
      } else if (canDrift && !hovered && now > resumeAt && !viewport.matches(":focus-within")) {
        write(position + DRIFT_SPEED * dt);
      }
      frame = requestAnimationFrame(tick);
    };

    const onEnter = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "mouse") hovered = true;
    };
    const onLeave = () => {
      hovered = false;
      resumeAt = performance.now() + RESUME_AFTER_MS;
    };
    viewport.addEventListener("pointerenter", onEnter);
    viewport.addEventListener("pointerleave", onLeave);

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting) {
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(viewport);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      viewport.scrollLeft = 0;
      viewport.removeEventListener("pointerenter", onEnter);
      viewport.removeEventListener("pointerleave", onLeave);
    };
  }, [viewportRef, enabled]);
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

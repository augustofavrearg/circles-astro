import { IconArrowNarrowLeft, IconArrowNarrowRight, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { HomePage, Link, Space } from "@/domain/content";
import { alternatingMediaPlaceholder, mediaPlaceholderClass, USE_MEDIA_PLACEHOLDERS } from "@/config/media";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";
import { centerFocus, focusStyle, wrapLoop } from "@/lib/center-focus";
import { scrollByCard } from "@/lib/scroll-by-card";
import { PlaceDialog, type Place } from "./PlaceDialog";
import { InteractiveButton } from "@/components/ui/InteractiveButton";

type SizedSpace = HomePage["network"]["spaces"][number];

/**
 * Every card shares one size. Below lg it matches the events and posts carousels (389px, capped to
 * the screen so the next card peeks in); on desktop 420px.
 */
const CARD = { card: "w-[389px] max-w-[calc(100vw-3rem)] snap-start lg:w-[420px] lg:max-w-none", image: "h-[460px]" };
/** Desktop only: below this width the carousel is a plain swipeable row like the other carousels. */
const DESKTOP_QUERY = "(min-width: 64rem)";
/** Desktop auto-drift speed, in pixels per second: slow enough to read. */
const DRIFT_SPEED = 40;
/** How long the drift waits after the visitor drags, swipes or presses a key. */
const RESUME_AFTER_MS = 2500;
/** Pointer travel (px) after which a press counts as a drag rather than a click. */
const DRAG_THRESHOLD = 6;
/** Inertia keeps this fraction of its speed per second: a short glide, then the nearest card centres. */
const FRICTION = 0.002;
/** Below this speed (px/s) the glide hands over to smooth centring. */
const SETTLE_SPEED = 60;

/**
 * Spaces carousel.
 * Mobile/tablet (< lg): the same swipeable row as the events and posts carousels — snapping cards,
 * the next one peeking in, no loop, no scaling, no auto motion.
 * Desktop: an endless row of equal cards (three identical groups; the middle one is the real,
 * focusable copy). The card nearest the centre grows while the others shrink and dim; it drifts
 * slowly right to left and can be moved by dragging with the mouse, trackpad/shift+wheel or the
 * arrow keys; the drift pauses on hover, focus, interaction or the pause button.
 * Reduced motion: no drift and no scaling, just a scrollable row.
 */
export function SpacesCarousel({ spaces, defaultCta, children }: { spaces: SizedSpace[]; defaultCta: Link; children?: ReactNode }) {
  const [selected, setSelected] = useState<Place | null>(null);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const viewportId = useId();
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const motion = useCarouselMotion(viewportRef, pausedRef, desktop);
  const drag = useRef({ active: false, startX: 0, startScroll: 0, lastX: 0, lastTime: 0, velocity: 0, moved: false });

  function open(space: Space) {
    const { title, image, access, category, address, description, details } = space;
    setSelected({ title, image, access, category, address, details: { ...details, about: details?.about ?? description } });
  }

  // Mouse drag (touch and pen keep native scrolling, which feels better on phones).
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!desktop || event.pointerType !== "mouse" || event.button !== 0 || !viewportRef.current) return;
    drag.current = { active: true, startX: event.clientX, startScroll: viewportRef.current.scrollLeft, lastX: event.clientX, lastTime: performance.now(), velocity: 0, moved: false };
    motion.interact();
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    const viewport = viewportRef.current;
    if (!state.active || !viewport) return;
    const delta = event.clientX - state.startX;
    if (!state.moved && Math.abs(delta) > DRAG_THRESHOLD) {
      state.moved = true;
      setDragging(true);
      viewport.setPointerCapture(event.pointerId);
    }
    if (!state.moved) return;
    const now = performance.now();
    state.velocity = (event.clientX - state.lastX) / Math.max(now - state.lastTime, 1);
    state.lastX = event.clientX;
    state.lastTime = now;
    motion.setPosition(state.startScroll - delta);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state.active) return;
    state.active = false;
    setDragging(false);
    if (viewportRef.current?.hasPointerCapture(event.pointerId)) viewportRef.current.releasePointerCapture(event.pointerId);
    if (state.moved) motion.fling(-state.velocity * 1000);
  }

  // A drag must not also open the card it started on.
  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!drag.current.moved) return;
    event.preventDefault();
    event.stopPropagation();
    drag.current.moved = false;
  }

  // Arrow buttons: the desktop loop centres the next card; the mobile row scrolls by one card.
  function move(direction: 1 | -1) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    if (desktop) motion.step(direction);
    else scrollByCard(viewport, direction, viewport.querySelector(".spaces-group:not([aria-hidden]) .spaces-card"));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!desktop || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return;
    event.preventDefault();
    motion.step(event.key === "ArrowRight" ? 1 : -1);
  }

  const group = (copy: "before" | "main" | "after") => (
    <div
      className={`spaces-group items-center gap-4 lg:gap-12 lg:pr-12 ${copy === "main" ? "flex" : "hidden lg:flex"}`}
      aria-hidden={copy === "main" ? undefined : true}
    >
      {spaces.map((space, index) => (
        <SpaceCard key={`${copy}-${space.title}`} space={space} index={index} onOpen={open} hidden={copy !== "main"} />
      ))}
    </div>
  );

  return (
    <>
      <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-end lg:gap-4 lg:pr-6">
        <div className="w-full min-w-0 lg:flex-1">{children}</div>
        {spaces.length > 1 && (
          <div className="flex shrink-0 items-center gap-4 lg:mb-2">
            <InteractiveButton
              onClick={() => setPaused((value) => !value)}
              aria-pressed={paused}
              aria-label={paused ? "Play the spaces carousel" : "Pause the spaces carousel"}
              className="spaces-toggle size-8.5 shrink-0 items-center justify-center rounded-full border border-black/20"
            >
              {paused ? <IconPlayerPlay size={15} stroke={1.75} /> : <IconPlayerPause size={15} stroke={1.75} />}
            </InteractiveButton>
            <InteractiveButton onClick={() => move(-1)} aria-controls={viewportId} aria-label="Previous space" className="flex h-8.5 w-12 items-center justify-center rounded-full bg-black text-white">
              <IconArrowNarrowLeft size={17} />
            </InteractiveButton>
            <InteractiveButton onClick={() => move(1)} aria-controls={viewportId} aria-label="Next space" className="flex h-8.5 w-12 items-center justify-center rounded-full bg-black text-white">
              <IconArrowNarrowRight size={17} />
            </InteractiveButton>
          </div>
        )}
      </div>
      {/* Vertical padding leaves room for the focused card to grow and lift without being clipped. */}
      <div
        ref={viewportRef}
        id={viewportId}
        role="region"
        aria-roledescription="carousel"
        aria-label="Circles House spaces. Drag, swipe or use the arrow keys to browse."
        tabIndex={0}
        className="spaces-viewport scrollbar-none mt-20 snap-x scroll-px-4 overflow-x-auto pb-3 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 lg:mt-12 lg:snap-none lg:scroll-px-0 lg:pt-10 lg:pb-12"
        data-dragging={dragging ? "" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
        onWheel={() => motion.interact()}
        onTouchStart={() => motion.interact()}
      >
        <div className="spaces-track flex w-max items-center px-4 lg:px-0">
          {group("before")}
          {group("main")}
          {group("after")}
        </div>
      </div>

      <PlaceDialog place={selected} onClose={() => setSelected(null)} defaultCta={defaultCta} />
    </>
  );
}

function SpaceCard({ space, index, onOpen, hidden }: { space: SizedSpace; index: number; onOpen: (space: Space) => void; hidden: boolean }) {
  const showPlaceholder = USE_MEDIA_PLACEHOLDERS || !space.image;
  return (
    <article className={`spaces-card group shrink-0 ${CARD.card}`} style={{ "--enter-index": Math.min(index, 6) } as CSSProperties}>
      <p className="mb-1.5 flex gap-2 text-detail uppercase">
        {space.category}
        {space.comingSoon && <span className="text-red">Coming soon</span>}
      </p>
      <InteractiveButton
        motion="card"
        onClick={() => onOpen(space)}
        aria-haspopup="dialog"
        tabIndex={hidden ? -1 : undefined}
        draggable={false}
        className={`spaces-card-media relative block w-full overflow-hidden text-left text-white ${CARD.image}`}
      >
        {showPlaceholder ? (
          <span aria-hidden className={`absolute inset-0 ${mediaPlaceholderClass(alternatingMediaPlaceholder(index))}`} />
        ) : (
          <img
            src={wixImageUrl(space.image, 840)}
            srcSet={wixImageSrcSet(space.image)}
            sizes="420px"
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="spaces-card-image absolute inset-0 size-full object-cover"
          />
        )}
        <span className="spaces-card-shade absolute inset-0 bg-linear-to-b from-black/0 from-55% to-black/40" />
        <span className="absolute inset-x-0 bottom-0 flex flex-col p-4">
          <span className="spaces-card-title font-display text-h4">{space.title}</span>
          {/* Hover/focus preview: collapses to zero height until the card is hovered or focused. */}
          {(space.description || space.access || space.address) && (
            <span className="spaces-card-preview grid">
              <span className="min-h-0 overflow-hidden">
                {space.description && <span className="mt-2 line-clamp-3 block text-[0.875rem] leading-[1.4] text-white/90">{space.description}</span>}
                {(space.access || space.address) && (
                  <span className="mt-2 block text-detail uppercase text-white/70">
                    {[space.access, space.address].filter(Boolean).join(" · ")}
                  </span>
                )}
                <span className="mt-3 inline-flex items-center gap-1.5 text-detail uppercase">
                  View details <IconArrowNarrowRight size={14} stroke={1.75} aria-hidden="true" />
                </span>
              </span>
            </span>
          )}
        </span>
      </InteractiveButton>
    </article>
  );
}

type CarouselMotion = {
  /** Records a manual interaction: the drift waits before resuming. */
  interact(): void;
  /** Jumps to a scroll position (dragging). */
  setPosition(position: number): void;
  /** Continues with inertia (px/s), then centres the nearest card. */
  fling(velocity: number): void;
  /** Centres the next (1) or previous (-1) card. */
  step(direction: 1 | -1): void;
};

/**
 * One animation loop for the whole carousel while it is on screen: keeps the scroll inside the
 * middle copy (endless loop), drifts on desktop, plays drag inertia and smooth centring, and scales
 * every card by its distance to the centre.
 */
function useCarouselMotion(viewportRef: { current: HTMLDivElement | null }, pausedRef: { current: boolean }, enabled: boolean): CarouselMotion {
  const api = useRef<CarouselMotion>({ interact() {}, setPosition() {}, fling() {}, step() {} });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !enabled) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canDrift = !reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const groups = [...viewport.querySelectorAll<HTMLElement>(".spaces-group")];
    const cards = [...viewport.querySelectorAll<HTMLElement>(".spaces-card")];
    const groupWidth = () => groups[1]?.offsetWidth ?? 0;

    let position = 0; // our own float position: browsers may round scrollLeft
    let lastWritten = -1;
    let lastTime = performance.now();
    let resumeAt = 0;
    let velocity = 0; // inertia, px/s
    let target: number | null = null; // smooth centring destination
    let hovered = false;
    let pointerDown = false;
    let nativeScrollAt = 0; // last time native scrolling (wheel/trackpad/touch) moved the row
    let frame = 0;

    /** Moves the row; when the loop wraps by one group, the centring destination moves with it. */
    const write = (next: number) => {
      const wrapped = wrapLoop(next, groupWidth());
      if (target !== null) target += wrapped - next;
      position = wrapped;
      viewport.scrollLeft = position;
      lastWritten = viewport.scrollLeft;
    };

    /** Signed distance from the viewport centre to the nearest card centre (or the next one in a direction). */
    const cardOffset = (direction: -1 | 0 | 1 = 0) => {
      const center = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
      const offsets = cards
        .filter((card) => card.offsetWidth > 0)
        .map((card) => {
          const rect = card.getBoundingClientRect();
          return rect.left + rect.width / 2 - center;
        })
        .filter((offset) => (direction > 0 ? offset > 8 : direction < 0 ? offset < -8 : true))
        .sort((a, b) => Math.abs(a) - Math.abs(b));
      return offsets[0] ?? 0;
    };

    // Start on the real (middle) copy.
    write(groupWidth());

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Native scrolling (touch, trackpad, wheel) moved the row: adopt it and keep it in the loop.
      if (Math.abs(viewport.scrollLeft - lastWritten) > 1) {
        target = null;
        velocity = 0;
        nativeScrollAt = now;
        write(viewport.scrollLeft);
      } else if (nativeScrollAt && now - nativeScrollAt > 160 && !pointerDown && !coarse) {
        // Trackpad or wheel stopped: centre the nearest card (touch devices use CSS snapping).
        nativeScrollAt = 0;
        target = position + cardOffset();
      }

      if (Math.abs(velocity) > SETTLE_SPEED) {
        write(position + velocity * dt);
        velocity *= Math.pow(FRICTION, dt);
        if (Math.abs(velocity) <= SETTLE_SPEED) {
          velocity = 0;
          target = position + cardOffset();
        }
      } else if (target !== null) {
        const remaining = target - position;
        if (Math.abs(remaining) < 0.5) {
          target = null;
        } else {
          write(position + remaining * Math.min(1, dt * 8));
        }
      } else if (canDrift && !pausedRef.current && !hovered && now > resumeAt && !viewport.matches(":focus-within")) {
        write(position + DRIFT_SPEED * dt);
      }

      if (!reducedMotion) {
        const bounds = viewport.getBoundingClientRect();
        const center = bounds.left + bounds.width / 2;
        for (const card of cards) {
          const rect = card.getBoundingClientRect();
          if (rect.width === 0 || rect.right < bounds.left - rect.width || rect.left > bounds.right + rect.width) continue;
          const { scale, opacity } = focusStyle(centerFocus(rect.left + rect.width / 2, center, bounds.width / 2));
          card.style.setProperty("--focus-scale", String(scale));
          card.style.setProperty("--focus-opacity", String(opacity));
        }
      }
      frame = requestAnimationFrame(tick);
    };

    const interact = () => {
      resumeAt = performance.now() + RESUME_AFTER_MS;
    };
    api.current = {
      interact,
      setPosition(next) {
        interact();
        velocity = 0;
        target = null;
        write(next);
      },
      fling(next) {
        interact();
        velocity = Math.abs(next) > SETTLE_SPEED ? next : 0;
        if (velocity === 0) target = position + cardOffset();
      },
      step(direction) {
        interact();
        velocity = 0;
        target = position + cardOffset(direction);
      },
    };

    const onEnter = (event: globalThis.PointerEvent) => {
      if (event.pointerType === "mouse") hovered = true;
    };
    const onLeave = () => {
      hovered = false;
    };
    const onDown = () => {
      pointerDown = true;
    };
    const onUp = () => {
      pointerDown = false;
    };
    viewport.addEventListener("pointerenter", onEnter);
    viewport.addEventListener("pointerleave", onLeave);
    viewport.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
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
      api.current = { interact() {}, setPosition() {}, fling() {}, step() {} };
      // Leaving desktop (resize): back to a plain row at the start, at full size.
      for (const card of cards) {
        card.style.removeProperty("--focus-scale");
        card.style.removeProperty("--focus-opacity");
      }
      viewport.scrollLeft = 0;
      viewport.removeEventListener("pointerenter", onEnter);
      viewport.removeEventListener("pointerleave", onLeave);
      viewport.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [viewportRef, pausedRef, enabled]);

  return {
    interact: () => api.current.interact(),
    setPosition: (position) => api.current.setPosition(position),
    fling: (velocity) => api.current.fling(velocity),
    step: (direction) => api.current.step(direction),
  };
}

/** Tracks a media query (false during SSR and the first render, so markup matches the server). */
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

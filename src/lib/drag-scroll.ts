/**
 * The one mouse-drag behaviour shared by every horizontal carousel on the site.
 *
 * - Mouse only: touch and pen keep native swiping and CSS snapping.
 * - A press becomes a drag after DRAG_THRESHOLD px; shorter presses stay ordinary clicks, and a
 *   real drag never also clicks the card it started on.
 * - The track follows the pointer incrementally, so endless carousels that jump between copies
 *   while scrolling keep following the hand.
 * - Releasing keeps the movement with inertia (same friction everywhere), then CSS snapping settles
 *   the nearest card.
 * - While dragging or gliding the track carries `data-dragging`; global.css turns snapping off and
 *   shows the grabbing cursor (see "Carousel drag").
 *
 * A carousel that owns its scroll position (the spaces loop) passes `scrollBy` and `fling` to
 * route the movement through its own engine instead.
 *
 * Kept free of the "@/" alias so Vitest can import it.
 */

export const DRAG_THRESHOLD = 6;
/** Inertia keeps this fraction of its speed per second. */
export const FRICTION = 0.002;
/** Below this speed (px/s) the glide stops and snapping takes over. */
export const SETTLE_SPEED = 60;
/** Only pointer movement from this recent window (ms) counts towards the release speed. */
const VELOCITY_WINDOW_MS = 100;

export type DragSample = { x: number; time: number };

/**
 * Scroll speed (px/s) at release from recent pointer samples. Dragging the pointer left scrolls
 * forwards, so the result is the opposite of the pointer's speed. A pause before releasing gives 0.
 */
export function releaseVelocity(samples: DragSample[], now: number): number {
  const recent = samples.filter((sample) => now - sample.time <= VELOCITY_WINDOW_MS);
  if (recent.length < 2) return 0;
  const first = recent[0];
  const last = recent[recent.length - 1];
  const elapsed = last.time - first.time;
  if (elapsed <= 0) return 0;
  return -((last.x - first.x) / elapsed) * 1000;
}

/** Speed after `seconds` of friction. */
export function decay(velocity: number, seconds: number): number {
  return velocity * Math.pow(FRICTION, seconds);
}

export type DragScrollOptions = {
  /** Moves the track by `delta` px (positive = forwards). Default: `track.scrollLeft += delta`. */
  scrollBy?: (delta: number) => void;
  /** Continues after release with `velocity` px/s. Default: built-in inertia on scrollLeft. */
  fling?: (velocity: number) => void;
  /** A drag started (e.g. pause an auto-drifting carousel). */
  onStart?: () => void;
  /** Return false to ignore a press (e.g. a carousel that only drags on desktop). */
  enabled?: () => boolean;
};

/** Attaches the shared mouse drag to `track`; returns the cleanup function. */
export function attachDragScroll(track: HTMLElement, options: DragScrollOptions = {}): () => void {
  const state = { active: false, moved: false, pointerId: -1, lastX: 0, startX: 0, samples: [] as DragSample[] };
  let glide = 0;

  const scrollBy = options.scrollBy ?? ((delta: number) => {
    track.scrollLeft += delta;
  });

  const stopGlide = () => {
    cancelAnimationFrame(glide);
    glide = 0;
  };

  const settle = () => {
    stopGlide();
    delete track.dataset.dragging;
  };

  const defaultFling = (initial: number) => {
    if (Math.abs(initial) <= SETTLE_SPEED || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      settle();
      return;
    }
    let velocity = initial;
    let last = performance.now();
    const step = (now: number) => {
      const seconds = Math.min((now - last) / 1000, 0.05);
      last = now;
      const before = track.scrollLeft;
      scrollBy(velocity * seconds);
      velocity = decay(velocity, seconds);
      // Stop when slow enough or when the track hits an edge.
      if (Math.abs(velocity) <= SETTLE_SPEED || (seconds > 0 && track.scrollLeft === before)) settle();
      else glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if (options.enabled && !options.enabled()) return;
    settle();
    state.active = true;
    state.moved = false;
    state.pointerId = event.pointerId;
    state.startX = event.clientX;
    state.lastX = event.clientX;
    state.samples = [{ x: event.clientX, time: event.timeStamp }];
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!state.active || event.pointerId !== state.pointerId) return;
    if (!state.moved) {
      if (Math.abs(event.clientX - state.startX) <= DRAG_THRESHOLD) return;
      state.moved = true;
      track.dataset.dragging = "";
      track.setPointerCapture(event.pointerId);
      options.onStart?.();
    }
    event.preventDefault();
    scrollBy(state.lastX - event.clientX);
    state.lastX = event.clientX;
    state.samples.push({ x: event.clientX, time: event.timeStamp });
    if (state.samples.length > 20) state.samples.shift();
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!state.active || event.pointerId !== state.pointerId) return;
    state.active = false;
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    if (!state.moved) return;
    const velocity = event.type === "pointercancel" ? 0 : releaseVelocity(state.samples, event.timeStamp);
    if (options.fling) {
      delete track.dataset.dragging;
      options.fling(velocity);
    } else {
      defaultFling(velocity);
    }
  };

  // A drag must not also open the card it started on.
  const onClick = (event: MouseEvent) => {
    if (!state.moved) return;
    event.preventDefault();
    event.stopPropagation();
    state.moved = false;
  };

  // Wheel, trackpad or touch take over from a glide.
  const onTakeOver = () => {
    if (glide) settle();
  };
  const onDragStart = (event: DragEvent) => event.preventDefault();

  track.dataset.dragScroll = "";
  track.addEventListener("pointerdown", onPointerDown);
  track.addEventListener("pointermove", onPointerMove);
  track.addEventListener("pointerup", onPointerUp);
  track.addEventListener("pointercancel", onPointerUp);
  track.addEventListener("click", onClick, true);
  track.addEventListener("dragstart", onDragStart);
  track.addEventListener("wheel", onTakeOver, { passive: true });
  track.addEventListener("touchstart", onTakeOver, { passive: true });

  return () => {
    settle();
    delete track.dataset.dragScroll;
    track.removeEventListener("pointerdown", onPointerDown);
    track.removeEventListener("pointermove", onPointerMove);
    track.removeEventListener("pointerup", onPointerUp);
    track.removeEventListener("pointercancel", onPointerUp);
    track.removeEventListener("click", onClick, true);
    track.removeEventListener("dragstart", onDragStart);
    track.removeEventListener("wheel", onTakeOver);
    track.removeEventListener("touchstart", onTakeOver);
  };
}

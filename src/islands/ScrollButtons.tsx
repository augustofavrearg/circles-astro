import { IconArrowNarrowLeft, IconArrowNarrowRight } from "@tabler/icons-react";
import { useEffect } from "react";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { scrollByCard } from "@/lib/scroll-by-card";

const DRAG_THRESHOLD = 6;

/**
 * Previous / next pills that scroll a track by its id (a static Astro track or one inside an island).
 * `byCard`: move exactly one card per press instead of most of the visible width.
 * Mouse drag is enabled by default so every horizontal carousel shares the same interaction.
 * `mouseDrag`: opt out only for tracks that must preserve a different pointer behaviour.
 */
export function ScrollButtons({
  targetId,
  label,
  className = "",
  byCard = false,
  cardSelector,
  mouseDrag = true,
}: {
  targetId: string;
  label: string;
  className?: string;
  byCard?: boolean;
  cardSelector?: string;
  mouseDrag?: boolean;
}) {
  useMouseDrag(targetId, mouseDrag);

  function move(direction: 1 | -1) {
    const track = document.getElementById(targetId);
    if (!track) return;
    if (byCard) scrollByCard(track, direction, cardSelector ? track.querySelector(cardSelector) : undefined);
    else track.scrollBy({ left: direction * Math.min(track.clientWidth * 0.9, 564), behavior: "smooth" });
  }

  return (
    <div className={`flex gap-4 ${className}`}>
      <InteractiveButton onClick={() => move(-1)} aria-controls={targetId} aria-label={`Previous ${label}`} className="flex h-8.5 w-12 items-center justify-center rounded-full bg-black text-white">
        <IconArrowNarrowLeft size={17} />
      </InteractiveButton>
      <InteractiveButton onClick={() => move(1)} aria-controls={targetId} aria-label={`Next ${label}`} className="flex h-8.5 w-12 items-center justify-center rounded-full bg-black text-white">
        <IconArrowNarrowRight size={17} />
      </InteractiveButton>
    </div>
  );
}

/** Adds mouse-only grab scrolling while preserving native touch scrolling and ordinary link clicks. */
function useMouseDrag(targetId: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const track = document.getElementById(targetId);
    if (!track) return;
    const state = { active: false, moved: false, pointerId: -1, startX: 0, startScroll: 0 };

    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      state.active = true;
      state.moved = false;
      state.pointerId = event.pointerId;
      state.startX = event.clientX;
      state.startScroll = track.scrollLeft;
    };

    const onPointerMove = (event: globalThis.PointerEvent) => {
      if (!state.active || event.pointerId !== state.pointerId) return;
      const delta = event.clientX - state.startX;
      if (!state.moved && Math.abs(delta) > DRAG_THRESHOLD) {
        state.moved = true;
        track.dataset.dragging = "";
        track.setPointerCapture(event.pointerId);
      }
      if (!state.moved) return;
      event.preventDefault();
      track.scrollLeft = state.startScroll - delta;
    };

    const finish = (event: globalThis.PointerEvent) => {
      if (!state.active || event.pointerId !== state.pointerId) return;
      state.active = false;
      delete track.dataset.dragging;
      if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    };

    const onClick = (event: globalThis.MouseEvent) => {
      if (!state.moved) return;
      event.preventDefault();
      event.stopPropagation();
      state.moved = false;
    };

    const onDragStart = (event: globalThis.DragEvent) => event.preventDefault();
    track.addEventListener("pointerdown", onPointerDown);
    track.addEventListener("pointermove", onPointerMove);
    track.addEventListener("pointerup", finish);
    track.addEventListener("pointercancel", finish);
    track.addEventListener("click", onClick, true);
    track.addEventListener("dragstart", onDragStart);

    return () => {
      delete track.dataset.dragging;
      track.removeEventListener("pointerdown", onPointerDown);
      track.removeEventListener("pointermove", onPointerMove);
      track.removeEventListener("pointerup", finish);
      track.removeEventListener("pointercancel", finish);
      track.removeEventListener("click", onClick, true);
      track.removeEventListener("dragstart", onDragStart);
    };
  }, [enabled, targetId]);
}

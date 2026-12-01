import { IconArrowNarrowLeft, IconArrowNarrowRight } from "@tabler/icons-react";
import { useEffect } from "react";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { scrollToAdjacentCard } from "@/lib/scroll-by-card";
import { attachDragScroll } from "@/lib/drag-scroll";

/**
 * Previous / next pills that scroll a track by its id (a static Astro track or one inside an island).
 * `byCard`: move exactly one card per press instead of most of the visible width.
 * Mouse drag (lib/drag-scroll) is on by default so every horizontal carousel drags the same way.
 * `mouseDrag`: opt out only for tracks that must preserve a different pointer behaviour.
 */
export function ScrollButtons({
  targetId,
  label,
  className = "",
  byCard = true,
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
    if (byCard) scrollToAdjacentCard(track, direction, cardSelector ? track.querySelectorAll(cardSelector) : track.children);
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

/** The shared mouse drag (lib/drag-scroll) on a track rendered outside this island. */
function useMouseDrag(targetId: string, enabled: boolean) {
  useEffect(() => {
    const track = enabled ? document.getElementById(targetId) : null;
    return track ? attachDragScroll(track) : undefined;
  }, [enabled, targetId]);
}

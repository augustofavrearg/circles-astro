import { IconArrowNarrowRight, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import type { HomePage, Link, Space } from "@/domain/content";
import { alternatingMediaPlaceholder, mediaPlaceholderClass, USE_MEDIA_PLACEHOLDERS } from "@/config/media";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";
import { PlaceDialog, type Place } from "./PlaceDialog";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { centerFocus, focusStyle } from "@/lib/center-focus";

type SizedSpace = HomePage["network"]["spaces"][number];

/**
 * Figma card sizes: the mix of large, medium and small cards keeps the asymmetric rhythm. On narrow
 * screens cards are capped to the viewport minus margins so the focused (scaled-up) card fits whole.
 */
const SIZES: Record<SizedSpace["size"], { card: string; image: string }> = {
  large: { card: "w-[min(540px,calc(100vw-4rem))]", image: "h-[488px]" },
  medium: { card: "w-[min(316px,calc(100vw-4rem))]", image: "h-[388px]" },
  small: { card: "w-[min(316px,calc(100vw-4rem))]", image: "h-[232px]" },
};

/** Seconds each card takes to drift past on desktop: slow enough to read, never rushed. */
const SECONDS_PER_CARD = 9;

/**
 * Spaces carousel. Desktop: the cards drift slowly right to left in an endless loop (a second,
 * hidden copy closes the loop), pausing on hover, keyboard focus or the pause button. Mobile and
 * reduced motion: a swipeable row that snaps card by card. Motion lives in .spaces-* (global.css).
 * The card nearest the centre grows while the others shrink and dim (useCenterFocus), and hovering
 * a card reveals a short preview before opening its details.
 */
export function SpacesCarousel({ spaces, defaultCta, children }: { spaces: SizedSpace[]; defaultCta: Link; children?: ReactNode }) {
  const [selected, setSelected] = useState<Place | null>(null);
  const [paused, setPaused] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  useCenterFocus(viewportRef);

  function open(space: Space) {
    const { title, image, access, category, address, description, details } = space;
    setSelected({ title, image, access, category, address, details: { ...details, about: details?.about ?? description } });
  }

  const cards = (copy: "main" | "loop") =>
    spaces.map((space, index) => (
      <SpaceCard key={`${copy}-${space.title}`} space={space} index={index} onOpen={open} hidden={copy === "loop"} />
    ));

  return (
    <>
      <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-end lg:gap-4 lg:pr-6">
        <div className="w-full min-w-0 lg:flex-1">{children}</div>
        {spaces.length > 1 && (
          <InteractiveButton
            onClick={() => setPaused((value) => !value)}
            aria-pressed={paused}
            aria-label={paused ? "Play the spaces carousel" : "Pause the spaces carousel"}
            className="spaces-toggle size-8.5 shrink-0 items-center justify-center rounded-full border border-black/20 lg:mb-2"
          >
            {paused ? <IconPlayerPlay size={15} stroke={1.75} /> : <IconPlayerPause size={15} stroke={1.75} />}
          </InteractiveButton>
        )}
      </div>
      <div
        ref={viewportRef}
        className="spaces-viewport scrollbar-none mt-20 snap-x snap-mandatory scroll-px-4 overflow-x-auto pt-8 pb-10 lg:mt-12 lg:pl-6"
        data-paused={paused ? "" : undefined}
        style={{ "--spaces-duration": `${Math.max(spaces.length, 3) * SECONDS_PER_CARD}s` } as CSSProperties}
      >
        {/* Vertical padding leaves room for the focused card to grow and lift without being clipped. */}
        {/* Both groups are identical (cards + trailing gap), so drifting by -50% loops seamlessly. */}
        <div className="spaces-track flex w-max items-center px-4 lg:px-0">
          <div className="spaces-group flex items-center gap-12 lg:pr-12">{cards("main")}</div>
          {/* Desktop loop only: an identical copy (hidden from assistive tech, untabbable) so the drift never shows a gap. */}
          <div className="spaces-group spaces-loop items-center gap-12 lg:pr-12" aria-hidden="true">{cards("loop")}</div>
        </div>
      </div>

      <PlaceDialog place={selected} onClose={() => setSelected(null)} defaultCta={defaultCta} />
    </>
  );
}

function SpaceCard({ space, index, onOpen, hidden }: { space: SizedSpace; index: number; onOpen: (space: Space) => void; hidden: boolean }) {
  const size = SIZES[space.size];
  const showPlaceholder = USE_MEDIA_PLACEHOLDERS || !space.image;
  return (
    <article className={`spaces-card group shrink-0 snap-start ${size.card}`} style={{ "--enter-index": Math.min(index, 6) } as CSSProperties}>
      <p className="mb-1.5 flex gap-2 text-detail uppercase">
        {space.category}
        {space.comingSoon && <span className="text-red">Coming soon</span>}
      </p>
      <InteractiveButton
        motion="card"
        onClick={() => onOpen(space)}
        aria-haspopup="dialog"
        tabIndex={hidden ? -1 : undefined}
        className={`spaces-card-media relative block w-full overflow-hidden text-left text-white ${size.image}`}
      >
        {showPlaceholder ? (
          <span aria-hidden className={`absolute inset-0 ${mediaPlaceholderClass(alternatingMediaPlaceholder(index))}`} />
        ) : (
          <img
            src={wixImageUrl(space.image, space.size === "large" ? 960 : 640)}
            srcSet={wixImageSrcSet(space.image)}
            sizes={space.size === "large" ? "540px" : "316px"}
            alt=""
            loading="lazy"
            decoding="async"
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

/**
 * Scales and dims every card by its distance to the carousel centre, every frame while the section
 * is on screen (it follows both the desktop drift and mobile swiping). Off for reduced motion.
 */
function useCenterFocus(viewportRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = [...viewport.querySelectorAll<HTMLElement>(".spaces-card")];
    let frame = 0;

    const update = () => {
      const bounds = viewport.getBoundingClientRect();
      const center = bounds.left + bounds.width / 2;
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        if (rect.width === 0) continue; // the loop copy is not rendered on mobile
        // Layout width/offset are unaffected by the scale transform, so the measurement stays stable.
        const cardCenter = rect.left + rect.width / 2;
        const { scale, opacity } = focusStyle(centerFocus(cardCenter, center, bounds.width / 2));
        card.style.setProperty("--focus-scale", String(scale));
        card.style.setProperty("--focus-opacity", String(opacity));
      }
      frame = requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting) frame = requestAnimationFrame(update);
    });
    observer.observe(viewport);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [viewportRef]);
}

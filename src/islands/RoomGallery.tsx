import { IconArrowNarrowLeft, IconArrowNarrowRight, IconArrowsMaximize } from "@tabler/icons-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { mediaPlaceholderClass, USE_MEDIA_PLACEHOLDERS, type MediaPlaceholderTone } from "@/config/media";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { GalleryDialog } from "./GalleryDialog";

type Props = {
  images: string[];
  title: string;
  /** Size of the photo area (the thumbnails sit below it). */
  frameClass: string;
  placeholderTone?: MediaPlaceholderTone;
  /** Tags drawn over the photo (house, occupancy). */
  children?: ReactNode;
  /** Load the first photo eagerly (page heroes, where it is the largest paint). */
  eager?: boolean;
  /** `sizes` for the main photo; defaults to the half-width room cards. */
  sizes?: string;
  /** Extra classes for the thumbnail strip, e.g. page gutters on a full-bleed hero. */
  stripClass?: string;
};

/**
 * Room card gallery: the photo with previous/next arrows, a strip of thumbnails below so visitors
 * see how many photos there are, and a click on the photo opens the enlarged gallery (Figma
 * "Gallery modal", GalleryDialog) on the same photo.
 */
export function RoomGallery({ images, title, frameClass, placeholderTone = "yellow", children, eager = false, sizes = "(min-width: 1024px) 50vw, 100vw", stripClass = "px-1" }: Props) {
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const count = images.length;
  const showPlaceholder = USE_MEDIA_PLACEHOLDERS || count === 0;

  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.children[current] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    // Keep the current thumbnail visible without scrolling the page.
    const left = thumb.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft) strip.scrollTo({ left, behavior: "smooth" });
    else if (left + thumb.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: left + thumb.offsetWidth - strip.clientWidth, behavior: "smooth" });
  }, [current]);

  const arrow = "absolute top-1/2 z-10 flex h-7 w-12 -translate-y-1/2 items-center justify-center rounded-full disabled:cursor-default";

  return (
    <div className="min-w-0">
      <div className={`relative overflow-hidden ${frameClass}`}>
        {showPlaceholder ? (
          <div className={`size-full ${mediaPlaceholderClass(placeholderTone)}`} />
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-label={`Enlarge ${title} photos (photo ${current + 1} of ${count})`}
            className="room-gallery-photo group absolute inset-0 block size-full cursor-zoom-in overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
          >
            <img
              key={images[current]}
              src={wixImageUrl(images[current], 1280)}
              srcSet={wixImageSrcSet(images[current])}
              sizes={sizes}
              alt=""
              loading={eager && current === 0 ? "eager" : "lazy"}
              // React 18 only passes the lowercase attribute through (camelCase triggers an unknown-prop warning).
              {...{ fetchpriority: eager && current === 0 ? "high" : "auto" }}
              decoding="async"
              className="room-gallery-image absolute inset-0 size-full object-cover"
            />
            <span aria-hidden className="room-gallery-zoom absolute right-4 bottom-4 flex size-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-[5px]">
              <IconArrowsMaximize size={15} stroke={1.75} />
            </span>
          </button>
        )}
        {!showPlaceholder && count > 1 && (
          <>
            <InteractiveButton
              onClick={() => setCurrent((value) => value - 1)}
              disabled={current === 0}
              aria-label="Previous photo"
              className={`${arrow} left-4 bg-white text-black disabled:opacity-40 lg:left-6`}
            >
              <IconArrowNarrowLeft size={16} stroke={1.5} />
            </InteractiveButton>
            <InteractiveButton
              onClick={() => setCurrent((value) => value + 1)}
              disabled={current === count - 1}
              aria-label="Next photo"
              className={`${arrow} right-4 bg-black text-white disabled:opacity-40 lg:right-6`}
            >
              <IconArrowNarrowRight size={16} stroke={1.5} />
            </InteractiveButton>
            <p className="sr-only" aria-live="polite">Photo {current + 1} of {count}</p>
          </>
        )}
        {children}
      </div>

      {!showPlaceholder && count > 1 && (
        <div ref={stripRef} role="group" aria-label={`${title} photos`} className={`scrollbar-none flex gap-1 overflow-x-auto pt-1 ${stripClass}`}>
          {images.map((image, index) => (
            <InteractiveButton
              motion="toggle"
              key={`${image}-${index}`}
              onClick={() => setCurrent(index)}
              aria-label={`Show photo ${index + 1} of ${count}`}
              aria-pressed={index === current}
              className={`room-gallery-thumb relative h-12 w-16 shrink-0 overflow-hidden lg:h-14 lg:w-20 ${index === current ? "border-2 border-red" : ""}`}
            >
              <img src={wixImageUrl(image, 200)} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
            </InteractiveButton>
          ))}
        </div>
      )}

      <GalleryDialog images={images} title={title} open={open} startIndex={current} onClose={() => setOpen(false)} />
    </div>
  );
}

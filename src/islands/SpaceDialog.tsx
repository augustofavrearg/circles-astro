import { IconArrowNarrowLeft, IconArrowNarrowRight, IconX } from "@tabler/icons-react";
import { useEffect, useId, useState } from "react";
import type { LocationSpacePage } from "@/domain/content";
import { spaceDetails, spaceImages } from "@/domain/location-spaces";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { DropLabel } from "@/components/ui/DropLabel";
import { mediaPlaceholderClass, USE_MEDIA_PLACEHOLDERS } from "@/config/media";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";
import { GalleryDialog } from "./GalleryDialog";
import { useModalDialog } from "./useModalDialog";

type Props = { space: LocationSpacePage | null; onClose: () => void };

const overlayControl = "flex items-center justify-center rounded-full bg-black/12 text-white backdrop-blur-[5px] transition-colors hover:bg-black/30";

/**
 * Figma: "Room modal" applied to location Spaces — side panel with a photo header (location tag,
 * close, previous/next), title, red subtitle, description, a dotted detail line and amenity chips.
 * Selecting the photo opens the full gallery modal on that photo.
 */
export function SpaceDialog({ space, onClose }: Props) {
  const dialogRef = useModalDialog(Boolean(space));
  const titleId = useId();
  const [current, setCurrent] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);

  useEffect(() => {
    setCurrent(0);
    setGalleryOpen(false);
  }, [space]);

  const images = space ? spaceImages(space) : [];
  const count = images.length;
  const move = (direction: number) => setCurrent((value) => (value + direction + count) % count);
  const details = space ? spaceDetails(space) : [];
  const showCta = space?.cta && space.status === "active";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      // React propagates a nested dialog's close event to ancestors; only react to our own.
      onClose={(event) => event.target === event.currentTarget && onClose()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-[728px] bg-background p-0 backdrop:bg-black/50"
    >
      {space && (
        <div className="flex h-full flex-col">
          <div className="flex-1 overflow-y-auto">
            <div className="relative h-[260px] shrink-0 overflow-hidden bg-black/8 sm:h-[316px]">
              {USE_MEDIA_PLACEHOLDERS || count === 0 ? (
                <span aria-hidden className={`absolute inset-0 ${mediaPlaceholderClass("yellow")}`} />
              ) : (
                <InteractiveButton
                  motion="none"
                  onClick={() => setGalleryOpen(true)}
                  aria-label={`Open ${space.title} photo gallery`}
                  aria-haspopup="dialog"
                  className="absolute inset-0 block size-full cursor-zoom-in"
                >
                  <img
                    key={images[current]}
                    src={wixImageUrl(images[current], 1456)}
                    srcSet={wixImageSrcSet(images[current])}
                    sizes="(min-width: 728px) 728px, 100vw"
                    alt={`${space.title}, photo ${current + 1} of ${count}`}
                    decoding="async"
                    className="size-full object-cover"
                  />
                </InteractiveButton>
              )}

              <span className="pointer-events-none absolute top-4 left-4 rounded bg-black/40 px-4 py-2 text-[0.75rem] leading-none text-white backdrop-blur-[6px]">
                {space.location.name}
              </span>
              <InteractiveButton onClick={onClose} aria-label="Close" className={`absolute top-4 right-4 size-8 ${overlayControl}`}>
                <IconX size={16} stroke={1.75} />
              </InteractiveButton>
              {count > 1 && (
                <>
                  <InteractiveButton onClick={() => move(-1)} aria-label="Previous photo" className={`absolute top-1/2 left-4 h-8 w-12 -translate-y-1/2 ${overlayControl}`}>
                    <IconArrowNarrowLeft size={18} stroke={1.5} />
                  </InteractiveButton>
                  <InteractiveButton onClick={() => move(1)} aria-label="Next photo" className={`absolute top-1/2 right-4 h-8 w-12 -translate-y-1/2 ${overlayControl}`}>
                    <IconArrowNarrowRight size={18} stroke={1.5} />
                  </InteractiveButton>
                </>
              )}
            </div>

            <div className="flex flex-col gap-4 px-4 pt-6 pb-4">
              <div className="flex flex-col gap-2">
                {space.status === "comingSoon" && (
                  <p className="w-fit rounded-full border border-black/25 px-3 py-1 text-[0.75rem] leading-none">Coming soon</p>
                )}
                <h2 id={titleId} className="font-display text-[2.125rem] leading-none">{space.title}</h2>
                {space.category && <p className="font-display text-h3 text-red">{space.category}</p>}
              </div>
              {space.description && <p className="text-body leading-5">{space.description}</p>}
            </div>

            <div className="flex flex-col gap-4 px-4 pb-6">
              {details.length > 0 && (
                <ul aria-label="Details" className="flex flex-wrap items-center gap-2 border-t border-black/8 pt-4 text-[0.75rem] leading-tight text-black/50">
                  {details.map((item, index) => (
                    <li key={item} className="flex items-center gap-2">
                      {index > 0 && <span aria-hidden className="size-1 shrink-0 rounded-full bg-red" />}
                      <span className="whitespace-pre-line">{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {space.amenities.length > 0 && (
                <div className="flex flex-col gap-4 pt-4">
                  <p className="text-[0.75rem] uppercase leading-none">Amenities</p>
                  <ul className="flex flex-wrap gap-0.5 sm:pr-10">
                    {space.amenities.map((amenity) => (
                      <li key={amenity} className="rounded bg-black/12 py-2 pr-4 pl-2 text-[0.75rem] leading-none backdrop-blur-[6px]">
                        {amenity}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {showCta && space.cta && (
            <div className="flex shrink-0 justify-center px-4 pt-3 pb-6">
              <a href={space.cta.href} className="nav-drop inline-flex h-10 min-w-37 items-center justify-center rounded-full bg-black px-6 text-cta text-white">
                <DropLabel label={space.cta.label} />
              </a>
            </div>
          )}

          <GalleryDialog
            images={images}
            title={space.title}
            open={galleryOpen}
            startIndex={current}
            onClose={() => setGalleryOpen(false)}
          />
        </div>
      )}
    </dialog>
  );
}

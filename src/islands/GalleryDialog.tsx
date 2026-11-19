import { IconArrowNarrowLeft, IconArrowNarrowRight, IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";
import { useModalDialog } from "./useModalDialog";

type Props = {
  images: string[];
  title: string;
  open: boolean;
  startIndex?: number;
  onClose: () => void;
};

const overlayControl = "flex items-center justify-center rounded-full bg-black/12 text-white backdrop-blur-[5px] transition-colors hover:bg-black/30";

/**
 * Figma: "Gallery modal" — centred 768px frame on the background colour, large photo with
 * close and previous/next controls, and a strip of thumbnails where the current one has a red border.
 */
export function GalleryDialog({ images, title, open, startIndex = 0, onClose }: Props) {
  const dialogRef = useModalDialog(open);
  const stripRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(startIndex);
  const count = images.length;

  useEffect(() => {
    if (open) setCurrent(Math.min(Math.max(startIndex, 0), Math.max(count - 1, 0)));
  }, [open, startIndex, count]);

  useEffect(() => {
    if (!open) return;
    const thumb = stripRef.current?.children[current] as HTMLElement | undefined;
    thumb?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [current, open]);

  const move = (direction: number) => setCurrent((value) => (value + direction + count) % count);

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (count < 2) return;
    if (event.key === "ArrowLeft") move(-1);
    else if (event.key === "ArrowRight") move(1);
    else return;
    event.preventDefault();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${title} photo gallery`}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      // React propagates a nested dialog's close event to ancestors; only react to our own.
      onClose={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={onKeyDown}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(768px,calc(100vw-2rem))] max-w-none overflow-y-auto bg-background p-0 backdrop:bg-black/60"
    >
      {open && count > 0 && (
        <div className="flex flex-col gap-1 p-1">
          <div className="relative aspect-[760/548] w-full overflow-hidden bg-black/8">
            <img
              key={images[current]}
              src={wixImageUrl(images[current], 1600)}
              srcSet={wixImageSrcSet(images[current])}
              sizes="(min-width: 800px) 760px, 100vw"
              alt={`${title}, photo ${current + 1} of ${count}`}
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
            <InteractiveButton onClick={onClose} aria-label="Close gallery" className={`absolute top-4 right-4 size-8 ${overlayControl}`}>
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
                <p className="sr-only" aria-live="polite">Photo {current + 1} of {count}</p>
              </>
            )}
          </div>

          {count > 1 && (
            <div ref={stripRef} role="group" aria-label="Choose photo" className="scrollbar-none flex h-16 gap-1 overflow-x-auto sm:h-[108px]">
              {images.map((image, index) => (
                <InteractiveButton
                  motion="toggle"
                  key={`${image}-${index}`}
                  onClick={() => setCurrent(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={index === current}
                  className={`relative h-full w-21 shrink-0 overflow-hidden sm:w-[141px] ${index === current ? "rounded-lg border-2 border-red" : "opacity-80 hover:opacity-100"}`}
                >
                  <img src={wixImageUrl(image, 320)} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
                </InteractiveButton>
              ))}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

import { IconArrowNarrowLeft, IconArrowNarrowRight } from "@tabler/icons-react";
import { useState } from "react";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { mediaPlaceholderClass, USE_MEDIA_PLACEHOLDERS } from "@/config/media";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";

type Props = { images: string[]; title: string };

/** Full-bleed gallery for a location Space: arrows, position and direct thumbnail navigation. */
export function LocationSpaceGallery({ images, title }: Props) {
  const [current, setCurrent] = useState(0);
  const count = images.length;

  if (USE_MEDIA_PLACEHOLDERS || count === 0) {
    return <div aria-hidden className={`size-full ${mediaPlaceholderClass("blue")}`} />;
  }

  const move = (direction: number) => setCurrent((value) => (value + direction + count) % count);
  const controlClass = "absolute top-1/2 z-10 flex h-9 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-white/35 backdrop-blur-md transition-colors hover:bg-white hover:text-black";

  return (
    <div role="region" aria-roledescription="carousel" aria-label={`${title} photo gallery`} className="relative size-full overflow-hidden bg-black text-white">
      <img
        key={images[current]}
        src={wixImageUrl(images[current], 1600)}
        srcSet={wixImageSrcSet(images[current])}
        sizes="(min-width: 1024px) 50vw, 100vw"
        alt={`${title}, photo ${current + 1} of ${count}`}
        loading={current === 0 ? "eager" : "lazy"}
        fetchPriority={current === 0 ? "high" : "auto"}
        decoding="async"
        className="absolute inset-0 size-full object-cover"
      />
      <div aria-hidden className="absolute inset-0 bg-linear-to-b from-black/5 via-transparent to-black/45" />

      {count > 1 && (
        <>
          <InteractiveButton onClick={() => move(-1)} aria-label="Previous photo" className={`${controlClass} left-4 lg:left-6`}>
            <IconArrowNarrowLeft size={18} stroke={1.5} />
          </InteractiveButton>
          <InteractiveButton onClick={() => move(1)} aria-label="Next photo" className={`${controlClass} right-4 lg:right-6`}>
            <IconArrowNarrowRight size={18} stroke={1.5} />
          </InteractiveButton>

          <div className="absolute inset-x-4 bottom-4 z-10 flex items-end justify-between gap-4 lg:inset-x-6 lg:bottom-6">
            <div className="flex gap-2" role="group" aria-label="Choose photo">
              {images.map((image, index) => (
                <InteractiveButton
                  motion="toggle"
                  key={image}
                  onClick={() => setCurrent(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={index === current}
                  className={`relative h-11 w-14 overflow-hidden border transition-opacity lg:h-14 lg:w-18 ${index === current ? "border-white opacity-100" : "border-white/30 opacity-65 hover:opacity-100"}`}
                >
                  <img src={wixImageUrl(image, 160)} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                </InteractiveButton>
              ))}
            </div>
            <p className="shrink-0 text-detail tabular-nums" aria-live="polite">{String(current + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</p>
          </div>
        </>
      )}
    </div>
  );
}

import { useState, type MouseEvent } from "react";
import { IconArrowUpRight } from "@tabler/icons-react";
import type { LocationSpacePage } from "@/domain/content";
import { alternatingMediaPlaceholder, mediaPlaceholderClass, USE_MEDIA_PLACEHOLDERS } from "@/config/media";
import { isPlainClick } from "@/lib/plain-click";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";
import { SpaceDialog } from "./SpaceDialog";

/**
 * Location "Explore the house" cards. Each card stays a real link to the Space page (no-JS,
 * modifier-click and crawlers keep working); a plain click opens the Space modal instead.
 */
export function LocationSpacesGrid({ spaces }: { spaces: LocationSpacePage[] }) {
  const [selected, setSelected] = useState<LocationSpacePage | null>(null);

  function open(event: MouseEvent<HTMLAnchorElement>, space: LocationSpacePage) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    setSelected(space);
  }

  return (
    <>
      <div className="grid gap-px bg-black/12 lg:grid-cols-2">
        {spaces.map((space, index) => {
          const showPlaceholder = USE_MEDIA_PLACEHOLDERS || !space.image;
          return (
            <a
              key={space.slug}
              href={space.href}
              onClick={(event) => open(event, space)}
              aria-haspopup="dialog"
              className="group flex flex-col bg-background pt-8 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
            >
              <div className="flex items-start justify-between gap-6 px-5 lg:px-8">
                <div>
                  <p className="text-detail uppercase text-black/60">{space.category}</p>
                  <h3 className="mt-3 max-w-[520px] font-display text-[2.5rem] leading-[1.02] lg:text-[3.75rem]">{space.title}</h3>
                </div>
                <span aria-hidden="true" className="mt-1 flex h-7 w-12 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <IconArrowUpRight size={14} stroke={1.75} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
              <p className="mt-4 max-w-[560px] px-5 text-[0.9375rem] leading-[1.45] text-black/70 lg:px-8">{space.description}</p>
              <div className="relative mt-8 h-[270px] overflow-hidden lg:h-[330px]">
                <div className="absolute inset-0 overflow-hidden bg-black/8">
                  {showPlaceholder ? (
                    <div aria-hidden="true" className={`size-full ${mediaPlaceholderClass(alternatingMediaPlaceholder(index + 1))}`} />
                  ) : (
                    <img
                      src={wixImageUrl(space.image, 1280)}
                      srcSet={wixImageSrcSet(space.image)}
                      sizes="(min-width: 1024px) 50vw, 100vw"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  )}
                </div>
                {space.status === "comingSoon" && <span className="absolute top-4 right-4 rounded-full bg-red px-4 py-2 text-detail text-black">Coming soon</span>}
              </div>
            </a>
          );
        })}
      </div>

      <SpaceDialog space={selected} onClose={() => setSelected(null)} />
    </>
  );
}

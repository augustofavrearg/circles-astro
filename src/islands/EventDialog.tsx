import { IconArrowUpRight, IconX } from "@tabler/icons-react";
import { useId, useMemo } from "react";
import type { EventSummary } from "@/domain/content";
import { DropLabel } from "@/components/ui/DropLabel";
import { EventDateBadge } from "@/components/ui/EventDateBadge";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { isPastEvent } from "@/domain/event-time";
import { mediaPlaceholderClass, USE_MEDIA_PLACEHOLDERS } from "@/config/media";
import { eventDialogActions } from "@/lib/event-actions";
import { wixImageSrcSet, wixImageUrl } from "@/lib/wix-image";
import { useModalDialog } from "./useModalDialog";

type Props = { event: EventSummary | null; onClose: () => void };

/**
 * Event detail modal. Figma has no event modal, so it follows "Location modal - with page":
 * a 448px side panel with photo, location tag and close button, then program, title, subtitle,
 * the red date tile and the follow-up actions pinned to the bottom.
 */
export function EventDialog({ event, onClose }: Props) {
  const dialogRef = useModalDialog(Boolean(event));
  const titleId = useId();
  const past = event ? isPastEvent(event) : false;
  const actions = useMemo(
    () => (event ? eventDialogActions(event, `${window.location.pathname}${window.location.search}`, past) : []),
    [event, past],
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(clickEvent) => clickEvent.target === clickEvent.currentTarget && onClose()}
      // React propagates a nested dialog's close event to ancestors; only react to our own.
      onClose={(closeEvent) => closeEvent.target === closeEvent.currentTarget && onClose()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-[448px] bg-background p-0 backdrop:bg-black/50"
    >
      {event && (
        <div className="flex h-full flex-col">
          <div className="flex-1 overflow-y-auto">
            <div className="relative h-[226px] shrink-0 overflow-hidden bg-black/8 sm:h-[280px]">
              {USE_MEDIA_PLACEHOLDERS || !event.image ? (
                <span aria-hidden className={`absolute inset-0 ${mediaPlaceholderClass("yellow")}`} />
              ) : (
                <img
                  src={wixImageUrl(event.image, 896)}
                  srcSet={wixImageSrcSet(event.image)}
                  sizes="(min-width: 448px) 448px, 100vw"
                  alt=""
                  decoding="async"
                  className="size-full object-cover"
                />
              )}
              <span className="absolute top-4 left-4 rounded bg-black/40 px-4 py-2 text-[0.75rem] leading-none text-white backdrop-blur-[6px]">
                {event.locationName ?? event.city}
              </span>
              <InteractiveButton
                onClick={onClose}
                aria-label="Close"
                className="absolute top-4 right-4 flex size-8 items-center justify-center rounded-full bg-black/12 text-white backdrop-blur-[5px] transition-colors hover:bg-black/30"
              >
                <IconX size={16} stroke={1.75} />
              </InteractiveButton>
            </div>

            <div className="flex flex-col gap-4 px-5 pt-6 pb-6">
              {event.program && <p className="text-detail uppercase">{event.program.name}</p>}
              <h2 id={titleId} className="break-words font-display text-h4">{event.title}</h2>
              {event.subtitle && <p className="text-[0.9375rem] leading-[1.45]">{event.subtitle}</p>}

              <div className="mt-2 flex items-center gap-3 border-t border-black/12 pt-5">
                {/* The modal opens in the browser, so "past" is decided here, at the moment it opens. */}
                <EventDateBadge month={event.month} day={event.day} past={past} />
                <div className="min-w-0">
                  <p className="text-[0.9375rem]">{event.dateLabel}</p>
                  <p className="text-detail text-black/50">{event.timeLabel}</p>
                </div>
              </div>
            </div>
          </div>

          {(past || actions.length > 0) && (
            <div className="flex shrink-0 flex-col items-center gap-3 px-5 pt-3 pb-6">
              {past && (
                <p className="flex items-center gap-2 text-detail uppercase text-black/55">
                  <span aria-hidden className="size-2 rounded-full bg-charcoal" />
                  Event ended
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-2">
              {actions.map((action, index) => (
                <a
                  key={action.href}
                  href={action.href}
                  onClick={past && index === 0 ? onClose : undefined}
                  target={action.external ? "_blank" : undefined}
                  rel={action.external ? "noopener noreferrer" : undefined}
                  className={`nav-drop inline-flex h-10 min-w-37 items-center justify-center gap-2 rounded-full px-6 text-cta ${index === 0 ? "bg-black text-white" : "border border-black"}`}
                >
                  <DropLabel label={action.label} />
                  {action.external && (
                    <>
                      <IconArrowUpRight aria-hidden size={16} stroke={1.75} />
                      <span className="sr-only">(opens in a new tab)</span>
                    </>
                  )}
                </a>
              ))}
              </div>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

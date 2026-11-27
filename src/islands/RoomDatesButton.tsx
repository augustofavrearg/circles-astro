import { IconX } from "@tabler/icons-react";
import { useId, useState } from "react";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { DropLabel } from "@/components/ui/DropLabel";
import { BookingSearch } from "./BookingSearch";
import { useModalDialog } from "./useModalDialog";
import type { Stay } from "@/lib/booking-search";

type Props = {
  roomName: string;
  locationSlug: string;
  anchorId: string;
  label?: string;
  /** "button": the card's primary "Choose dates"; "link": the small "Change" next to chosen dates. */
  variant?: "button" | "link";
  /** Screen-reader label when the visible text is short (e.g. "Change dates for King Studio"). */
  ariaLabel?: string;
  /** The current search, so "Change" opens with it filled in. */
  stay?: Stay;
  /** The page's rooms block: searching refreshes it in place instead of reloading the page. */
  resultsId?: string;
};

/**
 * "Choose dates" on a room card without a search yet: opens the same dates and guests bar as the
 * rooms page in a modal. Searching refreshes the rooms block in place (or reloads the page when it
 * has none) and comes back to this card, which then shows the dates with "Change" and "Book now".
 */
export function RoomDatesButton({ roomName, locationSlug, anchorId, label = "Choose dates", variant = "button", ariaLabel, stay, resultsId }: Props) {
  const [open, setOpen] = useState(false);
  const dialogRef = useModalDialog(open);
  const titleId = useId();

  return (
    <>
      {variant === "link" ? (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={ariaLabel}
          onClick={() => setOpen(true)}
          className="underline decoration-1 underline-offset-4 hover:text-black/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          {label}
        </button>
      ) : (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={ariaLabel}
          onClick={() => setOpen(true)}
          className="nav-drop group inline-flex h-10 min-w-37 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-black px-6 text-center text-cta text-white transition-transform duration-200 hover:-translate-y-0.5"
        >
          <DropLabel label={label} />
        </button>
      )}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => event.target === event.currentTarget && setOpen(false)}
        onClose={(event) => event.target === event.currentTarget && setOpen(false)}
        className="room-dates-dialog mx-auto mt-[12vh] w-[min(880px,calc(100vw-2rem))] max-w-none overflow-visible rounded-lg bg-background p-5 backdrop:bg-black/50 lg:p-6"
      >
        {open && (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-detail uppercase text-black/50">Choose your dates</p>
                <h2 id={titleId} className="mt-1 font-display text-h3">{roomName}</h2>
              </div>
              <InteractiveButton onClick={() => setOpen(false)} aria-label="Close" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/8">
                <IconX size={16} stroke={1.75} />
              </InteractiveButton>
            </div>
            <BookingSearch
              fixedLocation={locationSlug}
              initialCheckIn={stay?.checkIn}
              initialCheckOut={stay?.checkOut}
              initialGuests={stay?.guests}
              targetPath={window.location.pathname}
              targetHash={`#${anchorId}`}
              resultsId={resultsId}
              // Close first: the card holding this modal is replaced by the refreshed one.
              onSearch={() => setOpen(false)}
              className="mt-5"
            />
          </>
        )}
      </dialog>
    </>
  );
}

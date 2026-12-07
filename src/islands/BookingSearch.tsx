import { IconChevronDown, IconChevronLeft, IconChevronRight, IconMinus, IconPlus, IconSearch } from "@tabler/icons-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import type { SearchLocation } from "@/domain/content";
import { routes } from "@/config/navigation";
import { InteractiveButton } from "@/components/ui/InteractiveButton";
import { wixImageUrl } from "@/lib/wix-image";
import {
  addDays,
  addMonths,
  clampGuests,
  fromIsoDate,
  guestsLabel,
  MAX_GUESTS,
  MIN_ADULTS,
  monthGrid,
  pickDate,
  toIsoDate,
  type Guests,
} from "@/lib/booking-search";

type Panel = "location" | "dates" | "guests";
type DateField = "checkIn" | "checkOut";

const DEFAULT_GUESTS: Guests = { adults: 1, children: 0 };
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const VIEWPORT_GUTTER = 16;

function formatDate(value: string) {
  if (!value) return "";
  return fromIsoDate(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

const monthTitle = (month: Date) => month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
const dayLabel = (iso: string) => fromIsoDate(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Shifts an open panel sideways so it never leaves the viewport, then brings it into view. */
function useKeepInViewport(ref: RefObject<HTMLElement>, open: boolean) {
  useLayoutEffect(() => {
    const panel = ref.current;
    if (!open || !panel) return;
    const place = () => {
      panel.style.translate = "";
      const { left, right } = panel.getBoundingClientRect();
      const maxRight = document.documentElement.clientWidth - VIEWPORT_GUTTER;
      const shift = right > maxRight ? maxRight - right : 0;
      const corrected = left + shift < VIEWPORT_GUTTER ? VIEWPORT_GUTTER - left : shift;
      if (corrected) panel.style.translate = `${corrected}px 0`;
    };
    place();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [ref, open]);
}

/**
 * Replaces the results block with the server's version for `url` (same page, new stay), keeps the
 * URL in sync and brings the results into view and focus. Any failure falls back to a page load.
 */
async function refreshResults(resultsId: string, url: string, hash = ""): Promise<boolean> {
  const current = document.getElementById(resultsId);
  if (!current) {
    window.location.assign(url);
    return false;
  }
  current.setAttribute("aria-busy", "true");
  try {
    const response = await fetch(url, { headers: { Accept: "text/html" } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const next = new DOMParser().parseFromString(await response.text(), "text/html").getElementById(resultsId);
    if (!next) throw new Error("Results block missing");
    // Islands inside the new block (galleries, date buttons) hydrate when connected.
    const imported = document.importNode(next, true);
    current.replaceWith(imported);
    window.history.replaceState(window.history.state, "", url);
    // Back to the card the search came from (#room-…), otherwise the top of the results.
    const target = (hash && imported.querySelector<HTMLElement>(hash)) || imported;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
    return true;
  } catch {
    window.location.assign(url);
    return false;
  }
}

/** Figma: segment with a label, its current value (placeholder in grey) and a chevron. */
function Segment({
  label,
  value,
  placeholder,
  open,
  panelId,
  onToggle,
  buttonRef,
  className = "",
}: {
  label: string;
  value: string;
  placeholder: string;
  open: boolean;
  panelId: string;
  onToggle: () => void;
  buttonRef?: RefObject<HTMLButtonElement>;
  className?: string;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      onClick={onToggle}
      className={`booking-segment flex h-12 w-full min-w-0 cursor-pointer items-center gap-2 px-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${className}`}
    >
      <span className="flex min-w-0 flex-1 flex-col text-[0.8125rem] leading-[1.35]">
        <span>{label}</span>
        <span className={`truncate ${value ? "text-black" : "text-black/45"}`}>{value || placeholder}</span>
      </span>
      <IconChevronDown aria-hidden size={16} stroke={1.5} className="booking-segment-chevron shrink-0" />
    </button>
  );
}

/** White card that drops below its field (Figma dropdowns: 8 px radius, 16 px padding). */
function Popover({ id, label, className = "", children }: { id: string; label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useKeepInViewport(ref, true);
  return (
    <div
      ref={ref}
      id={id}
      role="dialog"
      aria-label={label}
      className={`booking-popover absolute top-[calc(100%+0.5rem)] left-0 z-30 rounded-lg bg-white p-4 text-black shadow-[0_16px_45px_rgba(0,0,0,0.12)] ${className}`}
    >
      {children}
    </div>
  );
}

/** Figma "Dropdown - Locations" (868:5565): every house with its photo; houses not yet open can't be picked. */
function LocationOptions({ locations, selected, onSelect }: { locations: SearchLocation[]; selected: string; onSelect: (slug: string) => void }) {
  const headingId = useId();
  return (
    <>
      <p id={headingId} className="text-[0.75rem] leading-none">Circles House locations</p>
      <ul aria-labelledby={headingId} className="mt-6 flex flex-col gap-6">
        {locations.map((location) => {
          const place = location.place || location.city;
          const image = wixImageUrl(location.image, 160);
          return (
            <li key={location.slug}>
              <button
                type="button"
                data-location-option
                aria-disabled={location.comingSoon || undefined}
                aria-pressed={location.comingSoon ? undefined : selected === location.slug}
                onClick={() => !location.comingSoon && onSelect(location.slug)}
                className="booking-option flex h-20 w-full items-center gap-2 text-left"
              >
                <span className="relative size-20 shrink-0 overflow-hidden bg-black/8">
                  {image && <img src={image} alt="" width="80" height="80" loading="lazy" decoding="async" className="booking-option-image absolute inset-0 size-full object-cover" />}
                </span>
                <span className="min-w-0 font-display text-lg leading-none">
                  {place}
                  {location.comingSoon && <span className="text-black/60"> ({location.label ?? "Coming soon"})</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Figma "Dropdown - Calendar" (868:5608): two months on desktop, one on mobile, weeks from Monday. */
function Calendar({
  checkIn,
  checkOut,
  editing,
  months,
  onPick,
}: {
  checkIn: string;
  checkOut: string;
  editing: DateField;
  months: number;
  onPick: (iso: string) => void;
}) {
  const today = toIsoDate(new Date());
  const [view, setView] = useState(() => addMonths(fromIsoDate((editing === "checkOut" && checkOut) || checkIn || today), 0));
  const [focusDay, setFocusDay] = useState((editing === "checkOut" && checkOut) || checkIn || today);
  const [hovered, setHovered] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const firstMonth = toIsoDate(view);
  const lastMonth = toIsoDate(addMonths(view, months));
  const canGoBack = view > addMonths(fromIsoDate(today), 0);
  // While choosing check-out, hovering a later day previews the stay.
  const rangeEnd = checkOut || (editing === "checkOut" && checkIn && hovered > checkIn ? hovered : "");

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)?.focus();
  }, [focusDay, view]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    let next = addDays(focusDay, step);
    if (next < today) next = today;
    if (next < firstMonth) setView((current) => addMonths(current, -1));
    if (next >= lastMonth) setView((current) => addMonths(current, 1));
    moveFocus.current = true;
    setFocusDay(next);
  }

  return (
    <div ref={gridRef} onKeyDown={onKeyDown} onPointerLeave={() => setHovered("")} className="relative flex gap-4">
      <button
        type="button"
        aria-label="Previous month"
        disabled={!canGoBack}
        onClick={() => setView((current) => addMonths(current, -1))}
        className="booking-step absolute top-0 left-0 z-10 flex size-6 -translate-x-1 items-center justify-center rounded-full disabled:opacity-25"
      >
        <IconChevronLeft aria-hidden size={16} stroke={1.5} />
      </button>
      <button
        type="button"
        aria-label="Next month"
        onClick={() => setView((current) => addMonths(current, 1))}
        className="booking-step absolute top-0 right-0 z-10 flex size-6 translate-x-1 items-center justify-center rounded-full"
      >
        <IconChevronRight aria-hidden size={16} stroke={1.5} />
      </button>
      {Array.from({ length: months }, (_, offset) => {
        const month = addMonths(view, offset);
        const titleId = `${firstMonth}-${offset}`;
        return (
          <div key={toIsoDate(month)} className="flex min-w-0 flex-1 flex-col gap-4">
            <h3 id={titleId} className="text-center font-display text-lg leading-6">{monthTitle(month)}</h3>
            <div role="group" aria-labelledby={titleId}>
              <div aria-hidden className="grid grid-cols-7 pb-4 text-center text-[0.75rem] leading-none">
                {WEEKDAYS.map((weekday) => <span key={weekday}>{weekday}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-px border border-[#ddd] bg-[#ddd]">
                {monthGrid(month).map((cell) => {
                  if (!cell.inMonth) {
                    return <span key={cell.iso} aria-hidden className="h-13 bg-white p-2 text-[0.75rem] leading-none text-black/12">{cell.day}</span>;
                  }
                  const past = cell.iso < today;
                  const state =
                    cell.iso === checkIn ? "start" :
                    cell.iso === checkOut ? "end" :
                    checkIn && rangeEnd && cell.iso > checkIn && cell.iso < rangeEnd ? "range" : undefined;
                  return (
                      <button
                        key={cell.iso}
                        type="button"
                        data-day={cell.iso}
                        data-state={state}
                        disabled={past}
                        tabIndex={cell.iso === focusDay ? 0 : -1}
                        aria-pressed={state === "start" || state === "end"}
                        aria-label={`${dayLabel(cell.iso)}${state === "start" ? ", check in" : state === "end" ? ", check out" : ""}`}
                        onClick={() => onPick(cell.iso)}
                        onFocus={() => setFocusDay(cell.iso)}
                        onPointerEnter={() => setHovered(cell.iso)}
                        className="booking-day h-13 p-2 text-left align-top text-[0.75rem] leading-none"
                      >
                        {cell.day}
                      </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Figma "Dropdown - Guests" (868:5577): adults and children steppers. */
function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div className="flex items-center">
      <span className="w-31 text-[0.75rem] leading-none">{label}</span>
      <div role="group" aria-label={label} className="flex h-13 items-center gap-6 rounded-lg bg-black/8 p-2">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="booking-step flex size-6 items-center justify-center rounded-full disabled:text-black/12">
          <IconMinus aria-hidden size={16} stroke={1.5} />
        </button>
        <output aria-live="polite" className="w-2 text-center text-[0.75rem] leading-none">{value}</output>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="booking-step flex size-6 items-center justify-center rounded-full disabled:text-black/12">
          <IconPlus aria-hidden size={16} stroke={1.5} />
        </button>
      </div>
    </div>
  );
}

/**
 * Every bar stretches to its container: the location field grows while dates, guests and the
 * button keep their size (Figma "Book a stay").
 * `fixedLocation`: the location pages' bar (Figma "Location - Barcelona") — dates and guests only,
 * always expanded, stretched to its container.
 */
type BookingSearchProps = {
  locations?: SearchLocation[];
  fixedLocation?: string;
  initialLocation?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: Guests;
  className?: string;
  /** Where the search goes (default: the house's rooms page), e.g. the page a room card's modal sits on. */
  targetPath?: string;
  /** Appended to the search URL, e.g. "#room-king-studio" to come back to that card. */
  targetHash?: string;
  /**
   * Id of the results block on this page (the rooms grid). A search that stays on this page
   * refreshes only that block from the server, updates the URL and scrolls to it, without reloading.
   */
  resultsId?: string;
  /** Called when a search starts (e.g. close the modal the bar lives in before its block is replaced). */
  onSearch?: () => void;
};

/** Every bar on the page follows a search made elsewhere (e.g. a room card's "Change"). */
const STAY_EVENT = "booking:stay";
type StayEventDetail = { location: string; checkIn: string; checkOut: string; guests: Guests };

export function BookingSearch({
  locations = [],
  fixedLocation,
  initialLocation,
  initialCheckIn = "",
  initialCheckOut = "",
  initialGuests,
  className = "",
  targetPath,
  targetHash = "",
  resultsId,
  onSearch,
}: BookingSearchProps) {
  const available = locations.filter((location) => !location.comingSoon);
  const [location, setLocation] = useState(fixedLocation ?? initialLocation ?? "");
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(() => clampGuests(initialGuests ?? DEFAULT_GUESTS));
  const [panel, setPanel] = useState<Panel | null>(null);
  const [editing, setEditing] = useState<DateField>("checkIn");
  // Figma mobile only shows a "Start your search" field; tapping it reveals the full search below lg.
  const [expanded, setExpanded] = useState(Boolean(initialLocation || initialCheckIn || initialCheckOut || initialGuests));
  const twoMonths = useMediaQuery("(min-width: 64rem)");
  const rootRef = useRef<HTMLFormElement>(null);
  const locationRef = useRef<HTMLButtonElement>(null);
  const checkInRef = useRef<HTMLButtonElement>(null);
  const checkOutRef = useRef<HTMLButtonElement>(null);
  const guestsRef = useRef<HTMLButtonElement>(null);
  const openOnExpand = useRef(false);
  const ids = { location: useId(), dates: useId(), guests: useId() };
  const panelIds = useRef(ids).current;
  const locationName = available.find((item) => item.slug === location)?.city ?? "";

  const triggerFor = useCallback(
    (current: Panel | null) =>
      current === "location" ? locationRef : current === "guests" ? guestsRef : editing === "checkOut" ? checkOutRef : checkInRef,
    [editing],
  );

  const close = useCallback(
    (returnFocus: boolean) => {
      if (returnFocus) triggerFor(panel).current?.focus();
      setPanel(null);
    },
    [panel, triggerFor],
  );

  useEffect(() => {
    const onStay = (event: Event) => {
      const detail = (event as CustomEvent<StayEventDetail>).detail;
      if (!detail || detail.location !== location) return;
      setCheckIn(detail.checkIn);
      setCheckOut(detail.checkOut);
      setGuests(detail.guests);
    };
    window.addEventListener(STAY_EVENT, onStay);
    return () => window.removeEventListener(STAY_EVENT, onStay);
  }, [location]);

  // Closes on Escape, on a click elsewhere and when keyboard focus leaves the bar.
  useEffect(() => {
    if (!panel) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
      }
    };
    // Tabbing on to another field (or out of the bar) closes the panel so it never covers that field.
    const owners = panel === "dates" ? [checkInRef, checkOutRef] : [triggerFor(panel)];
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node;
      const inPanel = document.getElementById(panelIds[panel])?.contains(target);
      if (!inPanel && !owners.some((owner) => owner.current === target)) close(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [panel, close, triggerFor, panelIds]);

  // Opening a panel moves focus into it: the chosen house, the active day or the first stepper.
  useEffect(() => {
    if (!panel) return;
    const container = document.getElementById(ids[panel]);
    const target =
      panel === "location"
        ? container?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? container?.querySelector<HTMLElement>("[data-location-option]:not([aria-disabled])")
        : panel === "dates"
          ? container?.querySelector<HTMLElement>('[data-day][tabindex="0"]:not(:disabled)') ?? container?.querySelector<HTMLElement>("[data-day]:not(:disabled)")
          : container?.querySelector<HTMLElement>("button:not(:disabled)");
    target?.focus({ preventScroll: true });
    // Only when a panel opens; moving focus while picking dates is handled by the calendar.
  }, [panel]);

  useEffect(() => {
    if (expanded && openOnExpand.current) {
      openOnExpand.current = false;
      setPanel("location");
    }
  }, [expanded]);

  function toggle(next: Panel, field?: DateField) {
    if (field) setEditing(field);
    setPanel((current) => (current === next && (!field || field === editing) ? null : next));
  }

  function pick(iso: string) {
    const result = pickDate({ checkIn, checkOut }, iso, editing);
    setCheckIn(result.checkIn);
    setCheckOut(result.checkOut);
    if (result.done) {
      setPanel(null);
      checkOutRef.current?.focus();
    } else {
      setEditing("checkOut");
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!location) {
      setPanel("location");
      return;
    }
    // Circles only hands the search over to the selected house; availability and booking stay in Cloudbeds.
    const params = new URLSearchParams();
    if (checkIn) params.set("checkin", checkIn);
    if (checkOut) params.set("checkout", checkOut);
    params.set("adults", String(guests.adults));
    if (guests.children) params.set("children", String(guests.children));
    const path = targetPath ?? routes.cityRooms(location);
    const url = `${path}?${params}${targetHash}`;
    onSearch?.();
    if (resultsId && path === window.location.pathname) {
      void refreshResults(resultsId, url, targetHash).then((refreshed) => {
        if (!refreshed) return;
        const detail: StayEventDetail = { location, checkIn, checkOut, guests };
        window.dispatchEvent(new CustomEvent(STAY_EVENT, { detail }));
      });
    } else {
      window.location.assign(url);
    }
  }

  return (
    <>
      {!expanded && !fixedLocation && (
        <div className="flex items-center gap-0.5 lg:hidden">
          <InteractiveButton
            motion="toggle"
            onClick={() => {
              openOnExpand.current = true;
              setExpanded(true);
            }}
            aria-expanded={false}
            aria-controls="booking-search"
            className="flex h-12 min-w-0 flex-1 items-center rounded-lg bg-black/12 px-4 text-left text-[0.8125rem] text-black/45"
          >
            Start your search
          </InteractiveButton>
          <a href="/rooms" aria-label="See all rooms" className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-black text-white">
            <IconSearch size={16} stroke={2} />
          </a>
        </div>
      )}
    <form
      ref={rootRef}
      id={fixedLocation ? undefined : "booking-search"}
      onSubmit={submit}
      aria-label="Search stays"
      className={
        fixedLocation
          ? `relative z-30 grid w-full grid-cols-[minmax(0,1fr)_3rem] items-center gap-0.75 sm:flex ${className}`
          : `${expanded ? "grid" : "hidden lg:grid"} relative z-30 w-full grid-cols-2 gap-0.75 xl:flex xl:items-center ${className}`
      }
    >
      {!fixedLocation && (
        <div className="relative col-span-2 min-w-0 xl:flex-1">
          <Segment
            label="Location"
            value={locationName}
            placeholder="Anywhere"
            open={panel === "location"}
            panelId={ids.location}
            onToggle={() => toggle("location")}
            buttonRef={locationRef}
            className="rounded-lg"
          />
          {panel === "location" && (
            <Popover id={ids.location} label="Choose a house" className="w-full max-w-[428px]">
              <LocationOptions
                locations={locations}
                selected={location}
                onSelect={(slug) => {
                  setLocation(slug);
                  setEditing("checkIn");
                  setPanel("dates");
                }}
              />
            </Popover>
          )}
        </div>
      )}
      <div className={`relative ${fixedLocation ? "col-span-2 min-w-0 sm:col-span-1 sm:flex-1" : "col-span-2 min-w-0 xl:w-[535px] xl:shrink-0"}`}>
        <div className="flex gap-px">
          <div className="min-w-0 flex-1">
            <Segment
              label="Check in"
              value={formatDate(checkIn)}
              placeholder="Add dates"
              open={panel === "dates" && editing === "checkIn"}
              panelId={ids.dates}
              onToggle={() => toggle("dates", "checkIn")}
              buttonRef={checkInRef}
              className="rounded-l-lg"
            />
          </div>
          <div className="min-w-0 flex-1">
            <Segment
              label="Check out"
              value={formatDate(checkOut)}
              placeholder="Add dates"
              open={panel === "dates" && editing === "checkOut"}
              panelId={ids.dates}
              onToggle={() => toggle("dates", "checkOut")}
              buttonRef={checkOutRef}
              className="rounded-r-lg"
            />
          </div>
        </div>
        {panel === "dates" && (
          <Popover id={ids.dates} label={editing === "checkIn" ? "Choose check-in date" : "Choose check-out date"} className="w-full max-w-[400px] lg:w-[784px] lg:max-w-none">
            <Calendar checkIn={checkIn} checkOut={checkOut} editing={editing} months={twoMonths ? 2 : 1} onPick={pick} />
          </Popover>
        )}
      </div>
      <div className={`relative min-w-0 ${fixedLocation ? "sm:w-[168px] sm:shrink-0" : "xl:w-[168px] xl:shrink-0"}`}>
        <Segment
          label="Guests"
          value={guestsLabel(guests)}
          placeholder="1 guest"
          open={panel === "guests"}
          panelId={ids.guests}
          onToggle={() => toggle("guests")}
          buttonRef={guestsRef}
          className="rounded-lg [&>span>span:first-child]:text-black/45"
        />
        {panel === "guests" && (
          <Popover id={ids.guests} label="Guests" className="w-[261px]">
            <p className="text-[0.75rem] leading-none">Guests</p>
            <div className="mt-2 flex flex-col gap-2">
              <Stepper label="Adults" value={guests.adults} min={MIN_ADULTS} max={MAX_GUESTS - guests.children} onChange={(adults) => setGuests((current) => clampGuests({ ...current, adults }))} />
              <Stepper label="Children" value={guests.children} min={0} max={MAX_GUESTS - guests.adults} onChange={(children) => setGuests((current) => clampGuests({ ...current, children }))} />
            </div>
          </Popover>
        )}
      </div>
      <InteractiveButton type="submit" aria-label="Search rooms" className="inline-flex size-12 shrink-0 items-center justify-center justify-self-end rounded-full bg-black text-white xl:ml-px">
        <IconSearch size={16} stroke={2} />
      </InteractiveButton>
    </form>
    </>
  );
}

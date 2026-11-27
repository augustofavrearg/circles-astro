type Props = {
  month: string;
  day: string | number;
  /** The event has ended: the badge turns grey instead of red. */
  past?: boolean;
  /** Use the past-event treatment on a dark surface. */
  inverse?: boolean;
  className?: string;
};

/** Month and day square on event rows and the event modal: red while upcoming, grey once past. */
export function EventDateBadge({ month, day, past = false, inverse = false, className = "" }: Props) {
  const colors = past
    ? inverse ? "bg-white/15 text-white" : "bg-black/10 text-black/65"
    : "bg-red text-white";

  return (
    <div
      className={`flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-xs text-[0.9375rem] leading-none ${colors} ${className}`}
    >
      <span>{month}</span>
      <span>{day}</span>
      {past && <span className="sr-only">(past event)</span>}
    </div>
  );
}

import type { ReactNode } from "react";

/** Text label that repeats the navbar's downward hover/focus transition. */
export function DropLabel({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <span className="nav-drop-clip">
      <span className="nav-drop-text" data-text={label}>{children ?? label}</span>
    </span>
  );
}

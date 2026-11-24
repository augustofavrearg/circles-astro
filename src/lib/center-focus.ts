/** How much a card is "in focus": 1 at the carousel centre, easing to 0 half a viewport away. */
export function centerFocus(cardCenter: number, viewportCenter: number, halfWidth: number): number {
  if (halfWidth <= 0) return 1;
  const distance = Math.min(Math.abs(cardCenter - viewportCenter) / halfWidth, 1);
  const t = 1 - distance;
  return t * t * (3 - 2 * t); // smoothstep: gentle growth near the centre, no abrupt edges
}

/** Visual treatment for a focus value: the centred card grows, the others shrink and dim slightly. */
export function focusStyle(focus: number): { scale: number; opacity: number } {
  return {
    scale: Math.round((0.82 + 0.26 * focus) * 1000) / 1000,
    opacity: Math.round((0.55 + 0.45 * focus) * 1000) / 1000,
  };
}

/**
 * Keeps an endless carousel inside its middle copy: with three identical groups of width
 * `groupWidth`, a position drifting below half a group or past one and a half groups is moved by
 * exactly one group, which looks identical.
 */
export function wrapLoop(position: number, groupWidth: number): number {
  if (groupWidth <= 0) return position;
  if (position < groupWidth * 0.5) return position + groupWidth;
  if (position > groupWidth * 1.5) return position - groupWidth;
  return position;
}

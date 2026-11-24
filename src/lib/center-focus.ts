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
    scale: Math.round((0.88 + 0.18 * focus) * 1000) / 1000,
    opacity: Math.round((0.6 + 0.4 * focus) * 1000) / 1000,
  };
}

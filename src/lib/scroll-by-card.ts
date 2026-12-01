/** Finds the next real snap position without assuming that every card has the same rendered width. */
export function adjacentCardPosition(current: number, positions: number[], direction: 1 | -1): number {
  const ordered = [...new Set(positions.filter(Number.isFinite).map((position) => Math.max(0, position)))].sort((a, b) => a - b);
  if (ordered.length === 0) return Math.max(0, current);

  // Browsers commonly settle a fraction of a pixel away from a CSS snap point. Treat that as
  // aligned so the next click advances again instead of targeting the same card.
  const tolerance = 1;
  if (direction > 0) return ordered.find((position) => position > current + tolerance) ?? ordered.at(-1)!;
  return ordered.findLast((position) => position < current - tolerance) ?? ordered[0];
}

/** Scrolls to the exact start of the adjacent card, including nested or variable-width cards. */
export function scrollToAdjacentCard(track: HTMLElement, direction: 1 | -1, cards: Iterable<Element> = track.children) {
  const trackRect = track.getBoundingClientRect();
  const styles = getComputedStyle(track);
  const scrollPadding = parseFloat(styles.scrollPaddingInlineStart || styles.scrollPaddingLeft) || 0;
  const positions = [...cards]
    .map((card) => card.getBoundingClientRect())
    .filter((rect) => rect.width > 0 && rect.height > 0)
    .map((rect) => track.scrollLeft + rect.left - trackRect.left - scrollPadding);
  if (positions.length === 0) return;

  const left = adjacentCardPosition(track.scrollLeft, positions, direction);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  track.scrollTo({ left, behavior: reduced ? "auto" : "smooth" });
}

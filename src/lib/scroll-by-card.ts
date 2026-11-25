/**
 * Distance that moves a carousel track by exactly one card: the card's width plus the gap after it.
 * Kept free of the "@/" alias so Vitest can import it.
 */
export function cardStep(cardWidth: number, gap: number): number {
  return Math.max(0, cardWidth) + Math.max(0, Number.isFinite(gap) ? gap : 0);
}

/** Scrolls `track` one card forwards (1) or backwards (-1); `card` defaults to the track's first child. */
export function scrollByCard(track: HTMLElement, direction: 1 | -1, card: Element | null = track.firstElementChild) {
  if (!card) return;
  const row = card.parentElement ?? track;
  const step = cardStep(card.getBoundingClientRect().width, parseFloat(getComputedStyle(row).columnGap));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  track.scrollBy({ left: direction * step, behavior: reduced ? "auto" : "smooth" });
}

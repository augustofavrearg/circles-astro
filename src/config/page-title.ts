const BRAND = "Circles House";

/** "Kitchen · Circles House Barcelona": adds the brand only when no part already names it. */
export function pageTitle(...parts: string[]): string {
  const title = parts.join(" · ");
  return title.includes(BRAND) ? title : `${title} · ${BRAND}`;
}

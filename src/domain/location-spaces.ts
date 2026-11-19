import type { LocationSpacePage } from "./content";

/** Photos for a Space modal: the gallery, or the card image when no gallery was loaded. */
export function spaceImages(space: Pick<LocationSpacePage, "gallery" | "image">): string[] {
  if (space.gallery.length > 0) return space.gallery;
  return space.image ? [space.image] : [];
}

/** Dotted detail line of the Space modal: access, availability, hours and address. */
export function spaceDetails(space: Pick<LocationSpacePage, "access" | "status" | "hours" | "address">): string[] {
  return [
    space.access,
    space.status === "comingSoon" ? "Coming soon" : "Open",
    space.hours,
    space.address,
  ].filter((item): item is string => Boolean(item?.trim()));
}

export type Room = {
  id: string;
  name: string;
  locationId: string;
  locationName: string;
  occupancyType?: "private" | "shared";
  description?: string;
  bookingUrl: string;
  /** "Barcelona House", written from the room's house. */
  houseLabel?: string;
  /** Photos; the first one is the cover. */
  gallery?: string[];
  /** Size, bathroom and the room's free features, ready to show as tags. */
  features?: string[];
  /** Normalized amenities assigned directly to this room category. */
  amenities?: string[];
  /** Shared amenities inherited from the room's CHLocations record. */
  locationAmenities?: string[];
  views?: string;
  floorPlan?: string;
  price?: { label: string; value: string };
};

export interface BookingProvider {
  getRedirect(room: Room): URL;
}

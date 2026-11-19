import { describe, expect, it } from "vitest";
import { spaceDetails, spaceImages } from "./location-spaces";

describe("location space modal helpers", () => {
  it("uses the gallery and falls back to the card image", () => {
    expect(spaceImages({ gallery: ["a.jpg", "b.jpg"], image: "card.jpg" })).toEqual(["a.jpg", "b.jpg"]);
    expect(spaceImages({ gallery: [], image: "card.jpg" })).toEqual(["card.jpg"]);
    expect(spaceImages({ gallery: [], image: undefined })).toEqual([]);
  });

  it("lists access, availability, hours and address, skipping empty values", () => {
    expect(spaceDetails({ access: "Members only", status: "active", hours: "08:00–22:00", address: "Carrer 1, Barcelona" }))
      .toEqual(["Members only", "Open", "08:00–22:00", "Carrer 1, Barcelona"]);
    expect(spaceDetails({ access: " ", status: "comingSoon", hours: undefined, address: undefined })).toEqual(["Coming soon"]);
  });
});

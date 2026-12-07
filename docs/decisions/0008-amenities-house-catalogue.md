# ADR 0008: Amenities as a catalogue each house lists and restricts

- Status: Accepted
- Date: 2026-12-07
- Supersedes: the `CHAmenities` paragraph of ADR 0003

## Context

ADR 0003 kept `CHAmenities` as a free vocabulary that spaces, rooms and locations
referenced independently. The coworking and Life @ Circles pages derived their
amenity lists by joining the amenities of each space. As a result:

- the same service could be listed at a house, in a space and in a room with no
  rule linking them;
- what residents get and what coworkers get could not be told apart;
- the derived lists ignored `published` and `sortOrder`;
- an unknown `iconKey` silently fell back to the Wi-Fi icon.

## Decision

`CHAmenities` is the catalogue of services. Each amenity has a `kind`:

- `shared`: a service of the house, used in common areas.
- `room`: a feature inside a room.

Ownership of each list:

| List | Content | Meaning |
|---|---|---|
| `CHLocations.amenities` | `shared` amenities | Everything the house offers its residents. |
| `CHLocations.coworkingAmenities` | Subset of `amenities` | What the house's coworking membership includes. |
| `CHRooms.amenities` | `room` amenities | What the room has. |
| `CHSpaces.amenities` | Subset of the house's `amenities` | Describes the space; it grants nothing. |

Pages read these lists directly:

- Coworking reads `coworkingAmenities`.
- Life @ Circles and the "House amenities" block of each room read `amenities`.

A service that exists both in the house and in a room is two catalogue records
with different names, for example "Air-conditioned common areas" (`shared`) and
"Air conditioning" (`room`).

Spaces declare who may use them with `accessScopes` (`coliving`, `coworking`,
`public`). `public` covers places open to everyone, such as a restaurant.

`iconKey` is a closed list: `coworkingAmenityIconKeys` in
`src/domain/content.ts`, mirrored in the CMS audit. Matching is exact. An unknown
key shows a visible red warning, never a wrong icon. A new icon requires a code
change.

## Consequences

- Residents' and coworkers' services are stated once per house and cannot
  contradict each other.
- Adding a service to a house is one catalogue record plus one reference; nothing
  is derived from spaces.
- `npm run cms:audit` enforces the model:
  - `house-lists-room-amenity`
  - `coworking-amenity-not-in-house`
  - `open-house-without-amenities`
  - `room-uses-shared-amenity`
  - `space-amenity-not-in-house`
  - `unknown-icon-key`
  - the approved `accessScopes`
- Coming soon houses are exempt from the space check until they open, so their
  lists can be completed then.

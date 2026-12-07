# Cloudbeds booking handoff

- Status: active
- Owner: Website Lead
- Last reviewed: 2026-12-07
- Scope: handoff contract for connecting the room-booking actions to the hosted Cloudbeds Booking Engine.
- Does not cover: a custom booking engine, availability or price APIs, payments, reservations created by API, event tickets, coworking applications, or the disabled stay-application form.

## Outcome

When a visitor chooses a house, valid stay dates and guests, every room card must open that room's approved Cloudbeds Booking Engine URL with the same search prefilled. Cloudbeds remains responsible for availability, prices, personal data, payment and confirmation.

This is a redirect integration, not a Cloudbeds API integration. Do not add an API key or collect booking data in Circles.

## Current behavior

The website already:

1. reads each published room's `bookingUrl` from `CHRooms`;
2. excludes rooms that do not have an HTTPS booking URL;
3. validates the URL in the Cloudbeds adapter;
4. lets the visitor select `checkin`, `checkout`, `adults` and `children`;
5. changes the room-card action from `Choose dates` to `Book now` after both dates are selected.

The missing handoff is that `Book now` still receives only the stored `bookingUrl`. `BookingProvider.getRedirect(room)` does not receive the selected `Stay`, so Cloudbeds opens without the dates or party selected on Circles.

The production CMS also needs a real, approved link for every room. At the last review, room records used the generic Cloudbeds origin instead of room-specific booking destinations.

## CTA boundaries

| Action | Destination | In this task? |
|---|---|---|
| Room card `Choose dates` / `Change` | Local Circles date-and-guest selector | Keep as is |
| Room card `Book now` | Cloudbeds Booking Engine | Yes |
| Stay campaign `Submit` | Provider not decided; form is intentionally disabled | No |
| Coworking `Apply now` | WhatsApp flow | No |
| Event `Book now` | Event's external booking URL | No |
| Room card `Contact` | WhatsApp enquiry | No |

Do not enable `StayApplicationForm.astro` or send its personal fields to Cloudbeds as part of this task. That requires a separate product, privacy and provider decision.

## Authoritative implementation map

| Responsibility | Canonical file |
|---|---|
| `Room` and `BookingProvider` contracts | [`../../src/domain/booking.ts`](../../src/domain/booking.ts) |
| Cloudbeds URL construction and validation | [`../../src/services/booking/cloudbeds.ts`](../../src/services/booking/cloudbeds.ts) |
| Adapter unit tests | [`../../src/services/booking/cloudbeds.test.ts`](../../src/services/booking/cloudbeds.test.ts) |
| `Stay`, date validation and guest normalization | [`../../src/lib/booking-search.ts`](../../src/lib/booking-search.ts) |
| Search UI and Circles query string | [`../../src/islands/BookingSearch.tsx`](../../src/islands/BookingSearch.tsx) |
| Room-card actions | [`../../src/components/sections/shared/RoomCard.astro`](../../src/components/sections/shared/RoomCard.astro) |
| Room listing | [`../../src/pages/rooms/[city].astro`](../../src/pages/rooms/[city].astro) |
| Location room cards | [`../../src/pages/locations/[city].astro`](../../src/pages/locations/[city].astro) |
| Stay-campaign room cards | [`../../src/pages/locations/[city]/stays/[period].astro`](../../src/pages/locations/[city]/stays/[period].astro) |
| Wix room query and bookability filter | [`../../src/services/content/wix-cms.ts`](../../src/services/content/wix-cms.ts) |
| Read-only CMS validation | [`../../scripts/audit-wix-cms.mjs`](../../scripts/audit-wix-cms.mjs) |

## Required implementation

### 1. Pass the selected stay through the provider

Change the provider contract so URL construction can receive the normalized `Stay`, for example `getRedirect(room, stay)`. All three page call sites must pass the `stay` read from `Astro.url.searchParams`.

Keep URL construction in `src/services/booking/cloudbeds.ts`; pages and components must not know Cloudbeds parameter names.

### 2. Add Cloudbeds search parameters safely

Build on `new URL(room.bookingUrl)` and use `url.searchParams.set(...)`. Do not concatenate query strings. Preserve existing parameters such as currency, promotion, room type, rate plan and tracking values, and preserve the URL fragment when one exists.

Map only validated values:

| Circles value | Cloudbeds parameter |
|---|---|
| `stay.checkIn` | `checkin` |
| `stay.checkOut` | `checkout` |
| `stay.guests.adults` | `adults` |
| `stay.guests.children` | `kids` |

Dates use `YYYY-MM-DD`. Add `checkin` and `checkout` only when both dates form a complete valid range. Add the guest breakdown when it is present; include `kids=0` if the property's tested Booking Engine expects an explicit zero.

Cloudbeds documents these parameters for its hosted Booking Engine:

- [Booking Engine Plus filters FAQ](https://myfrontdesk.cloudbeds.com/hc/en-us/articles/52705769630747-Booking-Engine-Plus-filters-FAQ)
- [Redirect to a room type or rate plan](https://myfrontdesk.cloudbeds.com/hc/en-us/articles/115004684433-How-to-redirect-your-guests-to-a-particular-room-type-and-or-rate-plan-in-Cloudbeds-PMS)

Before merging, test the exact production property links: Cloudbeds settings determine whether the engine uses separate adults and children, total guests, room-type highlighting or other filters.

### 3. Keep the redirect fail-closed

The adapter must continue rejecting non-HTTPS destinations and destinations outside `CLOUDBEDS_ALLOWED_ORIGIN`.

Read `CLOUDBEDS_ALLOWED_ORIGIN` from the server environment at request time, following the `astro:env/server` pattern in `src/config/seo-env.ts`. Do not expose it through a `PUBLIC_` variable. A missing production allowlist must be treated as a release blocker, not silently accepted.

### 4. Supply the canonical room links

Each published `CHRooms` record needs its approved Cloudbeds link. The link may already contain the property code, room type or rate-plan targeting; the adapter must retain those values when it adds the stay.

The Wix site in `wix.config.json` is production. The implementer must not write these values through code, scripts or connectors. Send the verified links and affected room names to the Website Lead, who performs or explicitly authorizes CMS changes.

No credential, private Cloudbeds URL or Wix environment value belongs in Git, a pull request or test fixture.

## Acceptance criteria

- `BookingProvider` accepts the selected `Stay`, and every Cloudbeds call site passes it.
- A complete stay produces `checkin`, `checkout`, `adults` and the approved children parameter without losing pre-existing URL state.
- Missing or partial dates do not produce a misleading Cloudbeds date range.
- HTTPS and allowed-origin validation still reject unsafe destinations.
- Production configuration reads the allowed origin at request time and fails closed when it is absent or invalid.
- Every published room has an approved room/property destination, verified by the Website Lead through the read-only CMS audit and manual testing.
- `Choose dates`, `Change`, `Contact`, event, coworking and disabled application-form behavior is unchanged.
- No Cloudbeds API key, personal data handling, availability request or payment handling is added.

## Required tests

Extend `src/services/booking/cloudbeds.test.ts` to cover:

1. dates and adults/children added to a clean booking URL;
2. existing query parameters retained;
3. an existing Cloudbeds room-type fragment retained;
4. a complete range with zero children;
5. missing or partial stay values;
6. an invalid date range rejected or omitted according to the domain contract;
7. non-HTTPS and wrong-origin URLs still rejected;
8. runtime allowlist parsing, including missing and malformed origins.

Run locally:

```bash
npm test
npm run check
npm run build
npm run docs:check
```

The Website Lead then runs the read-only real-content check:

```bash
npm run cms:audit
```

## Manual verification

Use `npm run dev:wix` to read the production CMS without changing it. Test at least:

- `/rooms/barcelona`;
- `/locations/barcelona`;
- every active stay-campaign route that renders room cards.

For at least one room in every active house:

1. choose future check-in and check-out dates plus adults and children;
2. confirm the card displays the chosen stay;
3. open `Book now`;
4. confirm the destination stays on the approved HTTPS origin;
5. confirm Cloudbeds receives the same dates and party;
6. confirm the intended room/property targeting remains active;
7. repeat with changed dates and with zero children;
8. verify browser console and Network have no unexpected failures.

Do not enter real guest data, complete a reservation, change Wix, release the site or enable indexing during this verification.

## Pull-request evidence

Record:

- the expected production Cloudbeds origin without credentials;
- the routes and room categories tested;
- examples of the parameter names and sanitized URL shape, not private values;
- automated command results;
- confirmation from the Website Lead that CMS destinations were reviewed;
- any Cloudbeds setting that changes guest or room-type behavior.

The change is ready only when the code, real CMS destinations and hosted Cloudbeds behavior agree.

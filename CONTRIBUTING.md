# Contributing

How to set up the project, make a change, and find the code of each integration.
The [README](README.md) is the reference for configuration, releases and SEO.

## Set up

Use the Node version in `.nvmrc`; older versions are rejected.

```bash
nvm use
npm ci
cp .env.example .env
npm run dev:local
```

This runs the whole site with local sample content (fixtures). It needs no accounts.

It is the normal way to work, including on the integrations.

The linked Wix site is **production**, and only the Website Lead writes to its CMS.
If a task needs the real content, ask the Website Lead. Once you have access:

```bash
npx wix login
npx wix env pull
npm run dev
```

`npx wix env pull` writes credentials to `.env.local`, which Git ignores. Never
commit it or paste its contents in an issue or pull request.

## Make a change

1. Agree the expected result and how it will be checked before you start.
2. Branch from an up-to-date `main`: `feat/…`, `fix/…`, `chore/…` or `docs/…`.
3. Keep one logical change per commit, with a message such as
   `feat(booking): pass the chosen dates to Cloudbeds`.
4. Run the checks below.
5. Open a pull request to `main`. Say what result was expected, what changed and how
   you tested it. Add screenshots at mobile and desktop width if the change is visible.
6. Another person reviews it using the
   [technical review playbook](docs/technical-review-playbook.md).

| Command | Needs Wix access | Run it when |
|---|---|---|
| `npm test` | No | Always |
| `npm run check` | No, with a placeholder (see below) | Always |
| `npm run build` | Yes | Pages, routes, middleware or integrations change |
| `npm run docs:check` | No | Markdown files change |
| `npm run assets:check` | No | Files in `public/` change |
| `npm run cms:audit` | Yes | CMS queries, mappers or records change (read-only) |

Without Wix access, run the type check with a placeholder identifier:

```bash
WIX_CLIENT_ID=offline npm run check
```

The Website Lead runs the checks that need Wix access before merging.

## Reserved for the Website Lead

These actions affect the production Wix site, not your machine:

- Adding, editing or deleting CMS records, collections or fields, by any means: the
  Wix dashboard, the API, a script or an AI assistant
- `npm run release`, `npm run preview`, `npx wix env set` and `npx wix env remove`
- Changing `wix.config.json`

Do not add code or scripts that write to the CMS. If an integration needs a new field
or record, describe it in the pull request.

## How the code is organized

| Folder | Contents |
|---|---|
| `src/pages` | Routes. They load content and compose sections. |
| `src/components`, `src/islands` | Static Astro sections, and React components with interaction |
| `src/domain` | Types and rules that do not depend on Wix or any provider |
| `src/services` | Adapters for external systems: `content` (Wix CMS and Blog), `booking` (Cloudbeds) |
| `src/config` | Routes, feature flags, SEO and redirects |
| `scripts` | Read-only CMS audit and repository checks |

Pages never call Wix directly. They use the `ContentRepository` interface in
`src/domain/content.ts`, which has a Wix implementation and a fixtures one. When you
add a field, update both. Architecture decisions are in
[docs/decisions](docs/decisions/).

## Integrations

### Cloudbeds

**Today:** each room in the `CHRooms` collection has a `bookingUrl`, and "Book now"
opens it. There is no API connection: no availability, prices or payments.

| Part | File |
|---|---|
| Provider interface and `Room` type | `src/domain/booking.ts` |
| Cloudbeds adapter and tests | `src/services/booking/cloudbeds.ts` |
| Dates and guests from the URL (`Stay`) | `src/lib/booking-search.ts` |
| Search bar | `src/islands/BookingSearch.tsx` |
| Room card | `src/components/sections/shared/RoomCard.astro` |
| Pages that create the provider | `src/pages/rooms/[city].astro`, `src/pages/locations/[city].astro`, and its `rooms/[room].astro` and `stays/[period].astro` |

**Known gaps:**

- The room records still hold the generic `https://hotels.cloudbeds.com/` address
  instead of each room's booking link.
- The dates and guests a visitor chooses are not passed to Cloudbeds:
  `getRedirect(room)` does not receive the `Stay`.
- `CLOUDBEDS_ALLOWED_ORIGIN` is read through `import.meta.env`, so it is fixed at
  build time. In the build inspected on 2026-12-04 it was `undefined`, which turns the
  origin check off. Read it at request time, as `src/config/seo-env.ts` does.

Any future API key must stay on the server. Variables starting with `PUBLIC_` are sent
to the browser.

### Newsletter

`src/components/sections/shared/Newsletter.astro` shows a disabled form. No provider
has been chosen.

### Google Maps

The code is ready (`src/components/ui/GoogleMapEmbed.tsx`, `src/lib/google-maps.ts`).
It needs `PUBLIC_GOOGLE_MAPS_EMBED_API_KEY`; without it the site shows the address and
a link. See [the README](README.md#google-maps).

### Analytics

Not connected yet.

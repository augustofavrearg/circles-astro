# Contributing

How to set up the project, make a change, and find the code of each integration.
The [README](README.md) is the reference for configuration, releases and SEO.

## Set up

The npm scripts use Unix shell syntax. On Windows, work inside WSL.

Use the Node version in `.nvmrc`; older versions are rejected.

```bash
nvm use
npm ci
cp .env.example .env
npm run dev:wix
```

You can run the site in two ways. Neither needs a Wix account or can change the CMS:

| Command | Content | Use it to |
|---|---|---|
| `npm run dev:wix` | Real content, read from the production Wix site | Check real rooms and their Cloudbeds links |
| `npm run dev:local` | Sample content in the repository (fixtures) | Work offline, or test a field that is not in the CMS yet |

Keep the `WIX_CLIENT_*` values of `.env.example` as they are. Never commit `.env` or
`.env.local`, or paste real credentials in an issue or pull request.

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
| `npm run check` | No | Always |
| `npm run build` | No | Pages, routes, middleware or integrations change |
| `npm run docs:check` | No | Markdown files change |
| `npm run assets:check` | No | Files in `public/` change |
| `npm run cms:audit` | Yes | CMS queries, mappers or records change (read-only) |

The Website Lead runs `npm run cms:audit` when it applies.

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
The current gaps, implementation map, CTA boundaries, acceptance criteria and required
tests are maintained in the canonical
[Cloudbeds booking handoff](docs/integrations/cloudbeds.md). Follow that document before
changing a booking action. Do not connect event, coworking or disabled application-form
buttons to Cloudbeds as part of the room-booking integration.

### Newsletter

`src/components/sections/shared/Newsletter.astro` shows a disabled form. No provider
has been chosen.

### Google Maps

The code is ready (`src/components/ui/GoogleMapEmbed.tsx`, `src/lib/google-maps.ts`).
It needs `PUBLIC_GOOGLE_MAPS_EMBED_API_KEY`; without it the site shows the address and
a link. See [the README](README.md#google-maps).

### Analytics

Not connected yet.

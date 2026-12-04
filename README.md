# Circles House — Astro + Wix Headless

Website of Circles House, built with Astro and hosted on Wix, with Wix CMS as its
content source. It will replace the current `www.circles.house`, which stays online
until the launch checklist below is accepted.

New to the project? Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Requirements

- Node.js 24.22.1 or newer (required by the Wix-managed Astro workflow)
- npm
- A Wix account with access to the site, for everything except offline development
  and `npm test`

This repository pins Node in `.nvmrc` and rejects dependency installation on
older Node versions. With nvm, select it before installing or running commands:

```bash
nvm use
```

## Local development

Install dependencies and create a local environment file once:

```bash
cp .env.example .env
npm install
```

Keep these values while the project is under development:

```bash
CONTENT_SOURCE=fixtures
SEO_ALLOW_INDEXING=false
SITE_URL=
```

### Offline frontend development

Use the versioned offline Astro profile and fixtures when Wix CMS is not
required:

```bash
npm run dev:local
```

Add `--host` only when another device on the same network needs to open the
site, for example a phone:

```bash
npm run dev:local -- --host
```

`--host` exposes the development server to the local network; it does not
publish or release the site in Wix.

### Google Maps

Location pages and place dialogs use Google Maps Embed API in `place` mode,
using each approved `CHLocations.address`. Configure a dedicated browser key:

```bash
PUBLIC_GOOGLE_MAPS_EMBED_API_KEY=your_restricted_key
```

Enable only Maps Embed API for this key and restrict it to the approved website
referrers. Without the key, the UI intentionally falls back to the address and
an external Google Maps directions link instead of a static map image. Review
the public cookie and privacy disclosures before production launch.

### Local development with Wix CMS

Pull the Wix credentials into the uncommitted `.env.local` once. It needs access to
the site; without it, `npm run dev`, `npm run check` and `npm run build` stop with
`WIX_CLIENT_ID not found`:

```bash
npx wix login
npx wix env pull
```

Then run:

```bash
npm run dev
```

This uses the Wix-managed Astro integration and the site linked in
`wix.config.json`. The command sets `CONTENT_SOURCE=wix` itself; use
`npm run dev:local` when CMS access is not required.

Available routes include:

- `/home` — migrated Home (`/` redirects permanently to it)
- `/rooms` — room selection before the external Cloudbeds flow

### Feature flags

Flags live in `src/config/features.ts` and are applied in one place,
`src/services/content/feature-gates.ts`, which gates the content repository the
pages read. A disabled feature keeps its code, CMS model and data untouched.

| Variable | Default | Effect when not `true` |
|---|---|---|
| `FEATURE_EVENT_PROGRAMS` | `false` | Event programs (planned for 2027) are hidden: `/programs/*` returns 404, `/events` has no program filter and ignores `?program=`, navigation drops program links, and events show no program label. |
| `FEATURE_MEMBERSHIPS` | `false` | Memberships are not launched: the Home "Become a Member" section and `/memberships` show "Coming soon" and their buttons become "Join the waiting list" (a WhatsApp message to the business number) instead of the CMS invitation. |
| `FEATURE_COMING_SOON_LOCATION_PAGES` | `false` | Pages of locations whose CMS `status` is `comingSoon` (`/locations/:city`, its rooms, spaces and stays, and `/coworking/:city`) return 404. The location still appears as Coming soon in menus and on Home, without a link. Its pages open automatically once its `status` is `open`. |

Flags are read through `import.meta.env`, so their value is fixed when the site is
built: set it in the environment that runs the build, then release. Changing it in
Wix with `npx wix env set` does not affect a version that is already built. The same
applies to `CLOUDBEDS_ALLOWED_ORIGIN` and `PUBLIC_GOOGLE_MAPS_EMBED_API_KEY`.

## Search indexing safety

The Astro project is non-indexable by default, including development, preview,
and accidental Wix releases. It emits both a `noindex,nofollow` HTML directive
and an `X-Robots-Tag: noindex, nofollow` response header.

Do not enable indexing for technical Wix hosts or staging environments. At the
final production cutover, set both variables explicitly:

```bash
SEO_ALLOW_INDEXING=true
SITE_URL=https://www.circles.house
```

`SITE_URL` is also the canonical origin. Enabling indexing without a valid HTTPS
origin causes the application to fail closed instead of publishing ambiguous
SEO signals. Keep `SEO_ALLOW_INDEXING=false` until redirects, canonical routes,
the production sitemap, and Google Search Console are ready.

Even after production indexing is enabled, a request is indexable only when its
host exactly matches `SITE_URL`. Wix preview URLs and technical hosts therefore
remain `noindex` automatically.

There is intentionally no development `robots.txt` rule that blocks all
crawling: crawlers must be able to read the `noindex` directive. The protection
is implemented in `src/layouts/SiteLayout.astro`, `src/middleware.ts`, and
`src/config/seo.ts`. Both variables are read at request time through
`src/config/seo-env.ts`. A value changed with `npx wix env set` reaches the site
only after a new release.

Wix injects its dashboard SEO tags (marked `wix-seo-tag`) into every page.
`WIX_SEO_TAGS` decides which pages keep them (`src/config/wix-seo-tags.ts`):

- `keep` (default): Wix tags stay on every page.
- `dynamic`: removed on dynamic routes and 404s, where Wix can only give a
  generic per-route title. Static pages keep them and drop our own title and
  description, each only if Wix provides it; our canonical wins.
- `all`: removed everywhere.

The per-post tags of Wix Blog posts are always kept.

Where Wix tags are removed, `SiteLayout` writes the Open Graph and Twitter tags
from the CMS instead (`src/config/social-tags.ts`). The image is the page's
`socialImage`, then its main photo, then `public/images/shared/social/default.jpg`.
Static pages and blog posts also get this image when Wix has none for them, and
posts without a description in Wix use their excerpt, shortened.

Other Wix embeds (cookie consent, analytics) are never removed. Every page
carries `<!-- circles-build: <commit> -->` to confirm which build Wix serves.

## Sitemaps

Wix generates `/sitemap.xml` with the static pages and blog posts, but not the
pages built from the CMS. `/sitemap-cms.xml` (`src/services/content/sitemap.ts`)
lists those. At launch, submit both in Google Search Console and add a
`Sitemap:` line for `/sitemap-cms.xml` in the Wix robots.txt editor.

## Redirects from the previous site

`src/config/legacy-redirects.ts` maps the URLs of the previous `www.circles.house`
site to the current ones, and the middleware applies it. Add retired URLs there,
not as page files: Wix lists every page file in its sitemap.

## Validation before preview or release

Run the complete local gate before creating any Wix version:

```bash
npm test
npm run check
npm run build
npm run assets:check
npm run docs:check
npm run cms:audit
git status --short
```

`cms:audit` is the pass/fail health check used by the gate. For diagnostics,
`npm run cms:audit:summary` prints collection details and
`npm run cms:audit:dump` prints the complete raw audit. These commands are
read-only; seeds remain separate and require explicit authorization.

Do not preview or release with failing checks, unexpected Git changes, or a
failed CMS audit.

## Preview / staging workflow

> **Known problem (2026-12-02):** none of the previews tested served the uploaded
> build; releases did. Until this is solved, do not accept a preview as evidence.
> Compare the `<!-- circles-build: <commit> -->` comment in the page source with
> the commit you expect.

Wix preview is the intended staging mechanism for this project. Before creating a
preview, keep the Wix-hosted environment non-indexable:

```bash
npx wix env set --key SEO_ALLOW_INDEXING --value false
npm run preview
```

Open the preview URL printed by Wix and verify at least Home, navigation,
locations, rooms, events, responsive layouts, CMS content, and Cloudbeds
redirects. Verify the SEO barriers against that URL:

```bash
curl -I https://PREVIEW_URL
curl -sS https://PREVIEW_URL | rg -i 'meta name="robots"|rel="canonical"'
```

Expected staging result:

```text
X-Robots-Tag: noindex, nofollow
<meta name="robots" content="noindex,nofollow">
no canonical tag
```

Never connect the production domain or enable indexing from a preview.

## Wix release workflow

A release uploads a version to the Wix-managed project. While the replacement
site is still being developed, every release must remain non-indexable:

```bash
npx wix env set --key SEO_ALLOW_INDEXING --value false
npm run release -- --version-type minor --comment "Describe the release"
```

Creating a release is not approval to replace the current production site.
Keep `www.circles.house` connected to the existing site until the launch
checklist below has been accepted.

## Final production cutover

Only enable indexing after all of the following are ready:

- Wix CMS content and permissions have passed the global audit.
- Every public route renders successfully without fixture content.
- Cloudbeds redirects use approved production URLs.
- Legal pages, analytics consent, accessibility, redirects, canonical paths,
  sitemap, and `robots.txt` have been accepted.
- The new site is connected to the single primary production domain.
- The old-to-new URL redirect map is ready.
- Google Search Console ownership and post-launch monitoring are available.

Keep the release non-indexable during the domain connection and smoke test.
Then configure the canonical origin and explicitly opt in:

```bash
npx wix env set --key SITE_URL --value https://www.circles.house
npx wix env set --key SEO_ALLOW_INDEXING --value true
npm run release -- --version-type minor --comment "Enable production indexing"
```

After the release, verify the public response:

```bash
curl -I https://www.circles.house/
curl -sS https://www.circles.house/ | rg -i 'meta name="robots"|rel="canonical"'
curl -I https://www.circles.house/robots.txt
curl -I https://www.circles.house/sitemap.xml
```

Expected production result:

```text
no X-Robots-Tag: noindex header
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://www.circles.house/...">
```

If an SEO or deployment problem appears, immediately set
`SEO_ALLOW_INDEXING=false`, release the safe configuration, and restore the
previous production version from the Wix dashboard if necessary.

## Development workflow

Keep one logical change per commit and use the Git commit history as the
canonical record of development. Patch files are no longer part of the active
contribution workflow.

Before committing, run the checks appropriate to the change. Share it through a pull
request, as described in [CONTRIBUTING.md](CONTRIBUTING.md), and record the validation
evidence and remaining findings there.

Before approving a change, follow the
[technical review playbook](docs/technical-review-playbook.md). It explains the
per-commit diff audit, visual comparison with Figma, responsive and functional
checks, CMS validation, automated commands, review decisions, and the evidence
recorded in the pull request.

The [documentation index](docs/README.md) defines which questions are owned by
pull requests, Figma, Wix, and Git.

## Content architecture

Pages only use the `ContentRepository` interface in `src/domain/content.ts`.

- `src/services/content/fixtures.ts` is the offline/dev source.
- `src/services/content/wix-cms.ts` is the Wix CMS adapter.
- The Wix adapter never merges or falls back to fixtures. Missing required CMS
  content fails visibly so it can be corrected before release.
- An indexable build refuses to use `CONTENT_SOURCE=fixtures`.
- Set `CONTENT_SOURCE=wix` only after the Wix project contains the required
  canonical `CH...` collections with published data.

Required Wix singleton convention:

- `CHSiteSettings`: one item with `key = global`
- `CHPages`: one published item per page, composed through `CHPageSections` and
  `CHSectionItems`

`CHRooms` references `CHLocations` through its `location` field and requires a
published location before rooms can be rendered.

### Staging CMS data

The Wix site currently linked in `wix.config.json` is the staging CMS. It is
not Wix's native Sandbox feature: staging and the future production CMS are
separate Wix sites that share one versioned collection model.

Preview the additive staging seed without writing anything:

```bash
npm run cms:seed
```

Apply it only to the approved staging `siteId`:

```bash
npm run cms:seed:staging
```

The seed covers the canonical `CH...` collections and representative
references, dates, arrays, and Rich Content. It creates missing records and
never deletes or replaces existing CMS content. The script aborts before any
write if `wix.config.json` does not point to the approved staging site. Run
`npm run cms:audit` afterwards and inspect the content in the Wix dashboard.

Do not change the approved staging ID inside the seed script to load production
content. Production will use a separate, explicitly reviewed migration and
content-import workflow.

## Cloudbeds

The website does not process availability, dates, personal data, or payments. A visitor
chooses a room and follows its CMS-managed `bookingUrl` to Cloudbeds. Set
`CLOUDBEDS_ALLOWED_ORIGIN` to reject links outside the approved Cloudbeds origin.

The fixture URLs intentionally point only to the Cloudbeds host. Replace them with the
real room-specific links before any production release.

## WhatsApp

Customer-facing WhatsApp actions use direct `wa.me` links instead of short links. The
audited production number and message templates are centralized in
`src/lib/whatsapp.ts` for flexible stays, coworking tours, coworking-pass questions,
referrals and general enquiries. The Member Hub keeps its separate WhatsApp community
invitation.

Membership has no account, authentication or application flow. Every membership CTA
(`Become a Member`, `Apply` or `Join us` in legacy CMS content) is normalized to the
single `Circles | Entrepreneur Hub` WhatsApp invitation. The Memberships page remains
an informational destination, but joining always happens in WhatsApp.

Wix CMS stores these destinations as external CTA URLs. Update the centralized code
and the matching CMS records together if the business number, messages or community
invitation changes. WhatsApp opens the conversation; CRM synchronization and Meta
webhooks are a separate backend integration.

## Wix-managed setup

This repository is already linked to its Wix-managed project through
`wix.config.json`. On a new workstation, install dependencies and authenticate:

```bash
npm install
npx wix login
npx wix whoami
npx wix env pull
```

Do not run another linking or project-creation workflow, and do not hand-write
the IDs in `wix.config.json`. Environment values and access tokens must never be
committed.

Then use the commands generated by Wix for build, preview, environment variables, and
release. The preview, release, SEO, and production-cutover procedures above are
the canonical operating runbook for this repository.

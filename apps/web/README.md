# @viviendaencrisis/web

Frontend Next.js (App Router, Next 16 — read `node_modules/next/dist/docs/` before using unfamiliar APIs; `cacheComponents` is enabled).

## Ownership (parallel work streams)

| Paths | Stream | Tasks |
|---|---|---|
| `app/page.tsx`, `app/prices/page.tsx`, `app/data/{page,download,methodology}`, `app/about/**`, `app/privacy`, `components/landing/**`, `components/content/**`, `components/consent/**` | WEB-CONTENT | VC-0019 |
| `app/prices/{evolution,compare,affordability,ranking}`, `components/charts/**` | WEB-CHARTS | VC-0020, VC-0022, VC-0024 |
| `app/prices/map`, `app/data/explorer`, `components/maps/**`, `public/geo/**` | WEB-MAPS | VC-0023 |
| `app/login/**`, `app/account/**`, `app/admin/**`, `components/auth/**`, `components/admin/**`, `components/layout/NavAccount.tsx`, `lib/auth/**` | WEB-AUTH | VC-0017, VC-0034 |
| `app/layout.tsx`, `app/globals.css`, `components/layout/*` (except NavAccount), `components/ui/**`, `lib/api.ts`, `lib/format.ts`, `lib/nav.ts`, `src/i18n/**` | orchestrator (shared; propose changes in your PR description) | VC-0014 |

Design: `STYLEGUIDE.md` at repo root, tokens in `app/globals.css` (use CSS variables, CSS Modules, no Tailwind, `border-radius: 0`). Structure/content reference: `apps/wireframe/src/pages/**`.
Accessibility: every chart has an accessible data table in a `<details>` element and an `aria-label` summary (memoir §16). Keyboard navigable, visible focus, contrast AA.

i18n: next-intl. Every user-facing string lives in `messages/es/<namespace>.json` (and its `messages/en/` twin, same keys), registered in `messages/<locale>/index.ts`. Each stream creates its own namespace files (`pages.<page>.*`, `charts.*`, `maps.*`, `auth.*`, `admin.*`, `landing.*`, `consent.*`…). URLs and code are English; UI copy is Spanish.

## Rendering matrix (build time first)

The production container scales to zero, so anything computed at runtime is paid again on every cold start. Work is moved to `next build` wherever the output does not depend on the request.

`next build` output (with the API reachable at build time, as in the deploy pipeline):

| Route | Mode | Data |
|---|---|---|
| `/`, `/data/download` | ○ static, revalidate 1 d / expire 1 w | fetched from the API at build time and baked into the HTML |
| `/prices`, `/prices/map`, `/data`, `/data/explorer`, `/data/methodology`, `/about/**`, `/privacy`, `/sitemap.xml`, `/robots.txt`, OG images | ○ static | nothing fetched per request by the server (map and explorer load static `public/geo` files) |
| `/prices/evolution`, `/prices/compare`, `/prices/affordability`, `/prices/ranking` | ◐ PPR | static shell; the `searchParams`-filtered view streams in, its API reads cached with `cacheLife("days")` |
| `/login`, `/account`, `/admin`, `/admin/users` | ◐ PPR | static shell; session-dependent content is rendered per request |

API reads live in `"use cache"` functions (`lib/charts/data.ts`, `components/landing/*Data.ts`) with `cacheLife("days")`, and every deploy rebuilds them with fresh data. If the API is unreachable during the build (CI builds before seeding), the build still succeeds: failed or partial reads are cached only for seconds, so those sections become dynamic holes (◐) fetched at runtime instead of baking an error into the page.

## Images (optimized at build time)

There is no runtime image optimizer (`/_next/image` encoding AVIF on a cold container took ~9 s).

1. Curate a source into `public/images/` with `pnpm images:optimize <input> <name> [maxWidth] --print` (max 1200 px).
2. `prebuild`/`predev` run `scripts/images/variants.mts`, which encodes every image in `public/images/` as AVIF and WebP at each srcset width (`src/lib/images/sizes.ts`, shared with `next.config.ts`) into `public/_img/` (ignored by Git, incremental).
3. Render it with `<Picture src={staticImport} sizes="…" alt="…" />` (`components/ui/Picture.tsx`): a `<picture>` with an AVIF `<source>` and the WebP `<img>` (width/height, `srcset`, lazy by default; `preload` for the LCP image). A plain `next/image` also works through the custom loader (`src/lib/images/loader.ts`), but serves WebP only.

`/_img/*` is served with `Cache-Control: public, max-age=31536000, immutable`; URLs carry the content hash of the source (`?v=`), so a changed image gets a new URL.

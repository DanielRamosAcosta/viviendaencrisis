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

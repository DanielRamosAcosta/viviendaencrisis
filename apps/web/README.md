# @viviendaencrisis/web

Frontend Next.js (App Router, Next 16 — read `node_modules/next/dist/docs/` before using unfamiliar APIs; `cacheComponents` is enabled).

## Ownership (parallel work streams)

| Paths | Stream | Tasks |
|---|---|---|
| `app/page.tsx`, `app/precios/page.tsx`, `app/datos/{page,descargar,metodologia}`, `app/info/**`, `components/landing/**`, `components/content/**` | WEB-CONTENT | VC-0019 |
| `app/precios/{evolucion,comparar,asequibilidad,ranking}`, `components/charts/**` | WEB-CHARTS | VC-0020, VC-0022, VC-0024 |
| `app/precios/metro-cuadrado`, `app/datos/explorador`, `components/maps/**`, `public/geo/**` | WEB-MAPAS | VC-0023 |
| `app/(auth)/**`, `app/cuenta/**`, `app/admin/**`, `components/auth/**`, `components/admin/**`, `components/layout/NavAccount.tsx`, `lib/auth/**` | WEB-AUTH | VC-0017, VC-0034 |
| `app/layout.tsx`, `app/globals.css`, `components/layout/*` (except NavAccount), `components/ui/**`, `lib/api.ts`, `lib/format.ts`, `lib/nav.ts` | orchestrator (shared; propose changes in your PR description) | VC-0014 |

Design: `STYLEGUIDE.md` at repo root, tokens in `app/globals.css` (use CSS variables, CSS Modules, no Tailwind, `border-radius: 0`). Structure/content reference: `apps/wireframe/src/pages/**`.
Accessibility: every chart has an accessible data table in a `<details>` element and an `aria-label` summary (memoir §16). Keyboard navigable, visible focus, contrast AA.

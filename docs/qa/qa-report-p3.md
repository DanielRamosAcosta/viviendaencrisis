# QA report — beta (P3)

Task: VC-0028 · Date: 2026-12-05 · Build audited: `2bde9a9` (production, Scaleway)

## Scope and method

- **Target**: production web container `viviendaencrisis0af3b1f1-web.functions.fnc.fr-par.scw.cloud`
  (same image as `viviendaencrisis.com`). The custom domain is blocked by the corporate filter on the
  audit machine (SNI-based), so browser calls to `api.viviendaencrisis.com` were proxied to the
  Scaleway API endpoint in the Playwright runs. Lighthouse runs could not be proxied: the blocked
  `/api/me` call shows up as a CORS error there (environment artefact, see BP note below).
- **Lighthouse 13.6** (Chromium 155), mobile (default throttling) and desktop preset, 15 routes.
- **Playwright + axe-core 4.14** (WCAG 2.0/2.1/2.2 A+AA + best-practice) on 17 routes: console
  errors, failed requests, raw i18n keys, horizontal overflow at 360/390/768/1280, meta tags.
- **Link crawl**: every `<a href>` found on those routes (internal + external), GET with redirects.
- **Keyboard-only walk** (Tab order, visible focus) of `/` (consent banner), `/prices/map` (table),
  `/prices/compare` (zone picker), `/login`.
- **Reduced motion**: landing loaded with `prefers-reduced-motion: reduce`, counted running animations.
- `robots.txt`, `sitemap.xml`, OpenGraph/Twitter tags, 404 status.

Login flow (magic link) was not exercised end to end: auth cookies do not work cross-site on the
Scaleway endpoints. The login form itself was checked with keyboard and axe.

## Lighthouse (before fixes)

Scores are Performance / Accessibility / Best practices / SEO.

| Route                   | Mobile                             | Desktop                              |
| ----------------------- | ---------------------------------- | ------------------------------------ |
| `/`                     | 92/100/96/100 (LCP 2.0 s, CLS 0)   | 83/100/96/100 (LCP 1.9 s, CLS 0)     |
| `/prices`               | 90/100/96/100 (LCP 1.9 s, CLS 0)   | 90/100/96/100 (LCP 1.1 s, CLS 0)     |
| `/prices/map`           | 92/100/96/100 (LCP 1.6 s, CLS 0)   | 91/100/96/100 (LCP 0.7 s, CLS 0)     |
| `/prices/evolution`     | 77/100/96/91\* (LCP 3.0 s, CLS 0)  | 78/100/96/100 (LCP 1.4 s, CLS 0.132) |
| `/prices/compare`       | 55/100/96/100 (LCP 4.4 s, CLS 0)   | 59/100/96/100 (LCP 4.2 s, CLS 0)     |
| `/prices/affordability` | 78/100/96/100 (LCP 1.4 s, CLS 0)   | 95/100/96/100 (LCP 0.5 s, CLS 0.031) |
| `/prices/ranking`       | 93/100/96/91\* (LCP 1.4 s, CLS 0)  | 95/100/96/100 (LCP 0.4 s, CLS 0.025) |
| `/data`                 | 98/100/96/100 (LCP 1.2 s, CLS 0)   | 100/100/96/100 (LCP 0.4 s, CLS 0)    |
| `/data/explorer`        | 94/100/96/100 (LCP 1.2 s, CLS 0.018) | 99/100/96/100 (LCP 0.4 s, CLS 0.011) |
| `/data/download`        | 95/100/96/100 (LCP 1.2 s, CLS 0)   | 100/100/96/100 (LCP 0.5 s, CLS 0)    |
| `/data/methodology`     | 96/100/96/100 (LCP 1.5 s, CLS 0)   | 95/100/96/100 (LCP 0.8 s, CLS 0)     |
| `/about`                | 96/100/96/92\* (LCP 1.4 s, CLS 0)  | 98/100/96/100 (LCP 0.7 s, CLS 0)     |
| `/about/faq`            | 91/100/96/100 (LCP 1.7 s, CLS 0)   | 94/100/96/100 (LCP 0.9 s, CLS 0)     |
| `/privacy`              | 89/100/96/100 (LCP 1.7 s, CLS 0)   | 90/100/96/100 (LCP 1.0 s, CLS 0)     |
| `/login`                | 86/100/96/54† (LCP 2.3 s, CLS 0)   | 92/100/96/54† (LCP 0.9 s, CLS 0.008) |

- \* SEO < 100 only because Lighthouse timed out fetching `robots.txt` on that run (cold start); the
  file is valid and served with 200.
- † `/login` is `noindex` and disallowed in `robots.txt` on purpose.
- BP 96 everywhere = `errors-in-console`. On the audit machine it is the blocked API (CORS). On the
  real domain the same audit still fails because anonymous visitors get a `401` from `GET /api/me`
  (see B9).
- Accessibility is 100 on every route (a first mobile run of `/` scored 91 due to a network change
  mid-run; the rerun scored 100).

## Per-route findings

| Route                   | axe violations                    | Overflow (360/390/768/1280) | Console / network        | Other                                          |
| ----------------------- | --------------------------------- | --------------------------- | ------------------------ | ---------------------------------------------- |
| `/`                     | —                                 | —                           | `/api/me` 401            | Consent banner hides focused links (B1)        |
| `/prices`               | —                                 | —                           | `/api/me` 401            |                                                |
| `/prices/map`           | —                                 | 360: +13 px (B2)            | `/api/me` 401            | No canonical (B6)                              |
| `/prices/evolution`     | —                                 | —                           | 2 lazy chunks 404 once (B10) | No canonical (B6); CLS 0.13 desktop (O2)   |
| `/prices/compare`       | `landmark-unique` (B5)            | 360/390: +203 px (B3)       | `/api/me` 401            | No canonical (B6); focus lost after picker (O3); LCP 4.2 s (O1) |
| `/prices/affordability` | —                                 | —                           | `/api/me` 401            | No canonical (B6); mobile TBT 780 ms (B11)     |
| `/prices/ranking`       | `landmark-unique` (B5)            | 360/390: +126 px (B4)       | `/api/me` 401            | No canonical (B6)                              |
| `/data`                 | —                                 | —                           | `/api/me` 401            |                                                |
| `/data/explorer`        | —                                 | —                           | `/api/me` 401            | No canonical (B6)                              |
| `/data/download`        | —                                 | —                           | `/api/me` 401            |                                                |
| `/data/methodology`     | —                                 | 360/390: +380 px (B4)       | `/api/me` 401            | Dead SERPAVI link (B7)                         |
| `/about`, `/about/*`    | —                                 | —                           | `/api/me` 401            |                                                |
| `/privacy`              | —                                 | —                           | `/api/me` 401            |                                                |
| `/login`                | —                                 | —                           | `/api/me` 401            | Keyboard order OK, label + visible focus OK    |

Passed everywhere: no raw i18n keys rendered, every page has one `<h1>`, `lang="es"`, title and
meta description; skip link works; visible focus ring on every focusable element walked; unknown
routes return 404; `robots.txt` and `sitemap.xml` valid (14 public URLs); OpenGraph/Twitter tags with
1200×630 image and alt text; reduced motion leaves **0** running animations on the landing.

## Prioritized bug list

| ID  | Sev    | Bug                                                                                                   | Status                       |
| --- | ------ | ----------------------------------------------------------------------------------------------------- | ---------------------------- |
| B1  | High   | Fixed consent banner covers the focused element while tabbing (WCAG 2.4.11 Focus Not Obscured)        | Fixed — PR #23               |
| B2  | Medium | `/prices/map` level segmented control overflows the viewport at 360 px                                | Fixed — PR #24               |
| B3  | Medium | `/prices/compare` YoY table widens the page at 360/390 (grid column sized to table max-content)       | Fixed — PR #24               |
| B4  | Medium | `/prices/ranking` (visually-hidden sort labels escape the scroller) and `/data/methodology` (long endpoint line in the TOC grid) overflow at 360/390 | Fixed — PR #24 |
| B5  | Low    | axe `landmark-unique`: section and inner table region share the same accessible name (compare, ranking) | Fixed — PR #25             |
| B6  | Low    | No `rel=canonical` on the six query-param tools (`/prices/*`, `/data/explorer`)                        | Fixed — PR #25               |
| B7  | Low    | SERPAVI link in methodology/sources returns 404                                                       | Fixed — PR #25 (content); landing copy owned by landing stream |
| B8  | Low    | Same dead SERPAVI URL in `components/landing/SourcesStrip.tsx`                                         | Owned by landing stream      |
| B9  | Low    | `GET /api/me` answers 401 to every anonymous visitor → console error → BP 96 on all routes             | Open (contract change: return 200/204 for anonymous) |
| B10 | Low    | Two lazy JS chunks of `/prices/evolution` returned 404 once, 200 on retry (deploy skew between containers) | Open — monitor; consider `deploymentId`/skew protection |
| B11 | Low    | `/prices/affordability` mobile TBT 780 ms (Recharts render: 1.6 s scripting in one chunk, 1.5k DOM nodes)                                           | Open                         |
| B12 | Low | 404 page has the generic title "Vivienda en Crisis" (WCAG 2.4.2 Page Titled) | Fixed — PR #27 |

### Owned by other streams (reported, not fixed here)

- **O1 — `/prices/compare` LCP 4.2–4.4 s** (perf 55–59): the LCP element is the server-rendered lead
  paragraph, delayed ~6.7 s by element render delay while the streamed chart section resolves.
  Suspense/loading structure of the prices pages.
- **O2 — `/prices/evolution` CLS 0.132 (desktop)**: the footer is pushed down when the chart replaces
  its skeleton (skeleton height ≠ final height). Suspense/loading structure.
- **O3 — `/prices/compare` keyboard**: after the zone-picker input, the next Tab lands on `<body>`
  (focus lost, likely the listbox closing on blur while it holds focus). `components/filters/ZonePicker`.
- **O4 — Landing**: dead SERPAVI URL in `SourcesStrip` (B8); hero image flagged by
  `image-delivery-insight` (desktop).

## Environment notes

- External links to `ine.es` could not be verified from the audit machine (connection refused by the
  filter); all other external links answered 2xx/3xx.
- CSS preload warnings ("preloaded but not used") are emitted by Next.js on client navigations and
  are not actionable.

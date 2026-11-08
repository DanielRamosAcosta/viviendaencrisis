# @viviendaencrisis/api

API REST (Hono + Node.js) de Vivienda en Crisis. Contrato: `packages/shared/src/schemas/api.ts`.

## Ownership of route modules (parallel work streams)

| Path | Stream | Task |
|---|---|---|
| `src/routes/geo`, `src/routes/prices` | API-DATOS | VC-0016 / VC-0020 |
| `src/routes/auth`, `src/routes/users`, `src/routes/admin`, `src/auth/**`, `src/middleware/auth.ts` | API-AUTH | VC-0017 / VC-0034 |
| `src/app.ts`, `src/db/*`, `src/lib/*` | orchestrator (ask before changing) | VC-0014 |

## Run

```bash
cp .env.example .env   # or export MONGO_URI from ~/.config/viviendaencrisis/atlas.env
pnpm --filter @viviendaencrisis/api dev
pnpm --filter @viviendaencrisis/api test   # mongodb-memory-server; on NixOS: docker run -d -p 27018:27017 mongo:8.0 and MONGO_TEST_URI=mongodb://localhost:27018
```

## Auth (VC-0017) and administration (VC-0034)

Passwordless only: [Better Auth](https://www.better-auth.com) with the `magicLink` plugin, mounted at `/api/auth/*` (`src/auth/auth.ts`). Users, sessions and verification tokens live in the Better Auth collections `user`, `session`, `verification` (`account` stays empty with magic links); `role` (`user` | `admin`) and `banned` are server-only additional fields.

- Magic link: 10 min, single use, stored hashed, rate limited (5/min per IP, plus the global limit, in production). `callbackURL`/`errorCallbackURL` must be absolute URLs on the web origins (`WEB_PUBLIC_URL` and its `www.` variant); anything else gets 403 (no open redirects). Defaults: `${WEB_PUBLIC_URL}/account` and `${WEB_PUBLIC_URL}/login`.
- Session: stored in MongoDB, 7 days, sliding (refreshed daily). Cookie `httpOnly`, `SameSite=Lax`; in production also `Secure` (`__Secure-` prefix) and `Domain=COOKIE_DOMAIN`, so `viviendaencrisis.com` and `api.viviendaencrisis.com` share it. CORS allows the web origins with `credentials: true`.
- Banned users get no new sessions (database hook), and banning deletes their sessions.
- Admin rules: `409 last_admin` if a change would leave no active admin; `409 self_demotion` when an admin demotes, bans or deletes themselves.
- Indexes for the auth collections are created on first use (`ensureAuthIndexes`).

Endpoints: `GET /api/me`, `PATCH|DELETE /api/users/me`, `GET /api/admin/users`, `GET|PATCH|DELETE /api/admin/users/:id`, `GET /api/admin/stats` (see the contract).

First admin (idempotent: creates or promotes; uses `MONGO_URI`/`MONGO_DB`):

```bash
pnpm --filter @viviendaencrisis/api seed:admin someone@example.com
```

### Email (Scaleway Transactional Email)

`src/auth/email.ts` sends the Spanish magic link email through the TEM HTTP API (fr-par) when `SCW_SECRET_KEY` and `SCW_DEFAULT_PROJECT_ID` are set; otherwise (dev/test) it prints the email to stdout. Both are required in production. Tests capture emails with `setEmailSender`.

Setup (2026-12-05):

- TEM offer `essential` subscribed in project "Vivienda en Crisis"; domain `viviendaencrisis.com` registered in fr-par, status `checked`.
- Cloudflare DNS (zone `viviendaencrisis.com`): TXT SPF `v=spf1 include:_spf.tem.scaleway.com -all`, TXT DKIM at `<project-id>._domainkey`, TXT DMARC at `_dmarc` (`v=DMARC1; p=none`). The optional blackhole MX suggested by Scaleway was not added.
- IAM application `viviendaencrisis-api-email` with policy `viviendaencrisis-api-email-send` (permission set `TransactionalEmailEmailFullAccess`, scoped to the project: it can send emails but not change domains). Its API key lives outside the repo in `~/.config/viviendaencrisis/scw-tem.env` (`SCW_SECRET_KEY`, `SCW_DEFAULT_PROJECT_ID`) and is injected into the production container as secrets.

Deliverability check (dummy link): `npx tsx --env-file=$HOME/.config/viviendaencrisis/scw-tem.env scripts/send-test-email.ts you@example.com`.

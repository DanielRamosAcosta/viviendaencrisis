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

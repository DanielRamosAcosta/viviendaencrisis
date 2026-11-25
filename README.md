# Vivienda en Crisis

Observatorio público de datos abiertos sobre el mercado de la vivienda en España: evolución de precios de alquiler y compraventa, comparativas entre zonas, mapas coropléticos por comunidad, provincia y municipio, asequibilidad (alquiler frente a renta) y una aproximación a las zonas tensionadas de la Ley 12/2023.

Trabajo Final de Máster — Máster Universitario en Desarrollo de Sitios y Aplicaciones Web (UOC).

- **Beta pública:** https://viviendaencrisis.com (API: https://api.viviendaencrisis.com/api/health)
- **Alternativa** (si una red corporativa bloquea el dominio, recién registrado): https://viviendaencrisis0af3b1f1-web.functions.fnc.fr-par.scw.cloud
- **Acceso de administración para el tribunal:** inicio de sesión sin contraseña (enlace mágico por correo); el rol de administrador se concede desde el panel `/admin/users` al correo que facilite el tribunal.

## Estructura del monorepo

| Ruta | Contenido |
|---|---|
| `apps/web` | Frontend Next.js 16 (React 19, TypeScript, next-intl, Recharts, Leaflet) |
| `apps/api` | API REST con Hono sobre Node.js, MongoDB, Better Auth (enlace mágico) |
| `apps/etl` | Pipeline ETL de datos abiertos (MIVAU, INE, IGN) y carga en MongoDB |
| `packages/shared` | Contratos compartidos (esquemas Zod) entre web, API y ETL |
| `data/processed` | Datos normalizados y geometrías (TopoJSON) versionados; fuentes en `data/SOURCES.md` |
| `docs/memory` | Memoria del TFM (Typst) |
| `infra` | Scripts y documentación de la infraestructura (Scaleway, Cloudflare) |
| `.github/workflows` | Integración continua (calidad, tests, e2e, Lighthouse, seguridad) y despliegue |

## Requisitos

- Node.js 26 (ver `.tool-versions`) y pnpm 10.30 (`corepack` o `npx pnpm@10.30.1`)
- Docker (para MongoDB local) — o una URI de MongoDB Atlas
- Opcional: Typst (memoria) y Mermaid CLI (diagramas)

## Instalación y ejecución local

```bash
pnpm install

# 1. Base de datos local
docker run -d --name vc-mongo -p 27017:27017 mongo:8.0

# 2. Cargar los datos abiertos ya procesados (≈45 s)
MONGO_URI=mongodb://localhost:27017/viviendaencrisis pnpm --filter @viviendaencrisis/etl seed

# 3. API (http://localhost:8080) — copia y ajusta las variables
cp apps/api/.env.example apps/api/.env
pnpm --filter @viviendaencrisis/api dev

# 4. Web (http://localhost:3000)
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @viviendaencrisis/web dev
```

En desarrollo, sin claves de Scaleway Transactional Email, el enlace mágico de inicio de sesión se muestra en la consola de la API. Para crear el primer administrador:

```bash
MONGO_URI=mongodb://localhost:27017/viviendaencrisis pnpm --filter @viviendaencrisis/api seed:admin tu@correo.es
```

Alternativa con contenedores: `docker compose up --build` (MongoDB + API + web).

## Regenerar los datos desde las fuentes oficiales

```bash
pnpm --filter @viviendaencrisis/etl etl   # extract + transform + load (requiere MONGO_URI)
```

## Calidad

```bash
pnpm check   # lint (incl. reglas Sonar), formato, ortografía del código, código muerto, duplicados, tipos y tests
pnpm e2e     # Playwright (Page Object Model, axe)
```

Cada pull request ejecuta además Lighthouse CI, el detector de diseño de impeccable, gitleaks y commitlint; cada fusión en `main` se despliega automáticamente en Scaleway Serverless Containers.

## Licencias

Código bajo licencia MIT. Memoria bajo CC BY-NC-ND 4.0. Datos: INE (CC BY 4.0), IGN (compatible con CC BY 4.0) y Ministerio de Vivienda y Agenda Urbana (reutilización conforme a la Ley 37/2007). Inventario completo de recursos de terceros en el anexo de la memoria.

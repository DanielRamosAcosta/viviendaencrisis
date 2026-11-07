# @viviendaencrisis/etl

Open data pipeline (VC-0018): downloads official data (MIVAU, INE, IGN), normalizes it into the
`packages/shared` contract and loads it into MongoDB.

```
extract    data/raw/            original downloads (not versioned) + _downloads.json (date, sha256)
transform  data/processed/      geodata.json, price_series.ndjson, manifest.json, geometries/**
load       MongoDB              geodata and price_series collections (idempotent upsert + indexes)
```

Sources, licences, transformations and gaps: [`data/SOURCES.md`](../../data/SOURCES.md).

## Usage

```sh
pnpm --filter @viviendaencrisis/etl extract     # --force to download again
pnpm --filter @viviendaencrisis/etl transform
MONGO_URI=... pnpm --filter @viviendaencrisis/etl load
pnpm --filter @viviendaencrisis/etl etl         # all three steps
pnpm --filter @viviendaencrisis/etl test        # vitest
```

- `MONGO_URI` (required) and `MONGO_DB` (default `viviendaencrisis`). With an env file:
  `pnpm --filter @viviendaencrisis/etl exec tsx --env-file=/path/atlas.env src/load.ts`.
- `load --drop` drops and recreates both collections; `load --geodata-only` reloads territories only.

## Outputs

- `geodata.json`: territories without geometry (`code`, `level`, `name`, `parentCode`, `properties`).
- `geometries/{regions,provinces,municipalities}.topojson`: whole-Spain view (~200 m tolerance),
  one object per file with the same name, properties exactly `{ code, name }`, WGS84 (the Canary
  Islands stay at their real position; any inset is a rendering concern).
- `geometries/municipalities/{provinceCode}.topojson`: 52 files, object `municipalities`, ~40 m
  tolerance, for drilling into a province.
- `price_series.ndjson`: one observation per line, validated with `PriceObservation` (Zod).
- `manifest.json`: counts per dataset/indicator/unit/level, year range, unmatched names, geometry
  file sizes, download metadata.

## Indexes created by `load`

- `geodata`: `{code:1}` unique, `{level:1, parentCode:1}`, `{geometry:'2dsphere'}`.
- `price_series`: unique `{geoCode, indicator, unit, periodicity, year, period, source}` and
  `{indicator:1, year:1, period:1}`.

Geometries rejected by the 2dsphere index (self-intersections introduced by simplification) are
repaired with a polygon union; if that fails they are stored as `null`.

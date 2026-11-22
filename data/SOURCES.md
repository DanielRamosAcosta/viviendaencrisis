# Data sources (third-party resources)

Inventory of the open datasets integrated by the ETL pipeline (`apps/etl`). Everything is downloaded
directly from the publishing bodies. No value is interpolated or imputed: whatever is missing at the
source is missing in `data/processed/`.

- **Download date**: 2026-12-05. The exact date, size and SHA-256 of each file are recorded in
  `data/processed/manifest.json` → `downloads`.
- **Generation**: `pnpm --filter @viviendaencrisis/etl etl` (extract → transform → load).
- **Output contract**: `geodata` and `price_series` (see `packages/shared/src/schemas/{geo,prices}.ts`).

## Summary

| Dataset (`dataset`)              | Publisher | Indicator · unit · periodicity        | Levels                                         | Time coverage                    | Rows   |
| -------------------------------- | --------- | ------------------------------------- | ---------------------------------------------- | -------------------------------- | ------ |
| `mivau-valor-tasado`             | MIVAU     | `sale` · `eur_m2` · Q                 | Spain, 19 regions, 52 provinces                | 1995-Q1 → 2026-Q2                | 8,910  |
| `mivau-valor-tasado-mun`         | MIVAU     | `sale` · `eur_m2` · Q                 | 297 municipalities (> 25,000 inhabitants)      | 2005-Q1 → 2026-Q2                | 24,861 |
| `serpavi`                        | MIVAU     | `rent` · `eur_m2` and `eur_month` · A | 19 regions, 52 provinces, 2,616 municipalities | 2011 → 2024                      | 59,280 |
| `ine-ipv-25171`                  | INE       | `hpi` · `index` (base 2015) · Q       | Spain, 19 regions                              | 2007-Q1 → 2025-Q4                | 1,520  |
| `ine-adrh`                       | INE       | `household_income` · `eur_year` · A   | Spain, 19 regions, 52 provinces                | 2015 → 2024 (Spain: 2021 → 2024) | 691    |
| `ine-ipc-50913`                  | INE       | `cpi` · `index` (base 2021) · A       | Spain, 19 regions                              | 2009 → 2025                      | 340    |
| Municipal register (table 29005) | INE       | `geodata.properties.population`       | 8,138 municipalities (+ aggregates)            | 1 Jan 2026                       | —      |
| Municipal boundaries (EGRN)      | IGN       | geometries                            | 19 regions, 52 provinces, 8,131 municipalities | 2020-10-21 edition               | —      |

Total `price_series`: **95,602** observations. Total `geodata`: **8,210** territories.

Terminology: "region" = comunidad or ciudad autónoma (contract code `CA` + INE code).

---

## 1. Mean appraised value of free-market housing (regions and provinces)

- **Publisher**: Ministerio de Vivienda y Agenda Urbana (MIVAU), from mortgage appraisals made by
  appraisal companies. Published in the statistical bulletin ("Boletín estadístico") hosted by the
  Ministerio de Transportes y Movilidad Sostenible. Original title: "Valor tasado medio de vivienda libre".
- **URL**: <https://cdn.transportes.gob.es/estadistica/BoletinOnline2/35101000.xls>
  (index: <https://boletinestadistico.transportes.gob.es/2?nivel=2&orden=35000000>).
- **Licence / reuse**: public sector information reusable under Spanish Law 37/2007 and Royal Decree
  1495/2011 (general conditions: cite the source, do not distort the data, state the update date).
  Attribution: "Fuente: Ministerio de Vivienda y Agenda Urbana".
- **Coverage**: Spain, 17 regions + Ceuta and Melilla, 52 provinces; quarterly 1995-Q1 → 2026-Q2;
  €/m² of free-market housing (all dwelling ages).
- **Transformations**:
  - One sheet per four-year block; the "Año YYYY" row and the quarter row ("1º"…"4º") are detected
    and the quarterly/annual change columns are discarded.
  - Names → INE codes through an alias table (`apps/etl/src/lib/territories.ts`).
  - Single-province regions (Asturias, Balearic Islands, Cantabria, Madrid, Murcia, Navarra, La Rioja)
    and Ceuta and Melilla: the value is published once and assigned to both the region code **and**
    its only province (same territory; not an imputation).
  - The "Ceuta y Melilla" aggregate is discarded (it has no territorial code).
  - Rounded to 1 decimal to remove floating point noise from the XLS.
- **Gaps**: cells marked "n.r" (not representative) are left out.

## 2. Mean appraised value of free-market housing (municipalities > 25,000 inhabitants)

- **Publisher / licence**: as above.
- **URL**: <https://cdn.transportes.gob.es/estadistica/BoletinOnline2/35103500.xls>
- **Coverage**: 297 distinct municipalities; quarterly 2005-Q1 → 2026-Q2 (one `TnAyyyy` sheet per quarter).
- **Transformations**:
  - Uses the "Total" column of the appraised value block (not the "up to five years" / "more than
    five years" columns).
  - The file has no codes: names are matched against the INE municipal register (table 29005),
    normalizing accents and articles ("Ejido (El)" ≡ "Ejido, El"), first within the province and
    otherwise by a unique national match (the source lists some towns under the wrong province,
    e.g. Almuñécar under Córdoba).
  - 8 manual equivalences verified by hand (Mahón→Maó 07032, Palma de Mallorca→Palma 07040,
    Santa Eulalia del Río→07054, Santa Coloma Gramanet→08245, Puerto de Santa María→11027,
    San Cristóbal Laguna→38023, "Santa Cruz deTenerife"→38038, Vitoria→Vitoria-Gasteiz 01059).
  - Unmatched names: 0 (listed in `manifest.json` → `unmatchedLabels`).
- **Gaps**: municipalities below the threshold or with "n.r" in a given quarter.

## 3. SERPAVI – state rent price reference system

- **Publisher**: MIVAU ("Sistema Estatal de Referencia del Precio del Alquiler de Vivienda";
  statistical exploitation of tax data — personal income tax form 100 — crossed with the Cadastre).
- **URL**: <https://cdn.mivau.gob.es/portal-web-mivau/vivienda/serpavi/2026-03_09_bd_SERPAVI_2011-2024%20-%20DEFINITIVO%20WEB_v2.xlsx>
  (page: <https://www.mivau.gob.es/vivienda/alquila-bien-es-tu-derecho/serpavi>).
- **Licence / reuse**: Law 37/2007 and Royal Decree 1495/2011, citing the source
  ("Fuente: Ministerio de Vivienda y Agenda Urbana, SERPAVI").
- **Coverage**: annual 2011 → 2024; regions, provinces and municipalities sheets (2,616
  municipalities with data).
- **Transformations**:
  - Variables used (apartments in multi-family buildings, "vivienda colectiva", the most common
    rented typology): `ALQM2_LV_M_VC_AA` → `rent`/`eur_m2` (median monthly rent per m²) and
    `ALQTBID12_M_VC_AA` → `rent`/`eur_month` (median monthly rent of the dwelling).
  - Not loaded: 25th/75th percentiles, single-family typology (VU), counts and surfaces.
  - District and census-section sheets are not loaded (outside the territorial contract).
  - Rounded to 2 decimals.
- **Gaps**: no national total; País Vasco and Navarra (foral tax regime, no AEAT data) only have
  recent years; municipalities with few contracts have no value (statistical confidentiality at source).

## 4. INE – House Price Index (IPV), table 25171

- **Publisher**: Instituto Nacional de Estadística (INE). Original title: "Índice de Precios de Vivienda".
- **URL**: Tempus3 API <https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/25171?tip=AM&nult=200>
  (operation page: <https://www.ine.es/dyngs/INEbase/es/operacion.htm?c=Estadistica_C&cid=1254736152838&menu=ultiDatos&idp=1254735976607>).
- **Licence / reuse**: INE legal notice: free reuse, including commercial, citing the source
  ("Fuente: INE"), under Law 37/2007.
- **Coverage**: Spain + 19 regions, quarterly 2007-Q1 → 2025-Q4.
- **Transformations**: only the "General · Índice" series (new / second-hand housing and change
  rates are discarded; rates can be derived from the index). Territorial codes are taken from the
  API `MetaData`.
- **Gaps**: no province or municipality breakdown in this table.

## 5. INE – Household Income Distribution Atlas (ADRH), table 53689

- **Publisher / licence**: INE (as above). Original title: "Atlas de Distribución de Renta de los Hogares".
- **URL**: <https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/53689?tip=AM&nult=30>
- **Coverage**: net mean income per household ("Renta neta media por hogar", €/year). Provinces and
  regions 2015 → 2024; Spain 2021 → 2024 (what the table publishes).
- **Transformations**: only the "Dato base" values of that indicator. The year is the income
  reference year as published by INE.
- **Gaps / decisions**: **the municipality level is not included**. It lives in 52 per-province
  tables (30824…31295) mixing municipalities, districts and census sections; the API refuses the
  download because of its volume ("No puede mostrarse por restricciones de volumen") even when
  filtering the indicator, and the full CSV is ~400 MB per province. Left as future work.

## 5b. INE – Consumer Price Index (IPC), table 50913

- **Publisher / licence**: INE (as above). Original title: "Índice de Precios de Consumo. Índices por
  comunidades autónomas: general y de grupos ECOICOP" (base 2021).
- **URL**: <https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/50913?tip=AM&nult=204&tv=762:304092&tv=3:83>
  (filtered to "Índice general" · "Índice"; the table also includes the national total).
- **Use**: price criterion of the tension indicator (`GET /api/prices/tension`): rent growth vs CPI
  growth over the same five years. Regions use their own CPI; provinces and municipalities use the
  CPI of their region (INE does not publish CPI below region level); Spain's CPI is the fallback.
- **Transformations**: annual average of the 12 monthly values of the general index, rounded to 3
  decimals. Incomplete years (fewer than 12 published months) are left out, so the current year is
  never partial.
- **Gaps**: none in the period covered (2009 → 2025).

## 6. INE – Municipal register, official population figures (table 29005)

- **Publisher / licence**: INE (as above). Original title: "Cifras oficiales de población de los
  municipios españoles: Revisión del Padrón Municipal".
- **URL**: <https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/29005?tip=AM&nult=1&tv=18:451>
  (sex = total).
- **Use**: official list of 8,138 municipalities (code and name) and `properties.population` at
  1 Jan 2026. Also used as the dictionary to match the municipal appraised value names.
- **Transformations**: the population of provinces, regions and Spain is the **sum** of the
  municipal figures of the same year (API tables 2852/2853 stop at 2021). Names are displayed with
  the article first ("Rozas de Madrid, Las" → "Las Rozas de Madrid").
- **Downloaded but unused**: tables 2852 and 2853 (kept in `data/raw` for reference).

## 7. Geometries – IGN municipal boundaries (EGRN)

- **Publisher**: Instituto Geográfico Nacional (IGN) / Centro Nacional de Información Geográfica
  (CNIG), product "Líneas límite municipales" (Equipamiento Geográfico de Referencia Nacional,
  SIGLIM INSPIRE), edition 2020-10-21.
- **Distribution used**: the Web Mercator shapefile redistributed unchanged by MIVAU for the
  SERPAVI viewers: <https://cdn.mivau.gob.es/portal-web-mivau/vivienda/serpavi/EGRN_Municipios_WM_20201021.zip>
  (the CNIG download centre requires an interactive licence acceptance and returned HTTP 403 to
  automated requests).
- **Licence**: CC BY 4.0 (<https://creativecommons.org/licenses/by/4.0/>), attribution
  "© Instituto Geográfico Nacional de España".
- **Processing** (mapshaper 0.6, MPL-2.0): reprojection to WGS84, filter to INE municipality codes
  (01–52), Visvalingam simplification with a minimum interval and `keep-shapes`. Provinces and
  regions are dissolved from the simplified municipalities so all borders coincide. The Canary
  Islands keep their real coordinates.
  - Whole-Spain view, ~200 m tolerance: `geometries/regions.topojson` (19 features, ~131 KB),
    `geometries/provinces.topojson` (52, ~195 KB), `geometries/municipalities.topojson` (8,131, ~2.7 MB).
  - Per-province detail, ~40 m tolerance: `geometries/municipalities/{provinceCode}.topojson`
    (52 files, largest ~292 KB).
  - Each file has one object (`regions` / `provinces` / `municipalities`) and properties exactly
    `{ code, name }` with contract codes; names come from the INE register.
- **MongoDB load** (`geodata.geometry`): regions and provinces from the whole-Spain files,
  municipalities from the detail files; converted to GeoJSON, duplicate vertices and degenerate
  rings removed, RFC 7946 winding. Geometries rejected by the `2dsphere` index because of
  simplification self-intersections are repaired with a polygon union (`polygon-clipping`,
  non-zero rule); unrepairable ones would be stored as `null`. Last load: 17 repaired, 0 `null`.
  `properties.areaKm2` is computed from the simplified geometry (approximate).
- **Gaps**: shared territories without an INE municipality code (53xxx condominiums) are dropped;
  7 municipalities of the 2026 register have no geometry in the 2020 edition (created or recoded
  afterwards): listed in `manifest.json` → `geometries.municipalitiesWithoutGeometry`.

## 8. Cadastre

- **Not included.** Cadastre use/surface data is not needed for the MVP indicators and its bulk
  download (INSPIRE / per-municipality CAT files) is not cheap; SERPAVI already crosses tax data
  with the Cadastre for rents.

## Discarded or pending sources

- **INE IPVA** (rental housing price index, tables 59056-59061): not loaded for time reasons;
  SERPAVI covers rents with euro levels.
- **Real estate portals** (Idealista, Fotocasa…): no scraping has been done.

/**
 * TRANSFORM: reads data/raw/, normalizes everything into the data contract and writes
 * data/processed/{geodata.json, price_series.ndjson, manifest.json, geometries/**}.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";
import type { MultiPolygon, Polygon } from "geojson";
import XLSX from "xlsx";
import { GeoZone } from "@viviendaencrisis/shared";
import { cleanGeometry, geometryAreaKm2 } from "./lib/geo.js";
import { displayName, levelOf, round } from "./lib/normalize.js";
import { GEOMETRIES_DIR, PROCESSED_DIR, RAW_DIR } from "./lib/paths.js";
import { PROVINCES, REGIONS, provinceParent } from "./lib/territories.js";
import { PriceObservation, seriesKey, type GeoDataLite, type PriceSeries } from "./lib/types.js";
import { RAW_SOURCES, rawSource } from "./sources.js";
import { buildGeometries } from "./transformers/geometries.js";
import {
  transformCensusMunicipalities,
  transformCpi,
  transformHouseholdIncome,
  transformHpi,
  type IneSeries,
} from "./transformers/ine.js";
import {
  buildMunicipalityIndex,
  parseAppraisalSheet,
  parseMunicipalAppraisalSheet,
  parseSerpaviSheet,
  type Row,
} from "./transformers/mivau.js";

const LEVEL_ORDER = ["country", "region", "province", "municipality"];
const rawPath = (id: string) => path.join(RAW_DIR, rawSource(id).file);
const readJson = async <T>(p: string): Promise<T> => JSON.parse(await readFile(p, "utf8")) as T;
const sheetRows = (ws: XLSX.WorkSheet): Row[] =>
  XLSX.utils.sheet_to_json<Row>(ws, { header: 1, raw: true, defval: null });

function log(msg: string) {
  console.log(`[transform] ${msg}`);
}

async function main() {
  for (const s of RAW_SOURCES)
    if (!existsSync(path.join(RAW_DIR, s.file)))
      throw new Error(`Missing raw file ${s.file}; run extract first`);
  await mkdir(GEOMETRIES_DIR, { recursive: true });
  const unmatched: Record<string, string[]> = {};

  // ------------------------------------------------------------------ geodata (territories)
  const municipalities = transformCensusMunicipalities(
    await readJson<IneSeries[]>(rawPath("ine-census-municipalities-29005")),
  );
  log(`census municipalities: ${municipalities.length}`);
  const populationYear = Math.max(...municipalities.map((m) => m.year ?? 0));

  const geodata = new Map<string, GeoDataLite>();
  geodata.set("ES", {
    code: "ES",
    level: "country",
    name: "España",
    parentCode: null,
    properties: {},
  });
  for (const r of REGIONS)
    geodata.set(`CA${r.ine}`, {
      code: `CA${r.ine}`,
      level: "region",
      name: displayName(r.name).replace("Castilla - La Mancha", "Castilla-La Mancha"),
      parentCode: "ES",
      properties: {},
    });
  for (const p of PROVINCES)
    geodata.set(p.code, {
      code: p.code,
      level: "province",
      name: displayName(p.name),
      parentCode: provinceParent(p.code),
      properties: {},
    });
  for (const m of municipalities)
    geodata.set(m.code, {
      code: m.code,
      level: "municipality",
      name: displayName(m.name),
      parentCode: m.code.slice(0, 2),
      properties:
        m.population !== null
          ? { population: m.population, populationYear: m.year ?? undefined }
          : {},
    });

  // Population of provinces / regions / Spain = sum of the official municipal figures of the same year.
  const sums = new Map<string, number>();
  for (const m of municipalities) {
    if (m.population === null || m.year !== populationYear) continue;
    const province = m.code.slice(0, 2);
    for (const code of [province, provinceParent(province), "ES"])
      sums.set(code, (sums.get(code) ?? 0) + m.population);
  }
  for (const [code, population] of sums) {
    const g = geodata.get(code);
    if (g) g.properties = { ...g.properties, population, populationYear };
  }

  // ------------------------------------------------------------------ geometries
  const namesOf = (level: string) =>
    new Map([...geodata.values()].filter((g) => g.level === level).map((g) => [g.code, g.name]));
  const { files: geometryFiles } = await buildGeometries(
    rawPath("ign-municipalities"),
    path.join(RAW_DIR, "_mapshaper"),
    GEOMETRIES_DIR,
    {
      region: namesOf("region"),
      province: namesOf("province"),
      municipality: namesOf("municipality"),
    },
  );
  for (const [file, info] of Object.entries(geometryFiles))
    if (!file.startsWith("municipalities/"))
      log(`geometries ${file}: ${info.features} features, ${info.bytes} bytes`);
  const detail = Object.entries(geometryFiles).filter(([f]) => f.startsWith("municipalities/"));
  log(
    `geometries municipalities/*: ${detail.length} files, max ${Math.max(...detail.map(([, i]) => i.bytes))} bytes`,
  );

  // Area (km²): regions/provinces from the overview files, municipalities from the detail files.
  const withGeometry = new Set<string>();
  const areaFrom = async (file: string, layer: string) => {
    const topo = await readJson<Topology>(path.join(GEOMETRIES_DIR, file));
    const fc = feature(topo, topo.objects[layer]) as unknown as GeoJSON.FeatureCollection;
    for (const f of fc.features) {
      const g = geodata.get(String(f.id));
      withGeometry.add(String(f.id));
      const geom = cleanGeometry(f.geometry as Polygon | MultiPolygon);
      if (g && geom) g.properties = { ...g.properties, areaKm2: round(geometryAreaKm2(geom), 2) };
    }
  };
  await areaFrom("regions.topojson", "regions");
  await areaFrom("provinces.topojson", "provinces");
  for (const [file] of detail) await areaFrom(file, "municipalities");

  // ------------------------------------------------------------------ price series
  const all: PriceSeries[] = [];

  // MIVAU appraised value: regions + provinces
  {
    const wb = XLSX.readFile(rawPath("mivau-valor-tasado"));
    let n = 0;
    const um = new Set<string>();
    for (const name of wb.SheetNames) {
      const { series, unmatched: u } = parseAppraisalSheet(sheetRows(wb.Sheets[name]));
      all.push(...series);
      n += series.length;
      u.forEach((x) => um.add(x));
    }
    unmatched["mivau-valor-tasado"] = [...um];
    log(`mivau appraised value (regions/provinces): ${n}`);
  }

  // MIVAU appraised value: municipalities > 25k inhabitants
  {
    const index = buildMunicipalityIndex(municipalities);
    const wb = XLSX.readFile(rawPath("mivau-valor-tasado-municipios"));
    let n = 0;
    const um = new Set<string>();
    for (const name of wb.SheetNames) {
      const { series, unmatched: u } = parseMunicipalAppraisalSheet(
        name,
        sheetRows(wb.Sheets[name]),
        index,
      );
      all.push(...series);
      n += series.length;
      u.forEach((x) => um.add(x));
    }
    unmatched["mivau-valor-tasado-mun"] = [...um].sort();
    log(`mivau appraised value (municipalities): ${n}, unmatched names: ${um.size}`);
  }

  // SERPAVI (sheet and column names are the source's own)
  {
    const wb = XLSX.readFile(rawPath("serpavi"), { sheets: ["CCAA", "Provincias", "Municipios"] });
    const regions = parseSerpaviSheet(
      sheetRows(wb.Sheets.CCAA),
      "CCAA",
      (c) => `CA${c.padStart(2, "0")}`,
    );
    const provinces = parseSerpaviSheet(sheetRows(wb.Sheets.Provincias), "CPRO", (c) =>
      c.padStart(2, "0"),
    );
    const munis = parseSerpaviSheet(sheetRows(wb.Sheets.Municipios), "CUMUN", (c) =>
      c.padStart(5, "0"),
    );
    all.push(...regions, ...provinces, ...munis);
    log(
      `serpavi: regions ${regions.length}, provinces ${provinces.length}, municipalities ${munis.length}`,
    );
  }

  // INE house price index and household income
  {
    const hpi = transformHpi(await readJson<IneSeries[]>(rawPath("ine-ipv-25171")));
    const income = transformHouseholdIncome(await readJson<IneSeries[]>(rawPath("ine-adrh-53689")));
    const cpi = transformCpi(await readJson<IneSeries[]>(rawPath("ine-ipc-50913")));
    all.push(...hpi, ...income, ...cpi);
    log(`ine hpi: ${hpi.length}, ine household income: ${income.length}, ine cpi: ${cpi.length}`);
  }

  // Validate (shared Zod contract), drop orphans, dedupe by unique key (last wins = latest sheet).
  const byKey = new Map<string, PriceSeries>();
  const orphans = new Set<string>();
  for (const row of all) {
    const parsed = PriceObservation.parse(row);
    if (!geodata.has(parsed.geoCode)) {
      orphans.add(parsed.geoCode);
      continue;
    }
    byKey.set(seriesKey(parsed), parsed);
  }
  const series = [...byKey.values()].sort(
    (a, b) =>
      a.indicator.localeCompare(b.indicator) ||
      a.unit.localeCompare(b.unit) ||
      a.geoCode.localeCompare(b.geoCode) ||
      a.year - b.year ||
      a.period - b.period,
  );
  if (orphans.size)
    log(
      `WARNING: ${orphans.size} geo codes without territory dropped: ${[...orphans].slice(0, 20).join(", ")}`,
    );

  // ------------------------------------------------------------------ write
  const geoList = [...geodata.values()]
    .map((g) => GeoZone.parse(g))
    .sort(
      (a, b) =>
        LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.code.localeCompare(b.code),
    );
  await writeFile(path.join(PROCESSED_DIR, "geodata.json"), JSON.stringify(geoList) + "\n");
  await writeFile(
    path.join(PROCESSED_DIR, "price_series.ndjson"),
    series.map((s) => JSON.stringify(s)).join("\n") + "\n",
  );

  // Manifest
  interface Group {
    indicator: string;
    unit: string;
    periodicity: string;
    source: string;
    dataset: string;
    level: string;
    count: number;
    geoCodes: Set<string>;
    minYear: number;
    maxYear: number;
    lastPeriod: string;
  }
  const groups = new Map<string, Group>();
  for (const s of series) {
    const level = levelOf(s.geoCode);
    const k = [s.indicator, s.unit, s.periodicity, s.source, s.dataset, level].join("|");
    let g = groups.get(k);
    if (!g) {
      g = {
        indicator: s.indicator,
        unit: s.unit,
        periodicity: s.periodicity,
        source: s.source,
        dataset: s.dataset,
        level,
        count: 0,
        geoCodes: new Set(),
        minYear: s.year,
        maxYear: s.year,
        lastPeriod: "",
      };
      groups.set(k, g);
    }
    g.count++;
    g.geoCodes.add(s.geoCode);
    g.minYear = Math.min(g.minYear, s.year);
    g.maxYear = Math.max(g.maxYear, s.year);
    const label = s.periodicity === "Q" ? `${s.year}-Q${s.period}` : `${s.year}`;
    if (label > g.lastPeriod) g.lastPeriod = label;
  }
  const downloadsPath = path.join(RAW_DIR, "_downloads.json");
  const downloads = existsSync(downloadsPath)
    ? await readJson<Record<string, unknown>>(downloadsPath)
    : {};
  const manifest = {
    generatedAt: new Date().toISOString(),
    contract:
      "price_series unique key: (geoCode, indicator, unit, periodicity, year, period, source)",
    totals: {
      price_series: series.length,
      geodata: geoList.length,
      geodataByLevel: Object.fromEntries(
        LEVEL_ORDER.map((l) => [l, geoList.filter((g) => g.level === l).length]),
      ),
    },
    yearRange: {
      min: Math.min(...series.map((s) => s.year)),
      max: Math.max(...series.map((s) => s.year)),
    },
    series: [...groups.values()]
      .map(({ geoCodes, ...g }) => ({ ...g, territories: geoCodes.size }))
      .sort(
        (a, b) =>
          a.dataset.localeCompare(b.dataset) ||
          a.unit.localeCompare(b.unit) ||
          a.level.localeCompare(b.level),
      ),
    geometries: {
      source: "IGN EGRN municipal boundaries 2020-10-21 (via MIVAU), CC BY 4.0",
      overviewToleranceMeters: 200,
      detailToleranceMeters: 40,
      files: Object.fromEntries(
        Object.entries(geometryFiles).map(([k, v]) => [
          k,
          { features: v.features, bytes: v.bytes, droppedCodes: v.dropped },
        ]),
      ),
      municipalitiesWithoutGeometry: [...namesOf("municipality").keys()].filter(
        (code) => !withGeometry.has(code),
      ),
    },
    population: {
      source: "INE municipal register (table 29005)",
      year: populationYear,
      aggregation: "province/region/ES = sum of municipalities",
    },
    unmatchedLabels: unmatched,
    droppedOrphanGeoCodes: [...orphans],
    downloads,
  };
  await writeFile(
    path.join(PROCESSED_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n",
  );
  log(`wrote ${series.length} price_series rows, ${geoList.length} geodata entries`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

/**
 * MIVAU parsers: appraised value of free-market housing ("valor tasado", statistical bulletin)
 * and SERPAVI (state rent reference system).
 * Sheets are given as row arrays (sheet_to_json with header:1) so these functions stay pure.
 */
import {
  nameKeys,
  parseQuarter,
  parseQuarterSheetName,
  parseSpanishNumber,
  round,
} from "../lib/normalize.js";
import { provinceByName, regionByName, SINGLE_PROVINCE_REGIONS } from "../lib/territories.js";
import type { PriceSeries } from "../lib/types.js";

export type Row = unknown[];
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

/**
 * Resolves a row label of table 35101000 to contract codes. Rows of single-province regions
 * (and Ceuta/Melilla) also yield the province code, since both territories coincide.
 */
export function resolveAppraisalLabel(label: string): string[] {
  const l = label.trim();
  if (/^total nacional$/i.test(l)) return ["ES"];
  if (/ceuta y melilla/i.test(l)) return []; // aggregate without territorial code
  const region = regionByName(l);
  if (region)
    return SINGLE_PROVINCE_REGIONS[region]
      ? [`CA${region}`, SINGLE_PROVINCE_REGIONS[region]]
      : [`CA${region}`];
  const province = provinceByName(l);
  return province ? [province] : [];
}

/**
 * Table 35101000 (mean appraised value of free-market housing, €/m², regions + provinces).
 * Each sheet covers 4 years: a header row with "Año YYYY" cells, then a row of quarter labels.
 */
export function parseAppraisalSheet(
  rows: Row[],
  dataset = "mivau-valor-tasado",
): {
  series: PriceSeries[];
  unmatched: string[];
} {
  const series: PriceSeries[] = [];
  const unmatched: string[] = [];
  const yearRowIdx = rows.findIndex((r) => r.some((c) => /^Año\s+\d{4}/i.test(str(c))));
  if (yearRowIdx < 0) return { series, unmatched };
  const yearRow = rows[yearRowIdx];
  // First row after the year row where at least 4 cells are quarter labels.
  let qRowIdx = -1;
  for (let i = yearRowIdx + 1; i < Math.min(rows.length, yearRowIdx + 5); i++) {
    if (
      rows[i].filter((c) => parseQuarter(c) !== null && /º|^\s*[1-4]\s*$/.test(str(c))).length >= 4
    ) {
      qRowIdx = i;
      break;
    }
  }
  if (qRowIdx < 0) return { series, unmatched };
  const qRow = rows[qRowIdx];
  const columns: { col: number; year: number; quarter: number }[] = [];
  let currentYear: number | null = null;
  for (let c = 0; c < qRow.length; c++) {
    const y = str(yearRow[c]).match(/^Año\s+(\d{4})/i);
    if (y) currentYear = Number(y[1]);
    if (/variaci/i.test(str(yearRow[c]))) currentYear = null;
    const q = parseQuarter(qRow[c]);
    if (currentYear !== null && q !== null && /º|^\s*[1-4]\s*$/.test(str(qRow[c])))
      columns.push({ col: c, year: currentYear, quarter: q });
  }
  for (let i = qRowIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    const labelCell = row.find((c) => typeof c === "string" && str(c) !== "");
    const label = str(labelCell);
    if (!label || /^n\.r/i.test(label) || /^fuente|^nota|^\(/i.test(label)) continue;
    const values = columns.map(({ col }) => parseSpanishNumber(row[col]));
    if (values.every((v) => v === null)) continue;
    const codes = resolveAppraisalLabel(label);
    if (codes.length === 0) {
      if (!/ceuta y melilla/i.test(label)) unmatched.push(label);
      continue;
    }
    columns.forEach(({ year, quarter }, k) => {
      const v = values[k];
      if (v === null) return;
      for (const geoCode of codes)
        series.push({
          geoCode,
          indicator: "sale",
          unit: "eur_m2",
          periodicity: "Q",
          year,
          period: quarter,
          value: round(v, 1),
          source: "MIVAU",
          dataset,
        });
    });
  }
  return { series, unmatched };
}

export interface MunicipalityIndex {
  /** province code -> name key -> municipality codes */
  byProvince: Map<string, Map<string, Set<string>>>;
  /** name key -> municipality codes (all Spain) */
  national: Map<string, Set<string>>;
}

export function buildMunicipalityIndex(
  municipalities: { code: string; name: string }[],
): MunicipalityIndex {
  const byProvince = new Map<string, Map<string, Set<string>>>();
  const national = new Map<string, Set<string>>();
  const add = (m: Map<string, Set<string>>, k: string, code: string) => {
    if (!m.has(k)) m.set(k, new Set());
    m.get(k)!.add(code);
  };
  for (const { code, name } of municipalities) {
    const prov = code.slice(0, 2);
    if (!byProvince.has(prov)) byProvince.set(prov, new Map());
    for (const k of nameKeys(name)) {
      add(byProvince.get(prov)!, k, code);
      add(national, k, code);
    }
  }
  return { byProvince, national };
}

/**
 * Manual equivalences for MIVAU spellings that differ from the INE official name
 * (historic Castilian names, typos). Verified by hand against the INE municipal register.
 */
export const MUNICIPALITY_ALIASES: Record<string, string> = {
  mahon: "07032", // Maó
  "palma de mallorca": "07040", // Palma
  "santa eulalia del rio": "07054", // Santa Eulària des Riu
  "santa coloma gramanet": "08245", // Santa Coloma de Gramenet
  "puerto de santa maria": "11027", // El Puerto de Santa María
  "san cristobal laguna": "38023", // San Cristóbal de La Laguna
  "santa cruz detenerife": "38038", // Santa Cruz de Tenerife (typo in source)
  vitoria: "01059", // Vitoria-Gasteiz
};

/** Finds the INE code of a municipality by name, preferring the given province. */
export function matchMunicipality(
  index: MunicipalityIndex,
  name: string,
  provinceCode: string | null,
): string | null {
  const keys = nameKeys(name);
  for (const k of keys) if (MUNICIPALITY_ALIASES[k]) return MUNICIPALITY_ALIASES[k];
  if (provinceCode) {
    const p = index.byProvince.get(provinceCode);
    for (const k of keys) {
      const hit = p?.get(k);
      if (hit && hit.size === 1) return [...hit][0];
    }
  }
  // Fallback: unique match nationwide (the source sometimes lists a town under the wrong province).
  for (const k of keys) {
    const hit = index.national.get(k);
    if (hit && hit.size === 1) return [...hit][0];
  }
  return null;
}

/**
 * Table 35103500 (municipalities over 25,000 inhabitants), one sheet per quarter named "TnAyyyy".
 * Uses the "Total" column of the valuation block (all ages of the dwelling).
 */
export function parseMunicipalAppraisalSheet(
  sheetName: string,
  rows: Row[],
  index: MunicipalityIndex,
  dataset = "mivau-valor-tasado-mun",
): { series: PriceSeries[]; unmatched: string[] } {
  const series: PriceSeries[] = [];
  const unmatched: string[] = [];
  const period = parseQuarterSheetName(sheetName);
  if (!period) return { series, unmatched };
  const headerIdx = rows.findIndex((r) => r.some((c) => /^municipio$/i.test(str(c))));
  if (headerIdx < 0) return { series, unmatched };
  const header = rows[headerIdx];
  const provinceCol = header.findIndex((c) => /^provincia$/i.test(str(c)));
  const municipalityCol = header.findIndex((c) => /^municipio$/i.test(str(c)));
  const appraisalsCol = header.findIndex((c) => /tasaciones/i.test(str(c)));
  let valueCol = -1;
  for (let i = headerIdx + 1; i <= headerIdx + 2 && valueCol < 0; i++) {
    const r = rows[i] ?? [];
    valueCol = r.findIndex(
      (c, j) => /^total$/i.test(str(c)) && (appraisalsCol < 0 || j < appraisalsCol),
    );
  }
  if (valueCol < 0) return { series, unmatched };
  let province: string | null = null;
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    const provinceLabel = str(row[provinceCol]);
    if (provinceLabel) province = provinceByName(provinceLabel) ?? province;
    const municipality = str(row[municipalityCol]);
    if (!municipality || /^total$/i.test(municipality)) continue;
    const v = parseSpanishNumber(row[valueCol]);
    if (v === null) continue;
    const code = matchMunicipality(index, municipality, province);
    if (!code) {
      unmatched.push(`${provinceLabel || province || "?"} / ${municipality}`);
      continue;
    }
    series.push({
      geoCode: code,
      indicator: "sale",
      unit: "eur_m2",
      periodicity: "Q",
      year: period.year,
      period: period.quarter,
      value: round(v, 1),
      source: "MIVAU",
      dataset,
    });
  }
  return { series, unmatched };
}

/**
 * SERPAVI sheets (regions / provinces / municipalities). Uses the median for apartments in
 * multi-family buildings ("vivienda colectiva", VC):
 *  - ALQM2_LV_M_VC_yy  -> rent, eur_m2 (median monthly rent per m²)
 *  - ALQTBID12_M_VC_yy -> rent, eur_month (median monthly rent of the whole dwelling)
 */
export function parseSerpaviSheet(
  rows: Row[],
  codeColumn: string,
  toGeoCode: (raw: string) => string,
  dataset = "serpavi",
): PriceSeries[] {
  const out: PriceSeries[] = [];
  const header = (rows[0] ?? []).map(str);
  const codeIdx = header.indexOf(codeColumn);
  if (codeIdx < 0) throw new Error(`SERPAVI: column ${codeColumn} not found`);
  const measures: { col: number; unit: "eur_m2" | "eur_month"; year: number }[] = [];
  header.forEach((h, col) => {
    let m = h.match(/^ALQM2(?:mes)?_LV_M_VC_(\d{2})$/i);
    if (m) measures.push({ col, unit: "eur_m2", year: 2000 + Number(m[1]) });
    m = h.match(/^ALQTBID12_M_VC_(\d{2})$/i);
    if (m) measures.push({ col, unit: "eur_month", year: 2000 + Number(m[1]) });
  });
  for (let i = 1; i < rows.length; i++) {
    const raw = str(rows[i][codeIdx]);
    if (!/^\d+$/.test(raw)) continue;
    const geoCode = toGeoCode(raw);
    for (const { col, unit, year } of measures) {
      const v = parseSpanishNumber(rows[i][col]);
      if (v === null) continue;
      out.push({
        geoCode,
        indicator: "rent",
        unit,
        periodicity: "A",
        year,
        period: 0,
        value: round(v, 2),
        source: "MIVAU",
        dataset,
      });
    }
  }
  return out;
}

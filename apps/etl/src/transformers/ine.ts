/**
 * INE Tempus JSON (DATOS_TABLA?tip=AM) parsers.
 */
import {
  municipalityCode,
  parseInePeriod,
  provinceCode,
  regionCode,
  round,
} from "../lib/normalize.js";
import type { PriceSeries } from "../lib/types.js";

export interface IneMeta {
  Id: number;
  T3_Variable: string;
  Nombre: string;
  Codigo: string;
}
export interface IneSeries {
  COD: string;
  Nombre: string;
  MetaData: IneMeta[];
  Data: {
    Anyo: number;
    T3_Periodo?: string;
    FK_Periodo?: number;
    Valor: number | null;
    Secreto?: boolean;
  }[];
}

/** Maps an INE territorial MetaData entry to a contract geo code, or null if not territorial. */
export function ineTerritoryCode(meta: IneMeta[]): string | null {
  for (const m of meta) {
    const v = m.T3_Variable.toLowerCase();
    if (v === "total nacional" || (m.Codigo === "00" && /nacional|total/i.test(m.Nombre)))
      return "ES";
    if (v.startsWith("comunidades")) return m.Codigo === "00" ? "ES" : regionCode(m.Codigo);
    if (v === "provincias") return m.Codigo === "00" ? "ES" : provinceCode(m.Codigo);
    if (v === "municipios") return municipalityCode(m.Codigo);
  }
  return null;
}

export function metaName(meta: IneMeta[], variableStartsWith: string): string | undefined {
  return meta.find((m) => m.T3_Variable.toLowerCase().startsWith(variableStartsWith.toLowerCase()))
    ?.Nombre;
}

/** INE IPV (house price index, table 25171): general index (base 2015) by region and Spain. */
export function transformHpi(series: IneSeries[], dataset = "ine-ipv-25171"): PriceSeries[] {
  const out: PriceSeries[] = [];
  for (const s of series) {
    const kind = metaName(s.MetaData, "general, vivienda");
    const measure = metaName(s.MetaData, "índices y tasas");
    if (kind !== "General" || measure !== "Índice") continue;
    const geoCode = ineTerritoryCode(s.MetaData);
    if (!geoCode) continue;
    for (const d of s.Data) {
      const p = parseInePeriod(d.T3_Periodo ?? d.FK_Periodo);
      if (p?.periodicity !== "Q" || d.Valor === null || d.Secreto) continue;
      out.push({
        geoCode,
        indicator: "hpi",
        unit: "index",
        periodicity: "Q",
        year: d.Anyo,
        period: p.period,
        value: round(d.Valor, 3),
        source: "INE",
        dataset,
      });
    }
  }
  return out;
}

/**
 * INE CPI (table 50913, base 2021): annual average of the monthly general index for Spain and each
 * region. Only complete years (12 published months) are kept, so the current year is never partial.
 */
export function transformCpi(series: IneSeries[], dataset = "ine-ipc-50913"): PriceSeries[] {
  const out: PriceSeries[] = [];
  for (const s of series) {
    if (metaName(s.MetaData, "grupos ecoicop") !== "Índice general") continue;
    if (metaName(s.MetaData, "índices y tasas") !== "Índice") continue;
    const geoCode = ineTerritoryCode(s.MetaData);
    if (!geoCode) continue;
    const byYear = new Map<number, number[]>();
    for (const d of s.Data) {
      if (d.Valor === null || d.Secreto || !/^M\d{2}$/.test(d.T3_Periodo ?? "")) continue;
      byYear.set(d.Anyo, [...(byYear.get(d.Anyo) ?? []), d.Valor]);
    }
    for (const [year, values] of [...byYear].sort(([a], [b]) => a - b)) {
      if (values.length !== 12) continue;
      out.push({
        geoCode,
        indicator: "cpi",
        unit: "index",
        periodicity: "A",
        year,
        period: 0,
        value: round(values.reduce((a, b) => a + b, 0) / 12, 3),
        source: "INE",
        dataset,
      });
    }
  }
  return out;
}

/** INE ADRH (table 53689): net mean income per household, Spain / region / province. */
export function transformHouseholdIncome(series: IneSeries[], dataset = "ine-adrh"): PriceSeries[] {
  const out: PriceSeries[] = [];
  for (const s of series) {
    const indicator = s.MetaData.find((m) => /renta neta media por hogar/i.test(m.Nombre));
    const dataType = metaName(s.MetaData, "tipo de dato");
    if (!indicator || (dataType && dataType !== "Dato base")) continue;
    const geoCode = ineTerritoryCode(s.MetaData);
    if (!geoCode) continue;
    for (const d of s.Data) {
      if (d.Valor === null || d.Secreto) continue;
      out.push({
        geoCode,
        indicator: "household_income",
        unit: "eur_year",
        periodicity: "A",
        year: d.Anyo,
        period: 0,
        value: round(d.Valor, 2),
        source: "INE",
        dataset,
      });
    }
  }
  return out;
}

export interface CensusMunicipality {
  code: string;
  name: string;
  population: number | null;
  year: number | null;
}

/** INE municipal register (padrón, table 29005): municipalities with official name and latest population. */
export function transformCensusMunicipalities(series: IneSeries[]): CensusMunicipality[] {
  const out: CensusMunicipality[] = [];
  for (const s of series) {
    const m = s.MetaData.find((x) => x.T3_Variable === "Municipios");
    if (!m || !/^\d{5}$/.test(m.Codigo)) continue;
    const latest = [...s.Data].sort((a, b) => b.Anyo - a.Anyo)[0];
    out.push({
      code: m.Codigo,
      name: m.Nombre,
      population: latest && latest.Valor !== null ? latest.Valor : null,
      year: latest ? latest.Anyo : null,
    });
  }
  return out;
}

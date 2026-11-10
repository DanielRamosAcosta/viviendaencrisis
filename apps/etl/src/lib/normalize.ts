// cspell:ignore tercer tercero cuarto
import type { GeoLevel } from "@viviendaencrisis/shared";

/**
 * Pure normalization helpers (unit tested). No I/O here.
 */

/**
 * Parses a number that may come in Spanish format ("1.234,5"), plain JS format ("1234.5"),
 * or as a native number. Returns null for empty / non representative markers ("n.r", "-", "..").
 */
export function parseSpanishNumber(input: unknown): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === "number") return Number.isFinite(input) ? input : null;
  let s = String(input).trim();
  if (s === "") return null;
  if (/^(n\.?r\.?|n\.?d\.?|-+|\.+|s\/d|na|nan)$/i.test(s)) return null;
  s = s.replace(/[\s €%]/g, "");
  const hasComma = s.includes(",");
  const hasDot = s.includes(".");
  if (hasComma && hasDot) {
    // Whichever separator appears last is the decimal one.
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (hasComma) {
    s = s.replace(",", ".");
  } else if (hasDot) {
    // "1.234" (thousands) vs "1.5" (decimal): Spanish thousands groups have exactly 3 digits.
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Rounds to `decimals` places to remove binary floating point noise (1842.3000000000002). */
export function round(value: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

/** Strips accents, lowercases, and canonicalizes Spanish article/qualifier placement. */
export function normalizeName(input: string): string {
  let s = input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’'`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  // "Palmas (Las)" -> "las palmas", "Asturias (Principado de )" -> "principado de asturias"
  const paren = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(s);
  if (paren) s = `${paren[2].trim()} ${paren[1].trim()}`;
  // "Ejido, El" -> "el ejido", "Rozas de Madrid, Las" -> "las rozas de madrid"
  const comma = /^(.*),\s*(el|la|los|las|l'|lo|o|a|os|as|es|sa|ses|s'|els|les|en|na)$/.exec(s);
  if (comma) s = `${comma[2]}${comma[2].endsWith("'") ? "" : " "}${comma[1].trim()}`;
  return s
    .replace(/[^a-z0-9ñ/' ]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/' /g, "'")
    .trim();
}

/**
 * Human-friendly version of an INE official name: moves a trailing article/qualifier to the
 * front ("Rozas de Madrid, Las" -> "Las Rozas de Madrid", "Madrid, Comunidad de" ->
 * "Comunidad de Madrid", "Hospitalet de Llobregat, L'" -> "L'Hospitalet de Llobregat").
 * Bilingual names are reordered per part.
 */
export function displayName(input: string): string {
  return input
    .split("/")
    .map((part) => {
      const s = part.trim();
      const m = /^(.+?),\s*([^,]+)$/.exec(s);
      if (!m) return s;
      const [, base, art] = m;
      if (art.length > 25) return s;
      return art.endsWith("'") ? `${art}${base}` : `${art} ${base}`;
    })
    .join("/");
}

/** All lookup keys for a (possibly bilingual "Alicante/Alacant") name. */
export function nameKeys(input: string): string[] {
  const keys = new Set<string>();
  keys.add(normalizeName(input));
  for (const part of input.split("/")) {
    const k = normalizeName(part);
    if (k) keys.add(k);
  }
  return [...keys];
}

/** INE region (comunidad autónoma) code ("13" or 13) -> contract code ("CA13"). */
export function regionCode(ineCode: string | number): string {
  const n = String(ineCode).trim().replace(/^CA/i, "");
  if (!/^\d{1,2}$/.test(n)) throw new Error(`Invalid region code: ${ineCode}`);
  return `CA${n.padStart(2, "0")}`;
}

/** Province code to 2-digit string. */
export function provinceCode(code: string | number): string {
  const n = String(code).trim();
  if (!/^\d{1,2}$/.test(n)) throw new Error(`Invalid province code: ${code}`);
  return n.padStart(2, "0");
}

/** Municipality code to 5-digit string. */
export function municipalityCode(code: string | number): string {
  const n = String(code).trim();
  if (!/^\d{4,5}$/.test(n)) throw new Error(`Invalid municipality code: ${code}`);
  return n.padStart(5, "0");
}

/** Infers the territorial level from a contract geo code. */
export function levelOf(code: string): GeoLevel {
  if (code === "ES") return "country";
  if (/^CA\d{2}$/.test(code)) return "region";
  if (/^\d{2}$/.test(code)) return "province";
  if (/^\d{5}$/.test(code)) return "municipality";
  throw new Error(`Unknown geo code format: ${code}`);
}

/** Parses a quarter label as written by the sources ("1º", "T3", "Primer trimestre", "4") -> 1..4. */
export function parseQuarter(label: unknown): number | null {
  if (label === null || label === undefined) return null;
  const s = normalizeName(String(label));
  // Spanish ordinal words used in the source spreadsheets.
  const words: Record<string, number> = {
    primer: 1,
    primero: 1,
    segundo: 2,
    tercer: 3,
    tercero: 3,
    cuarto: 4,
  };
  for (const [w, q] of Object.entries(words)) if (s.startsWith(w)) return q;
  const m = /^(?:t\s*)?([1-4])\s*(?:o|º|t)?\b/.exec(s) ?? /^t([1-4])$/.exec(s);
  return m ? Number(m[1]) : null;
}

/** Parses MIVAU sheet names like "T1A2005" or "T3A2024 " -> {year, quarter}. */
export function parseQuarterSheetName(name: string): { year: number; quarter: number } | null {
  const m = /^T([1-4])A(\d{4})$/i.exec(name.trim());
  return m ? { year: Number(m[2]), quarter: Number(m[1]) } : null;
}

/**
 * Parses an INE Tempus period. Accepts T3_Periodo strings ("T1".."T4", "A", "M01") or
 * FK_Periodo numeric ids (19..22 = quarters, 28 = annual).
 */
export function parseInePeriod(
  rawPeriod: string | number | undefined,
): { periodicity: "Q" | "A"; period: number } | null {
  if (rawPeriod === undefined || rawPeriod === null) return null;
  if (typeof rawPeriod === "number") {
    if (rawPeriod >= 19 && rawPeriod <= 22) return { periodicity: "Q", period: rawPeriod - 18 };
    if (rawPeriod === 28) return { periodicity: "A", period: 0 };
    return null;
  }
  const s = rawPeriod.trim().toUpperCase();
  const q = /^T([1-4])$/.exec(s);
  if (q) return { periodicity: "Q", period: Number(q[1]) };
  if (s === "A" || s === "") return { periodicity: "A", period: 0 };
  return null;
}

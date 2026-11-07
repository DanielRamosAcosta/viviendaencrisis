import { describe, expect, it } from "vitest";
import {
  regionCode,
  displayName,
  levelOf,
  municipalityCode,
  normalizeName,
  parseInePeriod,
  parseQuarter,
  parseQuarterSheetName,
  parseSpanishNumber,
  provinceCode,
  round,
} from "../src/lib/normalize.js";
import { regionByName, provinceByName, SINGLE_PROVINCE_REGIONS } from "../src/lib/territories.js";

describe("parseSpanishNumber", () => {
  it.each([
    ["1.234,5", 1234.5],
    ["1.234.567,89", 1234567.89],
    ["1234,5", 1234.5],
    ["1.234", 1234],
    ["12,5 €", 12.5],
    ["-3,2%", -3.2],
    ["1234.5", 1234.5],
    ["1,234.5", 1234.5],
    [" 987 ", 987],
    [1842.3000000000002, 1842.3000000000002],
  ])("parses %j", (input, expected) => {
    expect(parseSpanishNumber(input)).toBeCloseTo(expected as number, 8);
  });

  it.each([null, undefined, "", "n.r", "N.R.", "-", "..", "abc", Number.NaN])(
    "returns null for %j",
    (input) => {
      expect(parseSpanishNumber(input)).toBeNull();
    },
  );
});

describe("round", () => {
  it("removes floating point noise", () => {
    expect(round(1842.3000000000002, 1)).toBe(1842.3);
    expect(round(1055.644036061)).toBe(1055.64);
  });
});

describe("territorial codes", () => {
  it("maps region codes", () => {
    expect(regionCode("13")).toBe("CA13");
    expect(regionCode(9)).toBe("CA09");
    expect(regionCode("CA05")).toBe("CA05");
    expect(() => regionCode("123")).toThrow();
  });
  it("pads province and municipality codes", () => {
    expect(provinceCode(8)).toBe("08");
    expect(municipalityCode("8019")).toBe("08019");
    expect(municipalityCode("28079")).toBe("28079");
    expect(() => municipalityCode("abc")).toThrow();
  });
  it("infers levels", () => {
    expect(levelOf("ES")).toBe("country");
    expect(levelOf("CA13")).toBe("region");
    expect(levelOf("28")).toBe("province");
    expect(levelOf("28079")).toBe("municipality");
    expect(() => levelOf("123")).toThrow();
  });
});

describe("name normalization", () => {
  it("canonicalizes articles in parentheses and after commas", () => {
    expect(normalizeName("Palmas (Las)")).toBe("las palmas");
    expect(normalizeName("Palmas de Gran Canaria, Las")).toBe("las palmas de gran canaria");
    expect(normalizeName("Ejido (El)")).toBe("el ejido");
    expect(normalizeName("Ejido, El")).toBe("el ejido");
    expect(normalizeName("Hospitalet de Llobregat (L')")).toBe("l'hospitalet de llobregat");
    expect(normalizeName("Hospitalet de Llobregat, L'")).toBe("l'hospitalet de llobregat");
    expect(normalizeName("Almería           ")).toBe("almeria");
  });
  it("builds display names", () => {
    expect(displayName("Rozas de Madrid, Las")).toBe("Las Rozas de Madrid");
    expect(displayName("Madrid, Comunidad de")).toBe("Comunidad de Madrid");
    expect(displayName("Hospitalet de Llobregat, L'")).toBe("L'Hospitalet de Llobregat");
    expect(displayName("Coruña, A")).toBe("A Coruña");
    expect(displayName("Madrid")).toBe("Madrid");
  });
  it("resolves MIVAU / INE spellings of regions and provinces", () => {
    expect(regionByName("Madrid (Comunidad de)")).toBe("13");
    expect(regionByName("Asturias (Principado de )")).toBe("03");
    expect(regionByName("Navarra (Com. Foral de)")).toBe("15");
    expect(regionByName("Comunidad Valenciana")).toBe("10");
    expect(regionByName("Comunitat Valenciana")).toBe("10");
    expect(regionByName("Barcelona")).toBeNull();
    expect(provinceByName("Palmas (Las)")).toBe("35");
    expect(provinceByName("Alicante/Alacant")).toBe("03");
    expect(provinceByName("Alicante")).toBe("03");
    expect(provinceByName("Araba/Alava")).toBe("01");
    expect(provinceByName("Coruña (A)")).toBe("15");
  });
  it("knows single-province regions", () => {
    expect(SINGLE_PROVINCE_REGIONS["13"]).toBe("28");
    expect(SINGLE_PROVINCE_REGIONS["18"]).toBe("51");
    expect(SINGLE_PROVINCE_REGIONS["01"]).toBeUndefined();
  });
});

describe("period parsing", () => {
  it("parses quarter labels", () => {
    expect(parseQuarter("1º ")).toBe(1);
    expect(parseQuarter("4º")).toBe(4);
    expect(parseQuarter("T3")).toBe(3);
    expect(parseQuarter("Segundo trimestre")).toBe(2);
    expect(parseQuarter("Trimestral")).toBeNull();
    expect(parseQuarter("5º")).toBeNull();
  });
  it("parses MIVAU quarterly sheet names", () => {
    expect(parseQuarterSheetName("T1A2005")).toEqual({ year: 2005, quarter: 1 });
    expect(parseQuarterSheetName("T4A2024  ")).toEqual({ year: 2024, quarter: 4 });
    expect(parseQuarterSheetName("Metadatos")).toBeNull();
  });
  it("parses INE periods", () => {
    expect(parseInePeriod("T2")).toEqual({ periodicity: "Q", period: 2 });
    expect(parseInePeriod("A")).toEqual({ periodicity: "A", period: 0 });
    expect(parseInePeriod(22)).toEqual({ periodicity: "Q", period: 4 });
    expect(parseInePeriod(28)).toEqual({ periodicity: "A", period: 0 });
    expect(parseInePeriod("M01")).toBeNull();
  });
});

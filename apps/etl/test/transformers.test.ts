import { describe, expect, it } from "vitest";
import { PriceObservation } from "@viviendaencrisis/shared";
import { cleanGeometry, repairGeometry, ringArea } from "../src/lib/geo.js";
import { finalizeTopology } from "../src/transformers/geometries.js";
import {
  transformCpi,
  transformHouseholdIncome,
  transformHpi,
  type IneSeries,
} from "../src/transformers/ine.js";
import {
  buildMunicipalityIndex,
  matchMunicipality,
  parseSerpaviSheet,
  parseMunicipalAppraisalSheet,
  parseAppraisalSheet,
  resolveAppraisalLabel,
} from "../src/transformers/mivau.js";

const n = null;

describe("MIVAU appraised value (regions/provinces)", () => {
  const rows = [
    [n, "Tabla 1"],
    [n, "Unidad: euros / m2"],
    [n, n, "Año 2025", n, n, n, "Año 2026", n, "Variación"],
    [n, n, "(trimestre)"],
    [n, n, "1º ", "2º", "3º", "4º ", "1º ", "2º", "Trimestral", "Anual"],
    [n, "TOTAL NACIONAL", 2033.4, 2093.5, 2153.4, 2230, 2315.7, 2355, 1.7, 12.5],
    [n, "Madrid (Comunidad de)", 3476.6, 3630.9, 3732.5, 3902.3, 4047.5, 4089.6, 1, 12.6],
    [n, "Lleida", "n.r", 1195.7, 1163.8000000000002, 1212.6, 1282.2, 1276.5, -0.4, 6.8],
    [n, "Ceuta y Melilla", 1966.6, 2027.2, 2023.7, 2107.5, 2161.6, 2184.9, 1.1, 7.8],
    [],
    [n, "n.r: el dato no es representativo"],
  ];
  const { series, unmatched } = parseAppraisalSheet(rows);

  it("maps years and quarters, skipping variation columns and n.r cells", () => {
    expect(unmatched).toEqual([]);
    const es = series.filter((s) => s.geoCode === "ES");
    expect(es).toHaveLength(6);
    expect(es.at(-1)).toMatchObject({
      year: 2026,
      period: 2,
      value: 2355,
      unit: "eur_m2",
      periodicity: "Q",
    });
    expect(series.filter((s) => s.geoCode === "25")).toHaveLength(5);
    expect(series.find((s) => s.geoCode === "25" && s.year === 2025 && s.period === 3)?.value).toBe(
      1163.8,
    );
  });
  it("emits single-province region rows for both region and province", () => {
    expect(series.filter((s) => s.geoCode === "CA13")).toHaveLength(6);
    expect(series.filter((s) => s.geoCode === "28")).toHaveLength(6);
  });
  it("skips the Ceuta y Melilla aggregate", () => {
    expect(resolveAppraisalLabel("Ceuta y Melilla")).toEqual([]);
    expect(resolveAppraisalLabel("Ceuta")).toEqual(["CA18", "51"]);
  });
  it("produces rows valid against the shared contract", () => {
    for (const s of series) expect(() => PriceObservation.parse(s)).not.toThrow();
  });
});

describe("MIVAU appraised value (municipalities)", () => {
  const index = buildMunicipalityIndex([
    { code: "04902", name: "Ejido, El" },
    { code: "04079", name: "Roquetas de Mar" },
    { code: "18017", name: "Almuñécar" },
    { code: "08101", name: "Hospitalet de Llobregat, L'" },
  ]);
  it("matches names within the province and falls back to a unique national match", () => {
    expect(matchMunicipality(index, "Ejido (El)", "04")).toBe("04902");
    expect(matchMunicipality(index, "Almuñecar", "14")).toBe("18017");
    expect(matchMunicipality(index, "Hospitalet de Llobregat (L')", "08")).toBe("08101");
    expect(matchMunicipality(index, "Vitoria", "01")).toBe("01059");
    expect(matchMunicipality(index, "Inexistente", "04")).toBeNull();
  });
  it("parses a quarterly sheet using the Total valuation column", () => {
    const rows = [
      [n, "Tabla 4."],
      [n, "Provincia", "Municipio", "Valor tasado de vivienda", n, n, n, "Número de tasaciones"],
      [
        n,
        n,
        n,
        "Hasta cinco años",
        "Con más de cinco años",
        "Total",
        n,
        "Hasta cinco años",
        "Con más",
        "Total",
      ],
      [n, n, n, "de antigüedad", "de antigüedad", n, n, "de antigüedad", "de antigüedad"],
      [n, "Almería", "Roquetas de Mar", 1717.2, 1706, 1706.1, n, 40, 512, 552],
      [n, n, "Ejido (El)", "n.r", 1360.8, 1371.6, n, 20, 352, 372],
      [n, n, "Desconocido", 1, 1, 1, n, 1, 1, 1],
    ];
    const { series, unmatched } = parseMunicipalAppraisalSheet("T2A2026", rows, index);
    expect(series.map((s) => [s.geoCode, s.value, s.year, s.period])).toEqual([
      ["04079", 1706.1, 2026, 2],
      ["04902", 1371.6, 2026, 2],
    ]);
    expect(unmatched).toEqual(["04 / Desconocido"]);
  });
});

describe("SERPAVI", () => {
  it("extracts median rent per m² and per month for vivienda colectiva", () => {
    const rows = [
      [
        "CPRO",
        "NPRO",
        "CUMUN",
        "NMUN",
        "BI_ALVHEPCO_TVC_23",
        "ALQM2_LV_M_VC_23",
        "ALQM2_LV_M_VU_23",
        "ALQTBID12_M_VC_23",
        "ALQM2_LV_M_VC_24",
      ],
      ["01", "Araba/Álava", "01002", "Amurrio", 330, 6.34, 3.75, 562.9, null],
    ];
    const out = parseSerpaviSheet(rows, "CUMUN", (c) => c.padStart(5, "0"));
    expect(out).toEqual([
      expect.objectContaining({
        geoCode: "01002",
        unit: "eur_m2",
        year: 2023,
        value: 6.34,
        periodicity: "A",
        period: 0,
      }),
      expect.objectContaining({ geoCode: "01002", unit: "eur_month", year: 2023, value: 562.9 }),
    ]);
  });
});

describe("INE", () => {
  const meta = (variable: string, nombre: string, codigo = "") => ({
    Id: 1,
    T3_Variable: variable,
    Nombre: nombre,
    Codigo: codigo,
  });
  it("keeps only the general IPV index", () => {
    const series: IneSeries[] = [
      {
        COD: "IPV1",
        Nombre: "",
        MetaData: [
          meta("Comunidades y Ciudades Autónomas", "Madrid", "13"),
          meta("General, vivienda nueva y de segunda mano", "General"),
          meta("Índices y Tasas", "Índice"),
        ],
        Data: [{ Anyo: 2025, T3_Periodo: "T4", Valor: 210.1234 }],
      },
      {
        COD: "IPV2",
        Nombre: "",
        MetaData: [
          meta("Total Nacional", "Nacional", "00"),
          meta("General, vivienda nueva y de segunda mano", "General"),
          meta("Índices y Tasas", "Variación anual"),
        ],
        Data: [{ Anyo: 2025, T3_Periodo: "T4", Valor: 12.9 }],
      },
    ];
    expect(transformHpi(series)).toEqual([
      {
        geoCode: "CA13",
        indicator: "hpi",
        unit: "index",
        periodicity: "Q",
        year: 2025,
        period: 4,
        value: 210.123,
        source: "INE",
        dataset: "ine-ipv-25171",
      },
    ]);
  });
  it("extracts net mean household income from ADRH", () => {
    const series: IneSeries[] = [
      {
        COD: "A",
        Nombre: "",
        MetaData: [
          meta("Provincias", "Almería", "04"),
          meta("Tipo de dato", "Dato base"),
          meta("SALDOS CONTABLES", "Renta neta media por hogar"),
        ],
        Data: [{ Anyo: 2023, T3_Periodo: "A", Valor: 30936 }],
      },
      {
        COD: "B",
        Nombre: "",
        MetaData: [
          meta("Provincias", "Almería", "04"),
          meta("Tipo de dato", "Dato base"),
          meta("SALDOS CONTABLES", "Renta neta media por persona"),
        ],
        Data: [{ Anyo: 2023, T3_Periodo: "A", Valor: 12000 }],
      },
    ];
    expect(transformHouseholdIncome(series)).toEqual([
      {
        geoCode: "04",
        indicator: "household_income",
        unit: "eur_year",
        periodicity: "A",
        year: 2023,
        period: 0,
        value: 30936,
        source: "INE",
        dataset: "ine-adrh",
      },
    ]);
  });
});

describe("INE CPI", () => {
  const months = (year: number, values: number[]) =>
    values.map((v, i) => ({
      Anyo: year,
      T3_Periodo: `M${String(i + 1).padStart(2, "0")}`,
      Valor: v,
    }));
  const cpiSeries = (variable: string, name: string, code: string, data: IneSeries["Data"]) => ({
    COD: code,
    Nombre: "",
    MetaData: [
      { Id: 1, T3_Variable: variable, Nombre: name, Codigo: code },
      { Id: 2, T3_Variable: "Grupos ECOICOP", Nombre: "Índice general", Codigo: "00" },
      { Id: 3, T3_Variable: "Índices y Tasas", Nombre: "Índice", Codigo: "0" },
    ],
    Data: data,
  });

  it("averages complete years of the monthly general index and skips incomplete ones", () => {
    const series: IneSeries[] = [
      cpiSeries("Totales Territoriales", "Nacional", "00", [
        ...months(2024, [100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111]),
        ...months(2025, [120, 121]),
      ]),
      cpiSeries(
        "Comunidades y Ciudades Autónomas",
        "Madrid",
        "13",
        months(2024, Array<number>(12).fill(99.5)),
      ),
    ];
    const out = transformCpi(series);
    expect(out).toEqual([
      {
        geoCode: "ES",
        indicator: "cpi",
        unit: "index",
        periodicity: "A",
        year: 2024,
        period: 0,
        value: 105.5,
        source: "INE",
        dataset: "ine-ipc-50913",
      },
      expect.objectContaining({ geoCode: "CA13", year: 2024, value: 99.5 }),
    ]);
    out.forEach((row) => expect(() => PriceObservation.parse(row)).not.toThrow());
  });

  it("ignores rate series", () => {
    const rate = cpiSeries(
      "Totales Territoriales",
      "Nacional",
      "00",
      months(2024, Array<number>(12).fill(3)),
    );
    rate.MetaData[2] = {
      Id: 3,
      T3_Variable: "Índices y Tasas",
      Nombre: "Variación anual",
      Codigo: "1",
    };
    expect(transformCpi([rate])).toEqual([]);
  });
});

describe("geometry helpers", () => {
  it("closes rings, removes duplicates and winds exteriors counter-clockwise", () => {
    const cw = [
      [0, 0],
      [0, 1],
      [0, 1],
      [1, 1],
      [1, 0],
    ];
    const g = cleanGeometry({ type: "Polygon", coordinates: [cw] });
    expect(g?.type).toBe("Polygon");
    const ring = (g as GeoJSON.Polygon).coordinates[0];
    expect(ring).toHaveLength(5);
    expect(ring[0]).toEqual(ring[4]);
    expect(ringArea(ring)).toBeGreaterThan(0);
  });
  it("drops degenerate rings", () => {
    expect(
      cleanGeometry({
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [1, 1],
            [0, 0],
          ],
        ],
      }),
    ).toBeNull();
  });
  it("repairs a self-crossing (bow-tie) ring", () => {
    const bowtie = {
      type: "Polygon" as const,
      coordinates: [
        [
          [0, 0],
          [1, 1],
          [1, 0],
          [0, 1],
          [0, 0],
        ],
      ],
    };
    const fixed = repairGeometry(bowtie);
    expect(fixed?.type).toBe("MultiPolygon");
    expect((fixed as GeoJSON.MultiPolygon).coordinates).toHaveLength(2);
  });
});

describe("finalizeTopology", () => {
  it("renames the object, filters unknown codes and keeps only {code, name}", () => {
    const topo = {
      type: "Topology",
      arcs: [],
      objects: {
        EGRN: {
          type: "GeometryCollection",
          geometries: [
            { type: "Polygon", arcs: [], properties: { code: "28079", province: "28" } },
            { type: "Polygon", arcs: [], properties: { code: "53001", province: "53" } },
          ],
        },
      },
    };
    const { topology, codes, dropped } = finalizeTopology(
      topo as never,
      "municipalities",
      new Map([["28079", "Madrid"]]),
      "code",
    );
    expect(Object.keys(topology.objects)).toEqual(["municipalities"]);
    expect(codes).toEqual(["28079"]);
    expect(dropped).toEqual(["53001"]);
    const collection = topology.objects.municipalities as unknown as {
      geometries: { id: string; properties: unknown }[];
    };
    expect(collection.geometries[0]).toMatchObject({
      id: "28079",
      properties: { code: "28079", name: "Madrid" },
    });
  });
});

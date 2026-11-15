import { describe, expect, it } from "vitest";
import type { Series } from "@viviendaencrisis/shared";
import { fixtureSeries } from "@/components/charts/__fixtures__";
import {
  commonYears,
  filterRange,
  latestPoint,
  rebase,
  sortBy,
  stats,
  toChartRows,
  trend,
  yearOverYear,
} from "./transforms";

const series = (
  geoCode: string,
  points: [number, number, number][],
  periodicity: "Q" | "A" = "Q",
): Series => ({
  geoCode,
  name: geoCode,
  indicator: "sale",
  unit: "eur_m2",
  periodicity,
  source: "MIVAU",
  dataset: "test",
  points: points.map(([year, period, value]) => ({
    year,
    period,
    value,
    label: period ? `${year}-Q${period}` : `${year}`,
  })),
});

describe("toChartRows", () => {
  it("merges series by period, chronologically, with nulls for gaps", () => {
    const rows = toChartRows([
      series("A", [
        [2024, 2, 20],
        [2024, 1, 10],
      ]),
      series("B", [[2024, 2, 5]]),
    ]);
    expect(rows.map((r) => r.label)).toEqual(["2024-Q1", "2024-Q2"]);
    expect(rows[0]).toMatchObject({ A: 10, B: null });
    expect(rows[1]).toMatchObject({ A: 20, B: 5 });
  });

  it("handles real quarterly data for several zones", () => {
    const rows = toChartRows(fixtureSeries(["ES", "CA13"], "sale", "eur_m2"));
    expect(rows.length).toBeGreaterThan(40);
    expect(rows.every((r) => typeof r.ES === "number")).toBe(true);
  });
});

describe("filterRange", () => {
  it("keeps points within the inclusive year range", () => {
    const [s] = filterRange(
      [
        series("A", [
          [2019, 4, 1],
          [2020, 1, 2],
          [2021, 1, 3],
          [2022, 1, 4],
        ]),
      ],
      2020,
      2021,
    );
    expect(s.points.map((p) => p.value)).toEqual([2, 3]);
  });
});

describe("rebase", () => {
  it("sets the mean of the base year to 100 and drops earlier points", () => {
    const s = rebase(
      series("A", [
        [2019, 1, 50],
        [2020, 1, 90],
        [2020, 2, 110],
        [2021, 1, 150],
      ]),
      2020,
    );
    expect(s.points.map((p) => p.value)).toEqual([90, 110, 150]);
  });

  it("returns no points when the base year has no data", () => {
    expect(rebase(series("A", [[2021, 1, 1]]), 2015).points).toEqual([]);
  });
});

describe("yearOverYear", () => {
  it("compares the latest quarter with the same quarter a year before", () => {
    const y = yearOverYear(
      series("A", [
        [2024, 1, 100],
        [2024, 2, 200],
        [2025, 1, 110],
        [2025, 2, 210],
      ]),
    );
    expect(y.latest?.label).toBe("2025-Q2");
    expect(y.previous?.label).toBe("2024-Q2");
    expect(y.pct).toBe(5);
  });

  it("returns null pct when the previous year is missing", () => {
    expect(yearOverYear(series("A", [[2025, 1, 1]])).pct).toBeNull();
  });

  it("works on annual series", () => {
    const y = yearOverYear(
      series(
        "A",
        [
          [2023, 0, 10],
          [2024, 0, 12],
        ],
        "A",
      ),
    );
    expect(y.pct).toBe(20);
  });
});

describe("trend, latestPoint, commonYears", () => {
  const a = series("A", [
    [2020, 1, 100],
    [2021, 1, 150],
  ]);
  const b = series("B", [
    [2021, 1, 1],
    [2022, 1, 2],
  ]);
  it("computes first→last change", () => {
    expect(trend(a)).toMatchObject({ changePct: 50 });
    expect(trend(series("C", []))).toBeNull();
  });
  it("finds the latest point regardless of order", () => {
    expect(
      latestPoint(
        series("D", [
          [2022, 3, 1],
          [2021, 4, 2],
        ]),
      )?.label,
    ).toBe("2022-Q3");
  });
  it("lists years shared by every series", () => {
    expect(commonYears([a, b])).toEqual([2021]);
  });
});

describe("sortBy", () => {
  const items = [
    { name: "Ávila", v: 2 as number | null },
    { name: "Zamora", v: null },
    { name: "Burgos", v: 5 },
  ];
  it("sorts numbers both ways with nulls last", () => {
    expect(sortBy(items, (i) => i.v, "desc").map((i) => i.name)).toEqual([
      "Burgos",
      "Ávila",
      "Zamora",
    ]);
    expect(sortBy(items, (i) => i.v, "asc").map((i) => i.name)).toEqual([
      "Ávila",
      "Burgos",
      "Zamora",
    ]);
  });
  it("sorts names with Spanish collation (accents ignored)", () => {
    expect(sortBy(items, (i) => i.name, "asc").map((i) => i.name)).toEqual([
      "Ávila",
      "Burgos",
      "Zamora",
    ]);
  });
  it("does not mutate the input", () => {
    sortBy(items, (i) => i.v, "desc");
    expect(items[0].name).toBe("Ávila");
  });
});

describe("stats", () => {
  it("returns min, max and median ignoring nulls", () => {
    expect(stats([3, null, 1, 2, 10])).toEqual({ min: 1, max: 10, median: 2.5, count: 4 });
    expect(stats([null])).toBeNull();
  });
});

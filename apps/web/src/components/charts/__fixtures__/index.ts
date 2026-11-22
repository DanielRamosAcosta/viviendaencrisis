import {
  periodLabel,
  type GeoZone,
  type Indicator,
  type Series,
  type Unit,
} from "@viviendaencrisis/shared";
import data from "./observations.json";

/**
 * Real slice of the open data (ETL output, English enums) for tests: Spain, all regions, five provinces
 * and five municipalities since 2015 (other provinces since 2022).
 * Rows: [geoCode, indicator, unit, year, period, value].
 */
type Row = [string, Indicator, Unit, number, number, number];

const rows = data.observations as Row[];
const fixtureZones = data.zones as GeoZone[];

const SOURCES: Record<Indicator, Pick<Series, "source" | "dataset" | "periodicity">> = {
  sale: { source: "MIVAU", dataset: "mivau-valor-tasado", periodicity: "Q" },
  rent: { source: "MIVAU", dataset: "serpavi", periodicity: "A" },
  hpi: { source: "INE", dataset: "ine-ipv-25171", periodicity: "Q" },
  household_income: { source: "INE", dataset: "ine-adrh", periodicity: "A" },
  cpi: { source: "INE", dataset: "ine-ipc", periodicity: "A" },
};

/** Same shape as GET /api/prices/series for the given zones. */
export function fixtureSeries(geo: string[], indicator: Indicator, unit: Unit): Series[] {
  return geo.flatMap((code) => {
    const points = rows
      .filter(([g, i, u]) => g === code && i === indicator && u === unit)
      .map(([, , , year, period, value]) => ({
        year,
        period,
        label: periodLabel(year, period),
        value,
      }));
    const zone = fixtureZones.find((z) => z.code === code);
    return points.length && zone
      ? [{ geoCode: code, name: zone.name, indicator, unit, ...SOURCES[indicator], points }]
      : [];
  });
}

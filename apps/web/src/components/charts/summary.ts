import type { Series, Unit } from "@viviendaencrisis/shared";
import { getTranslations } from "next-intl/server";
import { formatSignedPct, formatUnitValue } from "@/lib/charts/format";
import { trend, type ChartRow } from "@/lib/charts/transforms";

type ChartsT = Awaited<ReturnType<typeof getTranslations<"charts">>>;

/** "Madrid: de 2.100 €/m² (2015) a 3.400 €/m² (2025-Q2), +61,9 %; …" for chart aria-labels. */
export function trendSummary(t: ChartsT, series: Series[], unit: Unit): string {
  const suffix = t(`units.${unit}`);
  const parts = series.flatMap((s) => {
    const tr = trend(s);
    if (!tr) return [];
    return [
      t("summary.trend", {
        name: s.name,
        from: `${formatUnitValue(tr.first.value, unit)} ${suffix}`,
        fromLabel: tr.first.label,
        to: `${formatUnitValue(tr.last.value, unit)} ${suffix}`,
        toLabel: tr.last.label,
        change: formatSignedPct(tr.changePct),
      }),
    ];
  });
  return parts.length ? parts.join("; ") : t("states.empty");
}

/** Table for a multi-series chart: one row per period, one column per zone. */
export function seriesTable(
  t: ChartsT,
  series: Series[],
  rows: ChartRow[],
  unit: Unit,
  caption: string,
) {
  const suffix = t(`units.${unit}`);
  return {
    caption,
    columns: [t("table.period"), ...series.map((s) => `${s.name} (${suffix})`)],
    rows: [...rows].reverse().map((r) => [
      r.label,
      ...series.map((s) => {
        const v = r[s.geoCode];
        return typeof v === "number" ? formatUnitValue(v, unit) : "—";
      }),
    ]),
  };
}

/** "MIVAU · Valor tasado de la vivienda" from the series metadata (dataset names live in charts.datasets). */
export function sourceLine(
  t: ChartsT,
  series: Pick<Series, "source" | "dataset">[],
): string | undefined {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const s of series) {
    const key = `${s.source}:${s.dataset}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const datasetKey = `datasets.${s.dataset}`;
    const dataset = t.has(datasetKey) ? t(datasetKey) : s.dataset;
    labels.push(`${s.source} · ${dataset}`);
  }
  return labels.length ? labels.join("; ") : undefined;
}

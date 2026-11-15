import { getTranslations } from "next-intl/server";
import { ChartFigure } from "@/components/charts/ChartFigure";
import { ChartMessage } from "@/components/charts/ChartStates";
import { LineChart } from "@/components/charts/LineChart";
import { seriesTable, sourceLine, trendSummary } from "@/components/charts/summary";
import { SelectField, Segmented } from "@/components/filters/Fields";
import { FilterForm, FilterScope, PendingArea } from "@/components/filters/FilterForm";
import { ZoneField } from "@/components/filters/ZoneField";
import { getMeta, getPickerZones, getSeries, yearRange } from "@/lib/charts/data";
import {
  MEASURE_DEFS,
  parseEnum,
  parseYear,
  parseZones,
  type SearchParams,
} from "@/lib/charts/params";
import { filterRange, toChartRows } from "@/lib/charts/transforms";
import { resolveZones } from "@/lib/charts/zones";

const PATH = "/prices/evolution";
const MEASURES = ["sale_eur_m2", "rent_eur_m2", "rent_eur_month", "hpi_index"] as const;
const DEFAULT_ZONES = ["ES", "CA13", "CA09"];

export async function EvolutionView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const t = await getTranslations("priceEvolution");
  const tc = await getTranslations("charts");

  const measure = parseEnum(sp.measure, MEASURES, "sale_eur_m2");
  const { indicator, unit } = MEASURE_DEFS[measure];
  const codes = parseZones(sp.zone, DEFAULT_ZONES);

  let data;
  try {
    const [meta, known] = await Promise.all([getMeta(), getPickerZones()]);
    const [zones, series] = await Promise.all([
      resolveZones(codes, known),
      getSeries(codes, indicator, unit),
    ]);
    data = { meta, known, zones, series };
  } catch {
    return <ChartMessage kind="error" />;
  }

  const { meta, known, zones, series } = data;
  const range = yearRange(meta, indicator, unit) ?? { min: 2015, max: new Date().getFullYear() };
  const to = parseYear(sp.to, range.min, range.max, range.max);
  const from = Math.min(
    parseYear(sp.from, range.min, range.max, Math.max(range.min, range.max - 10)),
    to,
  );

  const order = new Map(zones.map((z, i) => [z.code, i]));
  const visible = filterRange(series, from, to)
    .filter((s) => s.points.length > 0)
    .sort((a, b) => (order.get(a.geoCode) ?? 0) - (order.get(b.geoCode) ?? 0));
  const withData = new Set(visible.map((s) => s.geoCode));
  const missing = zones.filter((z) => !withData.has(z.code));
  const rows = toChartRows(visible);
  const years = Array.from({ length: range.max - range.min + 1 }, (_, i) => String(range.max - i));
  const measureLabel = tc(`measures.${measure}`);

  return (
    <FilterScope action={PATH}>
      <FilterForm label={t("filtersLabel")} submitLabel={tc("apply")}>
        <ZoneField label={t("zones")} known={known} selected={zones} />
        <Segmented
          name="measure"
          legend={t("measure")}
          value={measure}
          options={MEASURES.map((m) => ({ value: m, label: tc(`measures.${m}`) }))}
        />
        <SelectField
          id="evolution-from"
          name="from"
          label={t("from")}
          value={String(from)}
          options={years.map((y) => ({ value: y, label: y }))}
        />
        <SelectField
          id="evolution-to"
          name="to"
          label={t("to")}
          value={String(to)}
          options={years.map((y) => ({ value: y, label: y }))}
        />
      </FilterForm>

      <PendingArea>
        {visible.length === 0 ? (
          <ChartMessage kind="empty" message={t("noData", { measure: measureLabel })} />
        ) : (
          <ChartFigure
            id="evolution-chart"
            title={t("chartTitle", { measure: measureLabel, from, to })}
            description={t(`descriptions.${measure}`)}
            source={sourceLine(tc, visible)}
            table={seriesTable(
              tc,
              visible,
              rows,
              unit,
              t("tableCaption", { measure: measureLabel }),
            )}
          >
            <LineChart
              rows={rows}
              series={visible.map((s) => ({ key: s.geoCode, name: s.name }))}
              unit={unit}
              ariaLabel={`${tc("summary.line", { measure: measureLabel })} ${trendSummary(tc, visible, unit)}`}
            />
          </ChartFigure>
        )}
        {missing.length > 0 && visible.length > 0 && (
          <ChartMessage
            kind="empty"
            title={t("missingTitle")}
            message={t("missing", {
              zones: missing.map((z) => z.name).join(", "),
              measure: measureLabel,
            })}
          />
        )}
      </PendingArea>
    </FilterScope>
  );
}

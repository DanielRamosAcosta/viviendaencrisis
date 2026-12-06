import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ChartFigure } from "@/components/charts/ChartFigure";
import { ChartMessage } from "@/components/charts/ChartStates";
import { LineChart } from "@/components/charts/LineChart";
import { RelatedLinks } from "@/components/charts/PricePage";
import { seriesTable, sourceLine, trendSummary } from "@/components/charts/summary";
import { SelectField, Segmented } from "@/components/filters/Fields";
import { FilterForm, FilterFormPlaceholder } from "@/components/filters/FilterForm";
import { ZoneField } from "@/components/filters/ZoneField";
import { ZonePickerPlaceholder } from "@/components/filters/ZonePicker";
import { getMeta, getPickerZones, getSeries, yearRange } from "@/lib/charts/data";
import { MEASURE_DEFS, type SearchParams } from "@/lib/charts/params";
import { filterRange, toChartRows } from "@/lib/charts/transforms";
import { resolveZones } from "@/lib/charts/zones";
import { compareHref, mapHref } from "@/lib/links";
import { clampYear, EVOLUTION_MEASURES, loadEvolutionParams, pickZones } from "@/lib/search-params";

export const PATH = "/prices/evolution";
const MEASURES = EVOLUTION_MEASURES;
const DEFAULT_ZONES = ["ES", "CA13", "CA09"];
const YEAR_PLACEHOLDER = [{ value: "", label: "—" }];

/** Selection, zones and year range: everything the filter form needs (cached reads, no series). */
async function loadSelection(sp: SearchParams) {
  const params = loadEvolutionParams(sp);
  const { measure } = params;
  const { indicator, unit } = MEASURE_DEFS[measure];
  const codes = pickZones(params.zone, DEFAULT_ZONES);
  const [meta, known] = await Promise.all([getMeta(), getPickerZones()]);
  const zones = await resolveZones(codes, known);
  const range = yearRange(meta, indicator, unit) ?? { min: 2015, max: new Date().getFullYear() };
  const to = clampYear(params.to, range.min, range.max, range.max);
  const from = Math.min(
    clampYear(params.from, range.min, range.max, Math.max(range.min, range.max - 10)),
    to,
  );
  return { measure, indicator, unit, codes, known, zones, range, from, to };
}

interface FieldsProps {
  measure: string;
  zonePicker: ReactNode;
  years: { value: string; label: string }[];
  from: string;
  to: string;
}

/** One layout for the real form and its placeholder, so both have the same footprint. */
async function EvolutionFields({ measure, zonePicker, years, from, to }: FieldsProps) {
  const t = await getTranslations("priceEvolution");
  const tc = await getTranslations("charts");
  return (
    <>
      {zonePicker}
      <Segmented
        name="measure"
        legend={t("measure")}
        value={measure}
        options={MEASURES.map((m) => ({ value: m, label: tc(`measures.${m}`) }))}
      />
      <SelectField id="evolution-from" name="from" label={t("from")} value={from} options={years} />
      <SelectField id="evolution-to" name="to" label={t("to")} value={to} options={years} />
    </>
  );
}

/** Static-shell placeholder of the filter form: same controls and size, inert until the URL is read. */
export async function EvolutionFiltersSkeleton() {
  const t = await getTranslations("priceEvolution");
  return (
    <FilterFormPlaceholder>
      <EvolutionFields
        measure="sale_eur_m2"
        zonePicker={<ZonePickerPlaceholder label={t("zones")} />}
        years={YEAR_PLACEHOLDER}
        from=""
        to=""
      />
    </FilterFormPlaceholder>
  );
}

export async function EvolutionFilters({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const t = await getTranslations("priceEvolution");
  const tc = await getTranslations("charts");
  let selection;
  try {
    selection = await loadSelection(sp);
  } catch {
    // the results area reports the error; the form keeps its footprint
    return <EvolutionFiltersSkeleton />;
  }
  const { measure, known, zones, range, from, to } = selection;
  const years = Array.from({ length: range.max - range.min + 1 }, (_, i) => {
    const y = String(range.max - i);
    return { value: y, label: y };
  });
  return (
    <FilterForm label={t("filtersLabel")} submitLabel={tc("apply")}>
      <EvolutionFields
        measure={measure}
        zonePicker={<ZoneField label={t("zones")} known={known} selected={zones} />}
        years={years}
        from={String(from)}
        to={String(to)}
      />
    </FilterForm>
  );
}

export async function EvolutionResults({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const t = await getTranslations("priceEvolution");
  const tc = await getTranslations("charts");

  let data;
  try {
    const selection = await loadSelection(sp);
    const series = await getSeries(selection.codes, selection.indicator, selection.unit);
    data = { ...selection, series };
  } catch {
    return <ChartMessage kind="error" />;
  }

  const { measure, unit, zones, series, from, to } = data;
  const order = new Map(zones.map((z, i) => [z.code, i]));
  const visible = filterRange(series, from, to)
    .filter((s) => s.points.length > 0)
    .sort((a, b) => (order.get(a.geoCode) ?? 0) - (order.get(b.geoCode) ?? 0));
  const withData = new Set(visible.map((s) => s.geoCode));
  const missing = zones.filter((z) => !withData.has(z.code));
  const rows = toChartRows(visible);
  const measureLabel = tc(`measures.${measure}`);

  return (
    <>
      {visible.length === 0 ? (
        <ChartMessage kind="empty" message={t("noData", { measure: measureLabel })} />
      ) : (
        <ChartFigure
          id="evolution-chart"
          title={t("chartTitle", { measure: measureLabel, from, to })}
          description={t(`descriptions.${measure}`)}
          source={sourceLine(tc, visible)}
          table={seriesTable(tc, visible, rows, unit, t("tableCaption", { measure: measureLabel }))}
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
      <RelatedLinks
        links={[
          {
            href: compareHref(
              zones.map((z) => z.code),
              measure,
            ),
            label: tc("related.compare"),
          },
          ...(zones.length === 1
            ? [{ href: mapHref(zones[0].code, measure), label: tc("related.map") }]
            : []),
        ]}
      />
    </>
  );
}

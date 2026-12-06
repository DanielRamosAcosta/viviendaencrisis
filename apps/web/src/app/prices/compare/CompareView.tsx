import { getTranslations } from "next-intl/server";
import type { Series } from "@viviendaencrisis/shared";
import { BarChart, type BarDatum } from "@/components/charts/BarChart";
import { ChartFigure, tableColumns } from "@/components/charts/ChartFigure";
import { ChartMessage } from "@/components/charts/ChartStates";
import { DataTable } from "@/components/ui/DataTable";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { LineChart } from "@/components/charts/LineChart";
import { seriesTable, sourceLine, trendSummary } from "@/components/charts/summary";
import { SelectField, Segmented } from "@/components/filters/Fields";
import {
  FilterForm,
  FilterFormPlaceholder,
  FilterScope,
  PendingArea,
} from "@/components/filters/FilterForm";
import { ZoneField } from "@/components/filters/ZoneField";
import { ZonePickerPlaceholder } from "@/components/filters/ZonePicker";
import { getPickerZones, getSeries } from "@/lib/charts/data";
import { formatSignedPct, formatUnitValue } from "@/lib/charts/format";
import { MEASURE_DEFS, type SearchParams } from "@/lib/charts/params";
import {
  commonYears,
  latestPoint,
  rebase,
  toChartRows,
  yearOverYear,
} from "@/lib/charts/transforms";
import { resolveZones } from "@/lib/charts/zones";
import { evolutionHref } from "@/lib/links";
import { COMPARE_MEASURES, loadCompareParams, pickZones } from "@/lib/search-params";
import { RelatedLinks } from "@/components/charts/PricePage";
import styles from "./compare.module.css";

const PATH = "/prices/compare";
const MEASURES = COMPARE_MEASURES;
const DEFAULT_ZONES = ["CA13", "CA09", "CA10", "CA01"];

const byZoneOrder = (codes: string[]) => (a: Series, b: Series) =>
  codes.indexOf(a.geoCode) - codes.indexOf(b.geoCode);

/** Latest value per zone as ranked bars; the highest is emphasized (and labelled in the table). */
function latestBars(series: Series[]): BarDatum[] {
  const items = series.flatMap((s) => {
    const p = latestPoint(s);
    return p ? [{ key: s.geoCode, name: s.name, value: p.value }] : [];
  });
  const max = Math.max(...items.map((i) => i.value));
  return items.map((i) => ({ ...i, highlight: i.value === max }));
}

/** Static-shell placeholder of the compare form (same controls and footprint, inert). */
export async function CompareFiltersSkeleton() {
  const t = await getTranslations("priceCompare");
  const tc = await getTranslations("charts");
  return (
    <FilterFormPlaceholder>
      <ZonePickerPlaceholder label={t("zones")} />
      <Segmented
        name="measure"
        legend={t("measure")}
        value="sale_eur_m2"
        options={MEASURES.map((m) => ({ value: m, label: tc(`measures.${m}`) }))}
      />
      <SelectField
        id="compare-base"
        name="base"
        label={t("baseYear")}
        value=""
        options={[{ value: "", label: "—" }]}
      />
    </FilterFormPlaceholder>
  );
}

export async function CompareView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const t = await getTranslations("priceCompare");
  const tc = await getTranslations("charts");

  const params = loadCompareParams(sp);
  const { measure } = params;
  const def = MEASURE_DEFS[measure];
  const codes = pickZones(params.zone, DEFAULT_ZONES);

  let data;
  try {
    const known = await getPickerZones();
    const [zones, sale, rent, relative] = await Promise.all([
      resolveZones(codes, known),
      getSeries(codes, "sale", "eur_m2"),
      getSeries(codes, "rent", "eur_m2"),
      measure === "hpi_index" ? getSeries(codes, def.indicator, def.unit) : Promise.resolve(null),
    ]);
    data = {
      known,
      zones,
      sale,
      rent,
      relative: relative ?? (measure === "sale_eur_m2" ? sale : rent),
    };
  } catch {
    return <ChartMessage kind="error" />;
  }

  const order = byZoneOrder(codes);
  const sale = data.sale.filter((s) => s.points.length > 0).sort(order);
  const rent = data.rent.filter((s) => s.points.length > 0).sort(order);
  const relativeSource = data.relative.filter((s) => s.points.length > 0).sort(order);

  const baseYears = commonYears(relativeSource);
  const defaultBase = baseYears.find((y) => y >= 2015) ?? baseYears.at(0);
  const baseYear =
    params.base != null && baseYears.includes(params.base) ? params.base : defaultBase;
  const rebased =
    baseYear != null
      ? relativeSource.map((s) => rebase(s, baseYear)).filter((s) => s.points.length > 0)
      : [];
  const rebasedRows = toChartRows(rebased);
  const measureLabel = tc(`measures.${measure}`);

  const saleBars = latestBars(sale);
  const rentBars = latestBars(rent);
  const zoneNames = data.zones.map((z) => z.name);

  const perM2Rows = data.zones.map((z) => {
    const s = sale.find((x) => x.geoCode === z.code);
    const r = rent.find((x) => x.geoCode === z.code);
    const sp2 = s ? latestPoint(s) : null;
    const rp = r ? latestPoint(r) : null;
    const grossYield = sp2 && rp ? ((rp.value * 12) / sp2.value) * 100 : null;
    return [
      z.name,
      sp2 ? `${formatUnitValue(sp2.value, "eur_m2")} (${sp2.label})` : "—",
      rp ? `${formatUnitValue(rp.value, "eur_m2")} (${rp.label})` : "—",
      grossYield != null ? `${formatUnitValue(grossYield, "pct")} %` : "—",
    ];
  });

  const yoyRows = data.zones.map((z) => {
    const s = sale.find((x) => x.geoCode === z.code);
    const r = rent.find((x) => x.geoCode === z.code);
    const ys = s ? yearOverYear(s) : null;
    const yr = r ? yearOverYear(r) : null;
    return [
      z.name,
      ys?.latest ? `${formatSignedPct(ys.pct)} (${ys.latest.label})` : "—",
      yr?.latest ? `${formatSignedPct(yr.pct)} (${yr.latest.label})` : "—",
    ];
  });

  const suffixM2 = tc("units.eur_m2");
  const barSummary = (bars: BarDatum[], unit: "eur_m2") =>
    bars.map((b) => `${b.name}: ${formatUnitValue(b.value, unit)} ${suffixM2}`).join("; ");

  return (
    <FilterScope action={PATH}>
      <FilterForm label={t("filtersLabel")} submitLabel={tc("apply")}>
        <ZoneField label={t("zones")} known={data.known} selected={data.zones} />
        <Segmented
          name="measure"
          legend={t("measure")}
          value={measure}
          options={MEASURES.map((m) => ({ value: m, label: tc(`measures.${m}`) }))}
        />
        {baseYear != null && (
          <SelectField
            id="compare-base"
            name="base"
            label={t("baseYear")}
            value={String(baseYear)}
            options={baseYears.map((y) => ({ value: String(y), label: String(y) }))}
          />
        )}
      </FilterForm>

      <PendingArea>
        {sale.length === 0 && rent.length === 0 ? (
          <ChartMessage kind="empty" />
        ) : (
          <ChartFigure
            id="compare-m2"
            title={t("perM2Title")}
            description={t("perM2Description")}
            source={sourceLine(tc, [...sale, ...rent])}
            table={{
              caption: t("perM2Title"),
              columns: [
                t("zone"),
                tc("measures.sale_eur_m2"),
                tc("measures.rent_eur_m2"),
                t("grossYield"),
              ],
              rows: perM2Rows,
            }}
          >
            <div className={styles.pair}>
              {saleBars.length > 0 && (
                <div>
                  <h3 className={styles.subTitle}>{tc("measures.sale_eur_m2")}</h3>
                  <BarChart
                    data={saleBars}
                    unit="eur_m2"
                    ariaLabel={`${t("latestSummary", { measure: tc("measures.sale_eur_m2") })} ${barSummary(saleBars, "eur_m2")}`}
                  />
                </div>
              )}
              {rentBars.length > 0 && (
                <div>
                  <h3 className={styles.subTitle}>{tc("measures.rent_eur_m2")}</h3>
                  <BarChart
                    data={rentBars}
                    unit="eur_m2"
                    ariaLabel={`${t("latestSummary", { measure: tc("measures.rent_eur_m2") })} ${barSummary(rentBars, "eur_m2")}`}
                  />
                </div>
              )}
            </div>
            <p className={styles.footnote}>{t("highlightNote")}</p>
          </ChartFigure>
        )}

        {rebased.length > 0 && baseYear != null ? (
          <ChartFigure
            id="compare-relative"
            title={t("relativeTitle", { measure: measureLabel, year: baseYear })}
            description={t("relativeDescription", { year: baseYear })}
            source={sourceLine(tc, rebased)}
            table={seriesTable(
              tc,
              rebased,
              rebasedRows,
              "index",
              t("relativeTitle", { measure: measureLabel, year: baseYear }),
            )}
          >
            <LineChart
              rows={rebasedRows}
              series={rebased.map((s) => ({ key: s.geoCode, name: s.name }))}
              unit="index"
              reference={{ value: 100, label: t("baseLabel", { year: baseYear }) }}
              ariaLabel={`${tc("summary.line", { measure: t("relativeTitle", { measure: measureLabel, year: baseYear }) })} ${trendSummary(tc, rebased, "index")}`}
            />
          </ChartFigure>
        ) : (
          <ChartMessage kind="empty" message={t("noCommonYears")} />
        )}

        <section className={styles.yoy}>
          <SectionHeader
            id="compare-yoy-title"
            title={t("yoyTitle")}
            description={t("yoyDescription")}
          />
          <DataTable
            caption={t("yoyTitle")}
            captionHidden
            columns={tableColumns([
              t("zone"),
              tc("measures.sale_eur_m2"),
              tc("measures.rent_eur_m2"),
            ])}
            rows={yoyRows}
            rowKey={(row) => row[0]}
          />
        </section>
        {zoneNames.length < 2 && (
          <ChartMessage kind="empty" title={t("fewZonesTitle")} message={t("fewZones")} />
        )}
        <RelatedLinks
          links={[
            {
              href: evolutionHref(
                data.zones.map((z) => z.code),
                measure,
              ),
              label: tc("related.evolution"),
            },
          ]}
        />
      </PendingArea>
    </FilterScope>
  );
}

import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { AffordabilitySeries } from "@viviendaencrisis/shared";
import { ChartFigure } from "@/components/charts/ChartFigure";
import { ChartMessage } from "@/components/charts/ChartStates";
import { LineChart } from "@/components/charts/LineChart";
import { Segmented } from "@/components/filters/Fields";
import {
  FilterForm,
  FilterFormPlaceholder,
  FilterScope,
  HiddenParams,
  PendingArea,
} from "@/components/filters/FilterForm";
import { ZonePicker, ZonePickerPlaceholder } from "@/components/filters/ZonePicker";
import { Notice } from "@/components/ui/Notice";
import {
  effortRows,
  hasRentIndex,
  indexGap,
  indexRows,
  pointsFromBase,
  type IndexKey,
} from "@/lib/charts/affordability";
import { getAffordabilitySeries, getPickerZones } from "@/lib/charts/data";
import { formatSignedPct, formatUnitValue } from "@/lib/charts/format";
import type { SearchParams } from "@/lib/charts/params";
import {
  AFFORDABILITY_INDICES as INDICES,
  loadAffordabilityParams,
  pickZones,
} from "@/lib/search-params";
import { INDEX_STYLES } from "@/lib/charts/styles";
import { pickerOptions, resolveZones } from "@/lib/charts/zones";
import styles from "./trend.module.css";

const PATH = "/prices/affordability";
/** SERPAVI has no national rent, so the default compares three contrasting regions. */
const DEFAULT_ZONES = ["CA10", "CA13", "CA09"];
/** Small multiples stay readable up to three zones. */
const MAX_TREND_ZONES = 3;
const RENT_BURDEN_THRESHOLD = 30;

type TrendT = Awaited<ReturnType<typeof getTranslations<"priceAffordability.trend">>>;

/** Plain-language gap sentence for one zone, e.g. "Desde 2015, el alquiler ha subido 24 puntos más…". */
function gapSentence(t: TrendT, s: AffordabilitySeries): string {
  const gap = indexGap(s);
  if (!gap) return t("gap.none", { zone: s.name });
  return t(`gap.${gap.leader}`, {
    baseYear: gap.baseYear,
    year: gap.year,
    zone: s.name,
    gap: formatUnitValue(Math.abs(gap.gapPts), "index"),
    rentChange: formatSignedPct(gap.rentIndex - 100),
    incomeChange: formatSignedPct(gap.incomeIndex - 100),
  });
}

/** Static-shell placeholder of the trend form (same controls and footprint, inert). */
export async function AffordabilityTrendFiltersSkeleton() {
  const t = await getTranslations("priceAffordability.trend");
  return (
    <FilterFormPlaceholder>
      <ZonePickerPlaceholder label={t("zones")} max={MAX_TREND_ZONES} local />
      <Segmented
        name="indices"
        legend={t("indices")}
        value="rent_income"
        options={INDICES.map((v) => ({ value: v, label: t(`indicesOptions.${v}`) }))}
      />
    </FilterFormPlaceholder>
  );
}

export async function AffordabilityTrend({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const t = await getTranslations("priceAffordability.trend");
  const tc = await getTranslations("charts");
  const params = loadAffordabilityParams(sp);
  const { indices } = params;
  const keys: IndexKey[] = indices === "all" ? ["rent", "income", "sale"] : ["rent", "income"];

  let data;
  try {
    const known = await getPickerZones();
    const selectable = new Set(known.map((z) => z.code));
    // municipalities have no household income: only country, regions and provinces are accepted
    const requested = pickZones(params.zone, [], MAX_TREND_ZONES).filter((c) => selectable.has(c));
    const codes = requested.length > 0 ? requested : DEFAULT_ZONES;
    const [zones, series] = await Promise.all([
      resolveZones(codes, known),
      getAffordabilitySeries(codes),
    ]);
    data = { known, zones, series, isDefault: requested.length === 0 };
  } catch {
    return <ChartMessage kind="error" />;
  }

  const { known, zones, series, isDefault } = data;
  const order = new Map(zones.map((z, i) => [z.code, i]));
  const sorted = [...series].sort(
    (a, b) => (order.get(a.geoCode) ?? 0) - (order.get(b.geoCode) ?? 0),
  );
  const comparable = sorted.filter(hasRentIndex);
  const withRent = new Set(comparable.map((s) => s.geoCode));
  const missing = zones.filter((z) => !withRent.has(z.code));
  const baseYears = [...new Set(comparable.map((s) => s.baseYear))];
  const title =
    baseYears.length === 1 ? t("title", { baseYear: baseYears[0] ?? "" }) : t("titleMixed");
  const effortSeries = comparable.filter((s) => s.points.some((p) => p.rentEffortPct != null));
  const effort = effortRows(effortSeries);
  const lines = keys.map((k) => ({ key: k, name: t(`lines.${k}`), style: INDEX_STYLES[k] }));

  return (
    <FilterScope action={PATH}>
      <FilterForm label={t("filtersLabel")} submitLabel={tc("apply")}>
        <ZonePicker
          name="zone"
          label={t("zones")}
          options={pickerOptions(known)}
          selected={zones}
          max={MAX_TREND_ZONES}
        />
        <Segmented
          name="indices"
          legend={t("indices")}
          value={indices}
          options={INDICES.map((v) => ({ value: v, label: t(`indicesOptions.${v}`) }))}
        />
        <HiddenParams params={{ metric: sp.metric, level: sp.level }} />
      </FilterForm>

      <PendingArea>
        <div className={styles.stack}>
          {isDefault && (
            <Notice title={t("defaultTitle")} className={styles.notice}>
              <p>{t("defaultNote")}</p>
            </Notice>
          )}
          {missing.length > 0 && (
            <Notice title={t("missingTitle")} className={styles.notice}>
              <p>
                {comparable.length > 0
                  ? t("missing", { zones: missing.map((z) => z.name).join(", ") })
                  : t("allMissing")}
              </p>
            </Notice>
          )}

          {comparable.length > 0 && (
            <Notice title={t("caveatTitle")} className={styles.notice}>
              <p>{t("caveat")}</p>
            </Notice>
          )}

          {comparable.length > 0 && (
            <ChartFigure
              id="affordability-trend"
              title={title}
              description={t("description")}
              source={t("source")}
              table={{
                caption: t("table.caption"),
                columns: [
                  t("table.zoneYear"),
                  t("table.rentIndex"),
                  t("table.incomeIndex"),
                  ...(indices === "all" ? [t("table.saleIndex")] : []),
                  t("table.rent"),
                  t("table.income"),
                ],
                rows: comparable.flatMap((s) =>
                  pointsFromBase(s)
                    .reverse()
                    .map((p) => [
                      `${s.name} · ${p.year}`,
                      formatUnitValue(p.rentIndex, "index"),
                      formatUnitValue(p.incomeIndex, "index"),
                      ...(indices === "all" ? [formatUnitValue(p.saleIndex, "index")] : []),
                      formatUnitValue(p.rentEurMonth, "eur_month"),
                      formatUnitValue(p.householdIncomeEurYear, "eur_year"),
                    ]),
                ),
              }}
            >
              <div className={styles.panels} data-count={comparable.length}>
                {comparable.map((s) => {
                  const sentence = gapSentence(t, s);
                  return (
                    <article key={s.geoCode} className={styles.panel}>
                      <h3 className={styles.panelTitle}>{s.name}</h3>
                      <p className={styles.gap}>{sentence}</p>
                      <LineChart
                        rows={indexRows(s, keys)}
                        series={lines}
                        unit="index"
                        reference={{ value: 100, label: t("baseLabel") }}
                        ariaLabel={t("summary", {
                          baseYear: s.baseYear ?? "",
                          zone: s.name,
                          gap: sentence,
                        })}
                      />
                    </article>
                  );
                })}
              </div>
            </ChartFigure>
          )}

          {effort.length > 0 && (
            <ChartFigure
              id="affordability-effort"
              title={t("effortTitle")}
              description={t("effortDescription", { threshold: RENT_BURDEN_THRESHOLD })}
              source={t("source")}
              table={{
                caption: t("effortCaption"),
                columns: [t("year"), ...effortSeries.map((s) => `${s.name} (%)`)],
                rows: [...effort].reverse().map((r) => [
                  r.label,
                  ...effortSeries.map((s) => {
                    const v = r[s.geoCode];
                    return formatUnitValue(typeof v === "number" ? v : null, "pct");
                  }),
                ]),
              }}
            >
              <LineChart
                rows={effort}
                series={effortSeries.map((s) => ({ key: s.geoCode, name: s.name }))}
                unit="pct"
                reference={{ value: RENT_BURDEN_THRESHOLD, label: `${RENT_BURDEN_THRESHOLD} %` }}
                ariaLabel={t("effortSummary", {
                  details: effortSeries
                    .map((s) => {
                      const pts = s.points
                        .filter((p) => p.rentEffortPct != null)
                        .sort((a, b) => a.year - b.year);
                      const first = pts.at(0);
                      const last = pts.at(-1);
                      return t("effortZone", {
                        zone: s.name,
                        from: formatUnitValue(first?.rentEffortPct, "pct"),
                        fromYear: first?.year ?? "",
                        to: formatUnitValue(last?.rentEffortPct, "pct"),
                        toYear: last?.year ?? "",
                      });
                    })
                    .join("; "),
                })}
              />
            </ChartFigure>
          )}

          <details className={styles.method}>
            <summary className={styles.methodSummary}>{t("methodology.summary")}</summary>
            <div className={`prose ${styles.methodBody}`}>
              <p>{t("methodology.base")}</p>
              <p>{t("methodology.serpavi")}</p>
              <p>{t("methodology.income")}</p>
              <p>{t("methodology.utilities")}</p>
              <p>
                <Link href="/data/methodology">{t("methodology.link")}</Link>
              </p>
            </div>
          </details>
        </div>
      </PendingArea>
    </FilterScope>
  );
}

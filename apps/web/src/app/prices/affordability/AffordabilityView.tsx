import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { AffordabilityItem } from "@viviendaencrisis/shared";
import { BarChart } from "@/components/charts/BarChart";
import { ChartFigure } from "@/components/charts/ChartFigure";
import { ChartMessage } from "@/components/charts/ChartStates";
import { Note, StatGrid } from "@/components/charts/PricePage";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Segmented } from "@/components/filters/Fields";
import {
  FilterForm,
  FilterFormPlaceholder,
  FilterScope,
  HiddenParams,
  PendingArea,
} from "@/components/filters/FilterForm";
import { getAffordability } from "@/lib/charts/data";
import { formatUnitValue } from "@/lib/charts/format";
import { AFFORDABILITY_LEVELS, parseEnum, type SearchParams } from "@/lib/charts/params";
import { sortBy, stats } from "@/lib/charts/transforms";

const PATH = "/prices/affordability";
const METRICS = ["rent", "sale"] as const;
/** Usual rent-burden threshold: households spending more than 30 % of income on rent are overburdened. */
const RENT_BURDEN_THRESHOLD = 30;

/** Static-shell placeholder of the effort form (same controls and footprint, inert). */
export async function AffordabilityFiltersSkeleton() {
  const t = await getTranslations("priceAffordability");
  const tf = await getTranslations("filters");
  return (
    <FilterFormPlaceholder>
      <Segmented
        name="metric"
        legend={t("metric")}
        value="rent"
        options={METRICS.map((m) => ({ value: m, label: t(`metrics.${m}`) }))}
      />
      <Segmented
        name="level"
        legend={tf("level")}
        value="region"
        options={AFFORDABILITY_LEVELS.map((l) => ({ value: l, label: tf(`levelsPlural.${l}`) }))}
      />
    </FilterFormPlaceholder>
  );
}

export async function AffordabilityView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const t = await getTranslations("priceAffordability");
  const tc = await getTranslations("charts");
  const tf = await getTranslations("filters");

  const level = parseEnum(sp.level, AFFORDABILITY_LEVELS, "region");
  const metric = parseEnum(sp.metric, METRICS, "rent");

  let items: AffordabilityItem[];
  try {
    items = await getAffordability(level);
  } catch {
    return <ChartMessage kind="error" />;
  }

  const value = (i: AffordabilityItem) => (metric === "rent" ? i.rentEffortPct : i.saleEffortYears);
  const unit = metric === "rent" ? "pct" : "years";
  const ranked = sortBy(
    items.flatMap((item) => {
      const v = value(item);
      return v == null ? [] : [{ ...item, value: v }];
    }),
    (i) => i.value,
    "desc",
  );
  const st = stats(ranked.map((i) => i.value));
  const year = ranked.at(0)?.year ?? "";
  const unitSuffix = tc(`units.${unit}`);
  const fmt = (v: number | null) => `${formatUnitValue(v, unit)} ${unitSuffix}`;
  const isHigh = (v: number) =>
    metric === "rent" ? v > RENT_BURDEN_THRESHOLD : st != null && v > st.median;
  const bars = ranked.map((i) => ({
    key: i.geoCode,
    name: i.name,
    value: i.value,
    highlight: isHigh(i.value),
  }));
  const above = ranked.filter((i) => (i.rentEffortPct ?? 0) > RENT_BURDEN_THRESHOLD).length;
  const levelLabel = tf(`levelsPlural.${level}`);

  const controls = (
    <FilterForm label={t("filtersLabel")} submitLabel={tc("apply")}>
      <Segmented
        name="metric"
        legend={t("metric")}
        value={metric}
        options={METRICS.map((m) => ({ value: m, label: t(`metrics.${m}`) }))}
      />
      <Segmented
        name="level"
        legend={tf("level")}
        value={level}
        options={AFFORDABILITY_LEVELS.map((l) => ({ value: l, label: tf(`levelsPlural.${l}`) }))}
      />
      <HiddenParams params={{ zone: sp.zone, indices: sp.indices }} />
    </FilterForm>
  );

  return (
    <FilterScope action={PATH}>
      {controls}
      <PendingArea>
        {ranked.length === 0 || !st ? (
          <ChartMessage kind="empty" />
        ) : (
          <>
            <StatGrid label={t("statsLabel")}>
              <StatCard
                label={t("stats.median")}
                value={fmt(st.median)}
                footnote={t("stats.medianNote", { level: levelLabel, year })}
              />
              <StatCard label={t("stats.max")} value={fmt(st.max)} footnote={ranked[0].name} />
              <StatCard
                label={t("stats.min")}
                value={fmt(st.min)}
                footnote={ranked[ranked.length - 1].name}
              />
              {metric === "rent" ? (
                <StatCard
                  label={t("stats.above")}
                  value={`${above}/${ranked.length}`}
                  footnote={t("stats.aboveNote", { threshold: RENT_BURDEN_THRESHOLD })}
                />
              ) : (
                <StatCard
                  label={t("stats.reference")}
                  value={t("stats.referenceValue")}
                  footnote={t("stats.referenceNote")}
                />
              )}
            </StatGrid>

            <ChartFigure
              id="affordability-chart"
              title={t(`chartTitle.${metric}`, { level: levelLabel, year })}
              description={
                metric === "rent"
                  ? t("rentHighlight", { threshold: RENT_BURDEN_THRESHOLD })
                  : t("saleHighlight")
              }
              source={t("source")}
              table={{
                caption: t(`chartTitle.${metric}`, { level: levelLabel, year }),
                columns: [
                  t("table.zone"),
                  t("table.rent"),
                  t("table.income"),
                  t("table.rentEffort"),
                  t("table.salePrice"),
                  t("table.saleEffort"),
                ],
                rows: ranked.map((i) => [
                  i.name,
                  formatUnitValue(i.rentEurMonth, "eur_month"),
                  formatUnitValue(i.householdIncomeEurYear, "eur_year"),
                  formatUnitValue(i.rentEffortPct, "pct"),
                  formatUnitValue(i.salePriceEurM2, "eur_m2"),
                  formatUnitValue(i.saleEffortYears, "years"),
                ]),
              }}
            >
              <BarChart
                data={bars}
                unit={unit}
                threshold={
                  metric === "rent"
                    ? {
                        value: RENT_BURDEN_THRESHOLD,
                        label: t("thresholdLabel", { threshold: RENT_BURDEN_THRESHOLD }),
                      }
                    : undefined
                }
                ariaLabel={t(`summary.${metric}`, {
                  level: levelLabel,
                  max: ranked[0].name,
                  maxValue: fmt(st.max),
                  min: ranked[ranked.length - 1].name,
                  minValue: fmt(st.min),
                  above,
                  total: ranked.length,
                  threshold: RENT_BURDEN_THRESHOLD,
                })}
              />
            </ChartFigure>
          </>
        )}
      </PendingArea>

      <section aria-labelledby="affordability-how">
        <SectionHeader id="affordability-how" title={t("howTitle")} />
        <Note>
          <p>{t("howRent")}</p>
          <p>
            <code>{t("formulaRent")}</code>
          </p>
          <p>{t("howSale")}</p>
          <p>
            <code>{t("formulaSale")}</code>
          </p>
          <p>{t("noMunicipality")}</p>
          <p>
            <Link href="/data/methodology">{t("methodologyLink")}</Link>
          </p>
        </Note>
      </section>
    </FilterScope>
  );
}

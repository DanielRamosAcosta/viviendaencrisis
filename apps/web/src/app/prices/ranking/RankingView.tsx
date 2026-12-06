import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { periodLabel, type Snapshot, type SnapshotItem } from "@viviendaencrisis/shared";
import { ChartMessage } from "@/components/charts/ChartStates";
import { StatGrid } from "@/components/charts/PricePage";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatCard } from "@/components/ui/StatCard";
import tableStyles from "@/components/ui/DataTable.module.css";
import { SelectField, Segmented } from "@/components/filters/Fields";
import {
  FilterForm,
  FilterFormPlaceholder,
  FilterScope,
  PendingArea,
} from "@/components/filters/FilterForm";
import { ApiRequestError } from "@/lib/api";
import { getMeta, getPickerZones, getSnapshot, levelsFor } from "@/lib/charts/data";
import { formatSignedPct, formatUnitValue } from "@/lib/charts/format";
import {
  buildHref,
  MEASURE_DEFS,
  MEASURES,
  parseEnum,
  RANKING_LEVELS,
  type SearchParams,
} from "@/lib/charts/params";
import { sortBy, type SortDir } from "@/lib/charts/transforms";
import { evolutionHref } from "@/lib/links";
import chartStyles from "@/components/charts/Chart.module.css";
import { SortGlyph, TrendGlyph } from "@/components/charts/Glyphs";
import styles from "./ranking.module.css";

const PATH = "/prices/ranking";
const SORTS = ["value", "name", "yoy"] as const;
type Sort = (typeof SORTS)[number];
const DIRS = ["desc", "asc"] as const;
const DEFAULT_PARENT = "28";
const OPPOSITE: Record<SortDir, SortDir> = { asc: "desc", desc: "asc" };
const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;
/** Names read best A→Z; numbers highest first. */
const defaultDir = (key: Sort): SortDir => (key === "name" ? "asc" : "desc");

/** Static-shell placeholder of the ranking form (default level, same footprint, inert). */
export async function RankingFiltersSkeleton() {
  const t = await getTranslations("priceRanking");
  const tc = await getTranslations("charts");
  const tf = await getTranslations("filters");
  return (
    <FilterFormPlaceholder>
      <Segmented
        name="level"
        legend={tf("level")}
        value="province"
        options={RANKING_LEVELS.map((l) => ({ value: l, label: tf(`levelsPlural.${l}`) }))}
      />
      <SelectField
        id="ranking-measure"
        name="measure"
        label={t("measure")}
        value="sale_eur_m2"
        options={MEASURES.map((m) => ({ value: m, label: tc(`measures.${m}`) }))}
      />
    </FilterFormPlaceholder>
  );
}

export async function RankingView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const t = await getTranslations("priceRanking");
  const tc = await getTranslations("charts");
  const tf = await getTranslations("filters");

  const level = parseEnum(sp.level, RANKING_LEVELS, "province");
  const sort = parseEnum<Sort>(sp.sort, SORTS, "value");
  const dir = parseEnum<SortDir>(sp.dir, DIRS, defaultDir(sort));

  let meta, known;
  try {
    [meta, known] = await Promise.all([getMeta(), getPickerZones()]);
  } catch {
    return <ChartMessage kind="error" />;
  }

  const available = MEASURES.filter((m) => {
    const d = MEASURE_DEFS[m];
    return levelsFor(meta, d.indicator, d.unit).includes(level);
  });
  const measure = parseEnum(sp.measure, available, available[0] ?? "sale_eur_m2");
  const { indicator, unit } = MEASURE_DEFS[measure];
  const provinces = sortBy(
    known.filter((z) => z.level === "province"),
    (z) => z.name,
    "asc",
  );
  const parent =
    level === "municipality"
      ? parseEnum(
          sp.parent,
          provinces.map((p) => p.code),
          DEFAULT_PARENT,
        )
      : undefined;

  let snapshot: Snapshot | null = null;
  let failed = false;
  if (available.length > 0) {
    try {
      snapshot = await getSnapshot(level, indicator, unit, parent);
    } catch (e) {
      // 404: no data published for this level/indicator → empty state, not an error
      failed = !(e instanceof ApiRequestError && e.status === 404);
    }
  }

  const items = snapshot?.items ?? [];
  const byValue = sortBy(items, (i) => i.value, "desc");
  const rank = new Map(byValue.map((i, idx) => [i.geoCode, idx + 1]));
  const getters: Record<Sort, (i: SnapshotItem) => number | string | null> = {
    value: (i) => i.value,
    name: (i) => i.name,
    yoy: (i) => i.yoyPct,
  };
  const sorted = sortBy(items, getters[sort], dir);
  const suffix = tc(`units.${unit}`);
  const fmt = (v: number) => `${formatUnitValue(v, unit)} ${suffix}`;
  const top = byValue.slice(0, 3);
  const bottom = byValue.slice(-3).reverse();
  const period = snapshot ? periodLabel(snapshot.year, snapshot.period) : "";
  const measureLabel = tc(`measures.${measure}`);
  // higher prices are bad news, higher incomes good news (drives the StatCard trend colour only)
  const upIsBad = indicator !== "household_income";

  const baseQuery = { level, measure, parent };
  const header = (key: Sort, label: string, numeric = false) => {
    const activeSort = sort === key;
    const nextDir = activeSort ? OPPOSITE[dir] : defaultDir(key);
    return (
      <th
        scope="col"
        className={numeric ? tableStyles.num : undefined}
        aria-sort={activeSort ? ARIA_SORT[dir] : "none"}
      >
        <Link
          href={buildHref(PATH, { ...baseQuery, sort: key, dir: nextDir })}
          scroll={false}
          className={styles.sortLink}
        >
          {label}
          <SortGlyph state={activeSort ? dir : "none"} />
          <span className="visually-hidden">{t("sortBy", { column: label })}</span>
        </Link>
      </th>
    );
  };

  return (
    <FilterScope action={PATH}>
      <FilterForm label={t("filtersLabel")} submitLabel={tc("apply")}>
        <Segmented
          name="level"
          legend={tf("level")}
          value={level}
          options={RANKING_LEVELS.map((l) => ({ value: l, label: tf(`levelsPlural.${l}`) }))}
        />
        <SelectField
          id="ranking-measure"
          name="measure"
          label={t("measure")}
          value={measure}
          options={MEASURES.map((m) => ({
            value: m,
            label: tc(`measures.${m}`),
            disabled: !available.includes(m),
          }))}
        />
        {level === "municipality" && parent && (
          <SelectField
            id="ranking-parent"
            name="parent"
            label={t("province")}
            value={parent}
            options={provinces.map((p) => ({ value: p.code, label: p.name }))}
          />
        )}
      </FilterForm>

      <PendingArea>
        {failed && <ChartMessage kind="error" />}
        {!failed && items.length === 0 && <ChartMessage kind="empty" />}
        {!failed && items.length > 0 && (
          <>
            <div className={styles.highlights}>
              <StatGrid label={t("topLabel")}>
                {top.map((i, idx) => (
                  <StatCard
                    key={i.geoCode}
                    label={`${t("topItem", { rank: idx + 1 })}: ${i.name}`}
                    value={fmt(i.value)}
                    trendPct={i.yoyPct}
                    trendContext={t("yoyContext")}
                    upIsBad={upIsBad}
                    footnote={period}
                  />
                ))}
              </StatGrid>
              <StatGrid label={t("bottomLabel")}>
                {bottom.map((i) => (
                  <StatCard
                    key={i.geoCode}
                    label={`${t("bottomItem", { rank: rank.get(i.geoCode) ?? 0, total: items.length })}: ${i.name}`}
                    value={fmt(i.value)}
                    trendPct={i.yoyPct}
                    trendContext={t("yoyContext")}
                    upIsBad={upIsBad}
                    footnote={period}
                  />
                ))}
              </StatGrid>
            </div>

            <section className={styles.tableSection}>
              <SectionHeader
                id="ranking-title"
                title={t("tableTitle", {
                  measure: measureLabel,
                  level: tf(`levelsPlural.${level}`),
                  period,
                })}
                description={t("tableDescription")}
              />
              <div
                className={tableStyles.scroll}
                tabIndex={0}
                role="region"
                aria-labelledby="ranking-title"
              >
                <table className={tableStyles.table}>
                  <caption className="visually-hidden">
                    {t("caption", {
                      measure: measureLabel,
                      sort: t(`sorts.${sort}`),
                      dir: t(`dirs.${dir}`),
                    })}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col" className={tableStyles.num}>
                        {t("rank")}
                      </th>
                      {header("name", t("zone"))}
                      {header("value", measureLabel, true)}
                      {header("yoy", t("yoy"), true)}
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((i) => (
                      <tr key={i.geoCode}>
                        <td className={tableStyles.num}>{rank.get(i.geoCode)}</td>
                        <th scope="row">
                          <Link href={evolutionHref([i.geoCode], measure)}>{i.name}</Link>
                        </th>
                        <td className={tableStyles.num}>{formatUnitValue(i.value, unit)}</td>
                        <td className={tableStyles.num}>
                          <span className={styles.yoyCell}>
                            {i.yoyPct != null && i.yoyPct !== 0 && (
                              <TrendGlyph
                                dir={i.yoyPct > 0 ? "up" : "down"}
                                className={i.yoyPct > 0 === upIsBad ? styles.alarming : styles.calm}
                              />
                            )}
                            {formatSignedPct(i.yoyPct)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className={chartStyles.source}>
                {tc("source")}: {t(`sources.${indicator}`)}
              </p>
            </section>
          </>
        )}
      </PendingArea>
    </FilterScope>
  );
}

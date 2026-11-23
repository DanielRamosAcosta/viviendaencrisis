"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { periodLabel } from "@viviendaencrisis/shared";
import { formatPct } from "@/lib/format";
import type { ZoneDatum } from "@/lib/maps/geometry";
import { formatValue, MAP_LEVELS, MAP_METRICS, type MapMetric } from "@/lib/maps/indicators";
import { drillTargetFor } from "@/lib/maps/view";
import { Button } from "@/components/ui/Button";
import { Field, Fieldset, Select } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { ZoneTooltip } from "./ChoroplethMap";
import { Legend } from "./Legend";
import {
  TensionDisclaimer,
  TensionLegend,
  TensionPanel,
  TensionTable,
  useTensionTooltip,
} from "./TensionLayer";
import { ZonePanel } from "./ZonePanel";
import { ZoneTable } from "./ZoneTable";
import { useMapData, useProvinceName, type MapData } from "./useMapData";
import { useMapView } from "./useMapView";
import filterStyles from "@/components/filters/Filters.module.css";
import styles from "./MapExplorer.module.css";

const ChoroplethMap = dynamic(() => import("./ChoroplethMap"), {
  ssr: false,
  loading: () => <div className={styles.mapPlaceholder} aria-hidden="true" />,
});

type View = ReturnType<typeof useMapView>;

function statusText(
  loading: boolean,
  failed: boolean,
  t: (key: string) => string,
  summary: string,
) {
  if (loading) return t("status.loading");
  if (failed) return t("status.error");
  return summary;
}

/** Period shown next to the scope: snapshot period, or the 5-year window of the tension layer. */
function periodOf(data: MapData): string | null {
  if (data.tension) return `${data.tension.fromYear}–${data.tension.toYear}`;
  return data.snapshot ? periodLabel(data.snapshot.year, data.snapshot.period) : null;
}

/** Loading badge or error notice (with retry) over the map. */
function MapOverlay({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const t = useTranslations("maps.status");
  return (
    <div className={styles.overlay} aria-hidden={!failed}>
      {failed ? (
        <Notice tone="error" live="assertive" className={styles.error}>
          <p>{t("error")}</p>
          <Button variant="secondary" onClick={onRetry}>
            {t("retry")}
          </Button>
        </Notice>
      ) : (
        <p className={styles.loading}>{t("loading")}</p>
      )}
    </div>
  );
}

/** Indicator select + territorial level segmented control. */
function MapControls({
  view,
}: {
  view: Pick<View, "metric" | "level" | "selectMetric" | "changeLevel">;
}) {
  const t = useTranslations("maps");
  const optionLabel = (m: MapMetric) => {
    const name = t(`metrics.${m.id}`);
    if (m.kind === "tension") return name;
    const unit = t(`units.${m.unit}`);
    return `${name} (${unit})`;
  };
  return (
    <form
      className={styles.controls}
      onSubmit={(e) => e.preventDefault()}
      aria-label={t("controls.label")}
    >
      <Field id="map-metric" label={t("controls.metric")} className={styles.field}>
        {(control) => (
          <Select
            {...control}
            value={view.metric.id}
            onChange={(e) => view.selectMetric(e.target.value)}
          >
            {MAP_METRICS.map((m) => (
              <option key={m.id} value={m.id}>
                {optionLabel(m)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Fieldset legend={t("controls.level")} className={styles.levels}>
        <div className={filterStyles.segmented}>
          {MAP_LEVELS.map((l) => {
            const available = view.metric.levels.includes(l);
            return (
              <label
                key={l}
                className={filterStyles.segment}
                data-disabled={!available || undefined}
              >
                <input
                  type="radio"
                  name="map-level"
                  value={l}
                  checked={view.level === l}
                  disabled={!available}
                  onChange={() => view.changeLevel(l)}
                />
                <span>{t(`levels.${l}`)}</span>
              </label>
            );
          })}
        </div>
      </Fieldset>
    </form>
  );
}

/** The placeholder never receives input (it is inert): its handlers are deliberately no-ops. */
const noop = () => undefined;

/** Inert copy of the controls (default metric and level) so the static shell paints the real form. */
export function MapControlsPlaceholder() {
  const metric = MAP_METRICS[0];
  const view = { metric, level: "province", selectMetric: noop, changeLevel: noop } as const;
  return (
    <div inert aria-hidden="true">
      <MapControls view={view} />
    </div>
  );
}

/** "España / Province" scope breadcrumb and the data period. */
function ScopeNav({ view, scope, period }: { view: View; scope: string; period: string | null }) {
  const t = useTranslations("maps");
  return (
    <nav className={styles.crumbs} aria-label={t("crumbs.label")}>
      <ol>
        <li>
          {view.parent ? (
            <button type="button" className={styles.crumbLink} onClick={view.leaveDrill}>
              {t("spain")}
            </button>
          ) : (
            <span aria-current="location">{t("spain")}</span>
          )}
        </li>
        {view.parent && (
          <li>
            <span aria-current="location">{scope}</span>
          </li>
        )}
      </ol>
      {period && (
        <p className={styles.period}>
          {t(view.metric.kind === "tension" ? "periodRange" : "period", { period })}
        </p>
      )}
    </nav>
  );
}

/** Tooltip for quantile metrics; zones without data explain the source coverage. */
function useQuantileTooltip(byCode: Map<string, ZoneDatum>, metric: MapMetric, why: string) {
  const t = useTranslations("maps");
  const unit = t(`units.${metric.unit}`);
  return useCallback(
    (code: string): ZoneTooltip => {
      const r = byCode.get(code);
      if (r?.value == null) return { name: r?.name ?? code, value: t("table.noData"), note: why };
      return {
        name: r.name,
        value: `${formatValue(r.value, metric)} ${unit}`,
        yoy: r.yoyPct == null ? undefined : t("tooltipYoy", { value: formatPct(r.yoyPct) }),
      };
    },
    [byCode, metric, unit, why, t],
  );
}

/** Interactive choropleth explorer: metric + level controls, map, legend, side panel and synced zone table. */
export function MapExplorer() {
  const t = useTranslations("maps");
  const view = useMapView();
  const { metric, level, parent, selected } = view;
  const [retry, setRetry] = useState(0);
  const data = useMapData(metric, level, parent, retry);
  const parentName = useProvinceName(parent);
  const byCode = useMemo(() => new Map(data.rows.map((r) => [r.code, r])), [data.rows]);
  const isTension = metric.kind === "tension";

  const why = t(`noDataWhy.${metric.id}`, { level });
  const quantileTooltip = useQuantileTooltip(byCode, metric, why);
  const tensionTooltip = useTensionTooltip(data.tensionRows, data.tension);

  const drillTarget = drillTargetFor(
    parent,
    level,
    selected && byCode.has(selected) ? selected : null,
  );
  const onDrill = drillTarget ? () => view.drill(drillTarget) : undefined;
  const levelName = t(`levels.${level}`);
  const period = periodOf(data);
  const scope = parentName ?? t("spain");
  const withData = isTension
    ? data.tensionRows.filter((r) => r.item && r.item.status !== "no_data").length
    : data.ranks.total;
  const summary = t("summary", {
    metric: t(`metrics.${metric.id}`),
    level: levelName,
    scope,
    period: period ?? "—",
    count: withData,
  });

  return (
    <div className={styles.explorer}>
      <MapControls view={view} />
      <ScopeNav view={view} scope={scope} period={period} />
      {isTension && <TensionDisclaimer />}

      <p className="visually-hidden" role="status">
        {statusText(data.loading, data.failed, t, summary)}
      </p>

      <div className={styles.layout}>
        <div className={styles.mapCol}>
          <div
            className={styles.mapBox}
            role="region"
            aria-label={t("mapLabel", { summary })}
            aria-busy={data.loading}
          >
            <ChoroplethMap
              main={data.split.main}
              canary={data.split.canary}
              fills={data.fills}
              selected={selected}
              onSelect={view.toggleZone}
              tooltip={isTension ? tensionTooltip : quantileTooltip}
              insetLabel={t("canaryInset")}
              attribution={t("attribution")}
            />
            {(data.loading || data.failed) && (
              <MapOverlay failed={data.failed} onRetry={() => setRetry((n) => n + 1)} />
            )}
          </div>
          <p className={styles.mapHint}>{t("mapHint")}</p>
        </div>
        <aside className={styles.side} aria-label={t("sideLabel")}>
          {isTension ? (
            <>
              <TensionPanel
                row={data.tensionRows.find((r) => r.code === selected) ?? null}
                level={level}
                tension={data.tension}
                onDrill={onDrill}
                onClear={view.clearZone}
              />
              <TensionLegend rows={data.tensionRows} tension={data.tension} />
            </>
          ) : (
            <>
              <ZonePanel
                zone={selected ? (byCode.get(selected) ?? null) : null}
                level={level}
                metric={metric}
                rank={selected ? (data.ranks.map.get(selected) ?? null) : null}
                total={data.ranks.total}
                period={period}
                onDrill={onDrill}
                onClear={view.clearZone}
              />
              <Legend
                ranges={data.ranges}
                metric={metric}
                missing={data.rows.length - data.ranks.total}
                why={why}
              />
            </>
          )}
        </aside>
      </div>

      <section className={styles.tableSection} aria-labelledby="zones-table-title">
        <SectionHeader
          id="zones-table-title"
          title={t("table.title", { level: levelName, scope })}
          description={t("table.intro")}
        />
        {isTension ? (
          <TensionTable
            rows={data.tensionRows}
            selected={selected}
            onSelect={view.toggleZone}
            caption={summary}
          />
        ) : (
          <ZoneTable
            rows={data.rows}
            metric={metric}
            selected={selected}
            onSelect={view.toggleZone}
            caption={summary}
          />
        )}
      </section>
    </div>
  );
}

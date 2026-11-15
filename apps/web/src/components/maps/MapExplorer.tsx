"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { periodLabel } from "@viviendaencrisis/shared";
import { formatPct } from "@/lib/format";
import type { MapLevel } from "@/lib/maps/geometry";
import {
  formatValue,
  isMapLevel,
  MAP_LEVELS,
  MAP_METRICS,
  metricById,
} from "@/lib/maps/indicators";
import { drillTargetFor, resolveLevel, viewQuery } from "@/lib/maps/view";
import { Button } from "@/components/ui/Button";
import { Field, Fieldset, Select } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { ZoneTooltip } from "./ChoroplethMap";
import { Legend } from "./Legend";
import { ZonePanel } from "./ZonePanel";
import { ZoneTable } from "./ZoneTable";
import { useMapData, useProvinceName } from "./useMapData";
import styles from "./MapExplorer.module.css";

const ChoroplethMap = dynamic(() => import("./ChoroplethMap"), {
  ssr: false,
  loading: () => <div className={styles.mapPlaceholder} aria-hidden="true" />,
});

const PROVINCE_RE = /^\d{2}$/;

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

/** Interactive choropleth explorer: metric + level controls, map, legend, side panel and synced zone table. */
export function MapExplorer() {
  const t = useTranslations("maps");
  const params = useSearchParams();

  const [metricId, setMetricId] = useState(() => metricById(params.get("metric")).id);
  const [level, setLevel] = useState<MapLevel>(() => {
    const l = params.get("level");
    return isMapLevel(l) ? l : "province";
  });
  const [parent, setParent] = useState<string | null>(() => {
    const p = params.get("parent");
    return p && PROVINCE_RE.test(p) ? p : null;
  });
  const [selected, setSelected] = useState<string | null>(() => params.get("zone"));
  const [retry, setRetry] = useState(0);

  const metric = metricById(metricId);
  const effectiveLevel = resolveLevel(parent, metric, level);

  // Keep the view shareable without triggering a server navigation.
  useEffect(() => {
    window.history.replaceState(
      null,
      "",
      viewQuery({ metric: metric.id, level: effectiveLevel, parent, zone: selected }),
    );
  }, [metric.id, effectiveLevel, parent, selected]);

  const { rows, ranges, steps, ranks, split, snapshot, loading, failed } = useMapData(
    metric,
    effectiveLevel,
    parent,
    retry,
  );
  const parentName = useProvinceName(parent);
  const byCode = useMemo(() => new Map(rows.map((r) => [r.code, r])), [rows]);

  const unit = t(`units.${metric.unit}`);
  const tooltip = useCallback(
    (code: string): ZoneTooltip => {
      const r = byCode.get(code);
      return {
        name: r?.name ?? code,
        value: r?.value == null ? t("table.noData") : `${formatValue(r.value, metric)} ${unit}`,
        yoy: r?.yoyPct == null ? undefined : t("tooltipYoy", { value: formatPct(r.yoyPct) }),
      };
    },
    [byCode, metric, unit, t],
  );

  const select = useCallback((code: string) => setSelected((s) => (s === code ? null : code)), []);
  const selectedRow = selected ? (byCode.get(selected) ?? null) : null;

  const changeLevel = (l: MapLevel) => {
    setLevel(l);
    setParent(null);
    setSelected(null);
  };
  const drill = (province: string) => {
    setParent(province);
    setSelected((s) => (s?.length === 5 ? s : null));
  };
  const leaveDrill = () => {
    setSelected(parent);
    setParent(null);
    setLevel("province");
  };

  const drillTarget = drillTargetFor(parent, effectiveLevel, selectedRow?.code ?? null);
  const levelName = t(`levels.${effectiveLevel}`);
  const period = snapshot ? periodLabel(snapshot.year, snapshot.period) : null;
  const scope = parentName ?? t("spain");
  const summary = t("summary", {
    metric: t(`metrics.${metric.id}`),
    level: levelName,
    scope,
    period: period ?? "—",
    count: ranks.total,
  });

  return (
    <div className={styles.explorer}>
      <form
        className={styles.controls}
        onSubmit={(e) => e.preventDefault()}
        aria-label={t("controls.label")}
      >
        <Field id="map-metric" label={t("controls.metric")} className={styles.field}>
          {(control) => (
            <Select
              {...control}
              value={metric.id}
              onChange={(e) => {
                setMetricId(metricById(e.target.value).id);
                setSelected(null);
              }}
            >
              {MAP_METRICS.map((m) => (
                <option key={m.id} value={m.id}>
                  {t(`metrics.${m.id}`)} ({t(`units.${m.unit}`)})
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Fieldset legend={t("controls.level")} className={styles.levels}>
          <div className={styles.segmented}>
            {MAP_LEVELS.map((l) => {
              const available = metric.levels.includes(l);
              return (
                <label key={l} className={styles.segment} data-disabled={!available || undefined}>
                  <input
                    type="radio"
                    name="map-level"
                    value={l}
                    checked={effectiveLevel === l}
                    disabled={!available}
                    onChange={() => changeLevel(l)}
                  />
                  <span>{t(`levels.${l}`)}</span>
                </label>
              );
            })}
          </div>
        </Fieldset>
      </form>

      <nav className={styles.crumbs} aria-label={t("crumbs.label")}>
        <ol>
          <li>
            {parent ? (
              <button type="button" className={styles.crumbLink} onClick={leaveDrill}>
                {t("spain")}
              </button>
            ) : (
              <span aria-current="location">{t("spain")}</span>
            )}
          </li>
          {parent && (
            <li>
              <span aria-current="location">{scope}</span>
            </li>
          )}
        </ol>
        {period && <p className={styles.period}>{t("period", { period })}</p>}
      </nav>

      <p className="visually-hidden" role="status">
        {statusText(loading, failed, t, summary)}
      </p>

      <div className={styles.layout}>
        <div className={styles.mapCol}>
          <div
            className={styles.mapBox}
            role="region"
            aria-label={t("mapLabel", { summary })}
            aria-busy={loading}
          >
            <ChoroplethMap
              main={split.main}
              canary={split.canary}
              steps={steps}
              selected={selected}
              onSelect={select}
              tooltip={tooltip}
              insetLabel={t("canaryInset")}
              attribution={t("attribution")}
            />
            {(loading || failed) && (
              <MapOverlay failed={failed} onRetry={() => setRetry((n) => n + 1)} />
            )}
          </div>
          <p className={styles.mapHint}>{t("mapHint")}</p>
        </div>
        <aside className={styles.side} aria-label={t("sideLabel")}>
          <ZonePanel
            zone={selectedRow}
            level={effectiveLevel}
            metric={metric}
            rank={selected ? (ranks.map.get(selected) ?? null) : null}
            total={ranks.total}
            period={period}
            onDrill={drillTarget ? () => drill(drillTarget) : undefined}
            onClear={() => setSelected(null)}
          />
          <Legend ranges={ranges} metric={metric} missing={rows.length - ranks.total} />
        </aside>
      </div>

      <section className={styles.tableSection} aria-labelledby="zones-table-title">
        <SectionHeader
          id="zones-table-title"
          title={t("table.title", { level: levelName, scope })}
          description={t("table.intro")}
        />
        <ZoneTable
          rows={rows}
          metric={metric}
          selected={selected}
          onSelect={select}
          caption={summary}
        />
      </section>
    </div>
  );
}

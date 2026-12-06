"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { Series } from "@viviendaencrisis/shared";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { Tag } from "@/components/ui/Tag";
import { fetchSeries } from "@/lib/maps/data";
import type { MapLevel, ZoneDatum } from "@/lib/maps/geometry";
import { formatValue, type MapMetric } from "@/lib/maps/indicators";
import { Sparkline } from "./Sparkline";
import styles from "./ZonePanel.module.css";
import { compareHref, evolutionHref, explorerHref } from "@/lib/links";

interface ZonePanelProps {
  zone: ZoneDatum | null;
  level: MapLevel;
  metric: MapMetric;
  rank: number | null;
  total: number;
  /** Period label of the snapshot, e.g. "2026-Q2". */
  period: string | null;
  /** Shown for provinces/municipalities when not already drilled into that province. */
  onDrill?: () => void;
  onClear: () => void;
}

type SeriesState = { key: string; series: Series | null; error: boolean };

/** Side panel for the selected zone: value, YoY, rank, sparkline and links to the other price views. */
export function ZonePanel({
  zone,
  level,
  metric,
  rank,
  total,
  period,
  onDrill,
  onClear,
}: ZonePanelProps) {
  const t = useTranslations("maps.panel");
  const tu = useTranslations("maps.units");
  const tm = useTranslations("maps.metrics");
  const [state, setState] = useState<SeriesState | null>(null);
  const code = zone?.code ?? null;
  const key = code ? `${code}:${metric.id}` : "";

  useEffect(() => {
    if (!code) return;
    const ctrl = new AbortController();
    fetchSeries(code, metric, ctrl.signal)
      .then((series) => setState({ key, series, error: false }))
      .catch(() => {
        if (!ctrl.signal.aborted) setState({ key, series: null, error: true });
      });
    return () => ctrl.abort();
  }, [code, metric, key]);

  if (!zone) {
    return (
      <section className={styles.panel} aria-labelledby="zone-panel-title">
        <h2 id="zone-panel-title" className={styles.emptyTitle}>
          {t("emptyTitle")}
        </h2>
        <p className={styles.hint}>{t("emptyHint")}</p>
      </section>
    );
  }

  const unit = tu(metric.unit);
  const current = state?.key === key ? state : null;
  const points = current?.series?.points ?? [];
  const first = points[0];
  const last = points[points.length - 1];
  // tension is a rent €/m² view: the chart pages get the measure behind it
  const measure = `${metric.indicator}_${metric.unit}`;

  return (
    <section className={styles.panel} aria-labelledby="zone-panel-title">
      <Tag tone="ink">{t(`level.${level}`)}</Tag>
      <h2 id="zone-panel-title" className={styles.name}>
        {zone.name}
      </h2>
      <StatCard
        label={`${tm(metric.id)} (${unit})`}
        value={formatValue(zone.value, metric)}
        trendPct={zone.yoyPct}
        trendContext={t("yoyContext")}
        upIsBad={metric.indicator !== "household_income"}
        footnote={period ? t("periodNote", { period }) : undefined}
      />
      <p className={styles.rank}>
        {t("rank")}: <strong>{rank ? t("rankValue", { rank, total }) : "—"}</strong>
      </p>
      <div className={styles.trend}>
        <h3 className={styles.trendTitle}>{t("trend")}</h3>
        {!current && <p className={styles.hint}>{t("loading")}</p>}
        {current?.error && <p className={styles.hint}>{t("trendError")}</p>}
        {current && !current.error && points.length < 2 && (
          <p className={styles.hint}>{t("trendEmpty")}</p>
        )}
        {points.length >= 2 && (
          <>
            <Sparkline
              points={points}
              label={t("trendLabel", {
                from: `${formatValue(first.value, metric)} ${unit}`,
                fromLabel: first.label,
                to: `${formatValue(last.value, metric)} ${unit}`,
                toLabel: last.label,
              })}
            />
            <p className={styles.range}>
              <span>{first.label}</span>
              <span>{last.label}</span>
            </p>
          </>
        )}
      </div>
      <div className={styles.actions}>
        <Button href={evolutionHref([zone.code], measure)} arrow>
          {t("evolution")}
        </Button>
        <Button href={compareHref([zone.code], measure)} variant="outline">
          {t("compare")}
        </Button>
        {level === "municipality" && (
          <Button href={explorerHref(zone.code)} variant="outline">
            {t("explorer")}
          </Button>
        )}
        {onDrill && (
          <Button variant="secondary" onClick={onDrill}>
            {t(level === "province" ? "drillProvince" : "drillParent")}
          </Button>
        )}
        <Button variant="link" onClick={onClear}>
          {t("clear")}
        </Button>
      </div>
    </section>
  );
}

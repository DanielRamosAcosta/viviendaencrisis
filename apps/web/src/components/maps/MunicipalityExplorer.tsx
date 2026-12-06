"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { GeoZone, Series } from "@viviendaencrisis/shared";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { formatNumber } from "@/lib/format";
import { fetchSeries, fetchZone, locateZone } from "@/lib/maps/data";
import { provinceOf } from "@/lib/maps/geometry";
import { formatValue, MAP_METRICS, type MapMetric } from "@/lib/maps/indicators";
import { latestWithYoy } from "@/lib/maps/series";
import { MunicipalityCombobox } from "./MunicipalityCombobox";
import { Sparkline } from "./Sparkline";
import styles from "./MunicipalityExplorer.module.css";
import { compareHref, downloadHref, evolutionHref, mapHref } from "@/lib/links";

const LocatorMap = dynamic(() => import("./LocatorMap"), {
  ssr: false,
  loading: () => <div className={styles.locatorPlaceholder} aria-hidden="true" />,
});

const CARD_METRICS = MAP_METRICS.filter((m) => m.indicator !== "hpi");
const CODE_RE = /^\d{5}$/;
/** GeolocationPositionError.PERMISSION_DENIED */
const PERMISSION_DENIED = 1;

interface Details {
  code: string;
  zone: GeoZone | null;
  province: GeoZone | null;
  region: GeoZone | null;
  series: Record<string, Series | null>;
  error: boolean;
}

async function loadDetails(code: string, signal: AbortSignal): Promise<Details> {
  const zone = await fetchZone(code, signal);
  const parent = (c: string | null) =>
    c ? fetchZone(c, signal).catch(() => null) : Promise.resolve(null);
  const [province, seriesList] = await Promise.all([
    parent(zone.parentCode ?? provinceOf(code)),
    Promise.all(CARD_METRICS.map((m) => fetchSeries(code, m, signal).catch(() => null))),
  ]);
  const region = await parent(province?.parentCode ?? null);
  return {
    code,
    zone,
    province,
    region,
    series: Object.fromEntries(CARD_METRICS.map((m, i) => [m.id, seriesList[i]])),
    error: false,
  };
}

type Geo = { state: "idle" | "locating" | "denied" | "notFound" | "unsupported" | "error" };

/** Municipality search (combobox or "near me") and card with latest values, context and a locator map. */
export function MunicipalityExplorer() {
  const t = useTranslations("maps.explorer");
  const tu = useTranslations("maps.units");
  const tm = useTranslations("maps.metrics");
  const params = useSearchParams();
  const [code, setCode] = useState<string | null>(() => {
    const c = params.get("code");
    return c && CODE_RE.test(c) ? c : null;
  });
  const [details, setDetails] = useState<Details | null>(null);
  const [geo, setGeo] = useState<Geo>({ state: "idle" });

  useEffect(() => {
    window.history.replaceState(null, "", code ? `?code=${code}` : window.location.pathname);
    if (!code) return;
    const ctrl = new AbortController();
    loadDetails(code, ctrl.signal).then(setDetails, () => {
      if (!ctrl.signal.aborted)
        setDetails({ code, zone: null, province: null, region: null, series: {}, error: true });
    });
    return () => ctrl.abort();
  }, [code]);

  const nearMe = () => {
    if (!("geolocation" in navigator)) {
      setGeo({ state: "unsupported" });
      return;
    }
    setGeo({ state: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        locateZone(pos.coords.latitude, pos.coords.longitude).then(
          (z) => {
            setGeo({ state: "idle" });
            setCode(z.code);
          },
          () => setGeo({ state: "notFound" }),
        );
      },
      (err) => setGeo({ state: err.code === PERMISSION_DENIED ? "denied" : "error" }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  };

  const current = details !== null && details.code === code ? details : null;
  const zone = current?.zone;

  const stat = (m: MapMetric) => {
    const s = current?.series[m.id];
    const latest = s ? latestWithYoy(s.points) : null;
    const unit = tu(m.unit);
    const label = `${tm(m.id)} (${unit})`;
    return (
      <li key={m.id} className={styles.stat}>
        <StatCard
          label={label}
          value={latest ? formatValue(latest.last.value, m) : t("card.noData")}
          trendPct={latest?.yoyPct ?? null}
          trendContext={t("card.yoyContext")}
          footnote={latest ? t("card.periodNote", { period: latest.last.label }) : undefined}
        />
        {latest && s && s.points.length > 1 && (
          <Sparkline
            points={s.points}
            label={t("card.trendLabel", {
              metric: tm(m.id),
              from: `${formatValue(s.points[0].value, m)} ${unit}`,
              fromLabel: s.points[0].label,
              to: `${formatValue(latest.last.value, m)} ${unit}`,
              toLabel: latest.last.label,
            })}
          />
        )}
      </li>
    );
  };

  const province = current?.zone ? current.province : null;
  const context = [province?.name, current?.region?.name].filter(Boolean).join(" · ");

  return (
    <div className={styles.explorer}>
      <div className={styles.searchRow}>
        <MunicipalityCombobox onSelect={(z) => setCode(z.code)} />
        <div className={styles.near}>
          <Button variant="secondary" onClick={nearMe} disabled={geo.state === "locating"}>
            {geo.state === "locating" ? t("near.locating") : t("near.button")}
          </Button>
          <p className={styles.nearNote} aria-live="polite">
            {geo.state === "idle" || geo.state === "locating"
              ? t("near.privacy")
              : t(`near.${geo.state}`)}
          </p>
        </div>
      </div>

      {!code && <p className={styles.empty}>{t("emptyState")}</p>}

      {code && !current && (
        <div className={styles.card}>
          <Skeleton lines={4} height="1.5rem" announce />
        </div>
      )}

      {current?.error && (
        <Notice tone="error" live="assertive">
          {t("card.error")}
        </Notice>
      )}

      {zone && (
        <article className={styles.card} aria-labelledby="municipality-title">
          <div className={styles.cardMain}>
            <div className={styles.heading}>
              <h2 id="municipality-title" className={styles.name}>
                {zone.name}
              </h2>
              {context && <p className={styles.context}>{context}</p>}
            </div>
            <dl className={styles.facts}>
              <div>
                <dt>{t("card.population")}</dt>
                <dd>
                  {formatNumber(zone.properties.population)}
                  {zone.properties.populationYear ? (
                    <span className={styles.factNote}> ({zone.properties.populationYear})</span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt>{t("card.area")}</dt>
                <dd>
                  {zone.properties.areaKm2
                    ? `${formatNumber(zone.properties.areaKm2, 1)} km²`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt>{t("card.code")}</dt>
                <dd>{zone.code}</dd>
              </div>
            </dl>
            <ul className={styles.stats}>{CARD_METRICS.map(stat)}</ul>
            <div className={styles.links}>
              <Button arrow href={mapHref(zone.code, "rent_eur_m2")}>
                {t("card.toMap")}
              </Button>
              <Button variant="outline" href={evolutionHref([zone.code], "rent_eur_month")}>
                {t("card.toEvolution")}
              </Button>
              <Button variant="outline" href={compareHref([zone.code], "rent_eur_m2")}>
                {t("card.toCompare")}
              </Button>
              <Button variant="outline" href={downloadHref([zone.code], "rent", "eur_month")}>
                {t("card.toDownload")}
              </Button>
            </div>
          </div>
          <div className={styles.locator}>
            <LocatorMap
              code={zone.code}
              label={t("card.locatorLabel", { name: zone.name, province: province?.name ?? "" })}
            />
          </div>
        </article>
      )}
    </div>
  );
}

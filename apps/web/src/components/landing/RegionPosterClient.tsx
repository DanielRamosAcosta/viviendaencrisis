"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { Field, Select } from "@/components/ui/Field";
import { formatNumber } from "@/lib/format";
import {
  buildStatements,
  isRegionCode,
  REGION_CODES,
  type RegionFacts,
  type Statement,
} from "./regionFacts";
import { getServerRegion, readRegion, saveRegion, subscribeRegion } from "./regionStore";
import styles from "./RegionPoster.module.css";

export interface RegionPosterClientProps {
  regions: Record<string, RegionFacts>;
  national: RegionFacts["sale"];
  /** Region shown before the visitor picks one (the most striking). */
  featured: string | null;
}

type GeoState = "idle" | "locating" | "denied" | "unsupported" | "notFound" | "error";
/** GeolocationPositionError.PERMISSION_DENIED */
const PERMISSION_DENIED = 1;
const SLOTS = ["growth", "effort", "sale", "tension"] as const;

export function RegionPosterClient({ regions, national, featured }: RegionPosterClientProps) {
  const t = useTranslations("landing.region");
  const tp = useTranslations("landing.period");
  const chosen = useSyncExternalStore(subscribeRegion, readRegion, getServerRegion);
  const [geo, setGeo] = useState<GeoState>("idle");

  const code = chosen ?? featured;
  const facts = code ? regions[code] : undefined;
  const statements = facts ? buildStatements(facts) : [];
  const bySlot = new Map(statements.map((s) => [s.kind, s]));
  const name = (c: string) => t(`names.${c}.name`);

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setGeo("unsupported");
      return;
    }
    setGeo("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        import("./locateRegion")
          .then(({ locateRegion }) => locateRegion(pos.coords.latitude, pos.coords.longitude))
          .then(
            (zone) => {
              if (!isRegionCode(zone.code)) return setGeo("notFound");
              setGeo("idle");
              saveRegion(zone.code);
            },
            () => setGeo("notFound"),
          );
      },
      (err) => setGeo(err.code === PERMISSION_DENIED ? "denied" : "error"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  };

  const figure = (s: Statement): ReactNode => {
    switch (s.kind) {
      case "growth":
        return (
          <CountUp
            to={Math.abs(s.figure)}
            decimals={0}
            prefix={s.figure < 0 ? "−" : "+"}
            suffix=" %"
          />
        );
      case "effort":
        return <CountUp to={s.figure} decimals={1} suffix=" %" />;
      case "sale":
        return <CountUp to={s.figure} suffix=" €/m²" />;
      case "tension":
        return <>{t(s.key === "tensionYes" ? "yes" : "no")}</>;
    }
  };

  const sentence = (s: Statement) => {
    switch (s.kind) {
      case "growth":
        return t(`statements.${s.key}`, {
          zone: t(`names.${code}.in`),
          rent: formatNumber(s.values.rent, 0),
          income: formatNumber(s.values.income, 0),
          base: s.values.base,
        });
      case "effort":
        return t(`statements.${s.key}`, {
          pct: formatNumber(s.values.pct, 1),
          year: s.values.year,
        });
      case "sale":
        return t(`statements.${s.key}`, {
          value: formatNumber(s.values.value, 0),
          yoy: formatNumber(s.values.yoy, 1),
        });
      case "tension":
        return t(`statements.${s.key}`, { reason: s.values.reason });
    }
  };

  return (
    <>
      <div className={styles.controls}>
        <Field id="home-region" label={t("selectLabel")} className={styles.field}>
          {(control) => (
            <Select
              {...control}
              value={chosen ?? ""}
              onChange={(e) => {
                if (isRegionCode(e.target.value)) saveRegion(e.target.value);
              }}
            >
              <option value="" disabled>
                {t("selectPlaceholder")}
              </option>
              {REGION_CODES.map((c) => (
                <option key={c} value={c}>
                  {name(c)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Button
          type="button"
          variant="outline"
          onClick={locate}
          disabled={geo === "locating"}
          aria-describedby="home-region-geo"
        >
          {t("locate")}
        </Button>
        <p id="home-region-geo" className={styles.geoNote} role="status">
          {geo === "idle" ? t("locateHint") : t(`geo.${geo}`)}
        </p>
      </div>

      <p className={styles.kicker} aria-live="polite">
        {code ? (
          <>
            {t(chosen ? "kickerChosen" : "kickerDefault")} <strong>{name(code)}</strong>
          </>
        ) : (
          t("kickerEmpty")
        )}
      </p>

      <ol className={styles.statements} key={code ?? "none"}>
        {SLOTS.map((slot) => {
          const s = bySlot.get(slot);
          return (
            <li key={slot} className={`${styles.statement} ${styles[slot]}`}>
              {s ? (
                <>
                  <p className={styles.figure}>{figure(s)}</p>
                  <p className={styles.sentence}>{sentence(s)}</p>
                  {s.kind === "tension" ? (
                    <Link href="/prices/map?indicator=tension" className={styles.more}>
                      {t("tensionLink")}
                    </Link>
                  ) : null}
                </>
              ) : (
                <p className={styles.sentence}>{t("noData")}</p>
              )}
            </li>
          );
        })}
      </ol>

      {national ? (
        <p className={styles.national}>
          {t(national.yoyPct != null && national.yoyPct < 0 ? "nationalDown" : "nationalUp", {
            value: formatNumber(national.value, 0),
            yoy: formatNumber(Math.abs(national.yoyPct ?? 0), 1),
            period:
              national.period > 0
                ? tp("quarter", { quarter: national.period, year: national.year })
                : tp("year", { year: national.year }),
          })}
        </p>
      ) : null}
    </>
  );
}

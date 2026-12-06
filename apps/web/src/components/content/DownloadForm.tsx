"use client";

import type { GeoLevel } from "@viviendaencrisis/shared";
import { useTranslations } from "next-intl";
import { useQueryStates } from "nuqs";
import { useEffect, useId, useState } from "react";
import { Button, buttonClassName } from "@/components/ui/Button";
import { Choice, Field, Fieldset, Input, Select } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { Tag } from "@/components/ui/Tag";
import { apiBaseUrl } from "@/lib/api";
import { downloadParams } from "@/lib/search-params";
import { buildExportUrl, EXPORT_INDICATORS, MAX_ZONES, type ExportIndicator } from "./exportUrl";
import styles from "./DownloadForm.module.css";

export interface Zone {
  code: string;
  name: string;
}

export interface DownloadFormProps {
  regions: Zone[];
  provinces: Zone[];
  minYear: number;
  maxYear: number;
}

const SPAIN: Zone = { code: "ES", name: "España" };

function useMunicipalitySearch(query: string) {
  const [results, setResults] = useState<Zone[]>([]);
  useEffect(() => {
    if (query.trim().length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      const url = `${apiBaseUrl()}/api/geo?level=municipality&q=${encodeURIComponent(query.trim())}`;
      fetch(url, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((items: Zone[]) =>
          setResults(items.slice(0, 20).map(({ code, name }) => ({ code, name }))),
        )
        .catch(() => undefined);
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);
  return query.trim().length < 2 ? [] : results;
}

function optionsFor(level: GeoLevel, regions: Zone[], provinces: Zone[]): Zone[] {
  if (level === "region") return regions;
  if (level === "province") return provinces;
  return [];
}

/** Zones exported for the current level: selections from other levels are dropped. */
function zonesFor(level: GeoLevel, options: Zone[], selected: Zone[]): Zone[] {
  if (level === "country") return [SPAIN];
  if (level === "municipality") return selected.filter((z) => /^\d{5}$/.test(z.code));
  const pool = new Set(options.map((o) => o.code));
  return selected.filter((z) => pool.has(z.code));
}

function toggleZone(prev: Zone[], zone: Zone, checked: boolean): Zone[] {
  if (!checked) return prev.filter((z) => z.code !== zone.code);
  return prev.length >= MAX_ZONES ? prev : [...prev, zone];
}

const isIndicator = (v: string): v is ExportIndicator => Object.hasOwn(EXPORT_INDICATORS, v);
const toYear = (v: string) => (v && Number.isInteger(Number(v)) ? Number(v) : null);

/** Names of selected municipalities (only codes travel in the URL): looked up once, then remembered. */
function useMunicipalityNames(codes: string[]) {
  const [names, setNames] = useState<Partial<Record<string, string>>>({});
  const missing = codes.filter((c) => /^\d{5}$/.test(c) && !(c in names)).join(",");
  useEffect(() => {
    if (!missing) return;
    const ctrl = new AbortController();
    for (const code of missing.split(",")) {
      fetch(`${apiBaseUrl()}/api/geo/${code}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? (r.json() as Promise<Zone>) : null))
        .then((z) => z?.name && setNames((prev) => ({ ...prev, [code]: z.name })))
        .catch(() => undefined);
    }
    return () => ctrl.abort();
  }, [missing]);
  const remember = (z: Zone) => setNames((prev) => ({ ...prev, [z.code]: z.name }));
  return [names, remember] as const;
}

/**
 * Export builder: indicator → level → zones (+ optional years) → link to /api/prices/export.csv. The
 * selection lives in the URL (lib/search-params.ts), so a configured export can be shared as a link.
 */
export function DownloadForm({ regions, provinces, minYear, maxYear }: DownloadFormProps) {
  const t = useTranslations("content.download");
  const ids = useId();
  const [params, setParams] = useQueryStates(downloadParams);
  const pair = `${params.indicator}:${params.unit}`;
  const indicator: ExportIndicator = isIndicator(pair) ? pair : "sale:eur_m2";
  const setIndicator = (next: ExportIndicator) => {
    const [ind, unit] = next.split(":");
    void setParams({ indicator: ind, unit });
  };
  const levels = EXPORT_INDICATORS[indicator] as readonly GeoLevel[];
  const level = levels.includes(params.level) ? params.level : levels[0];
  const setLevel = (next: GeoLevel) => void setParams({ level: next as typeof params.level });
  const codes = params.zone.slice(0, MAX_ZONES);
  const [names, rememberName] = useMunicipalityNames(codes);
  const known = new Map([...regions, ...provinces].map((z) => [z.code, z.name]));
  const selected: Zone[] = codes.map((code) => ({
    code,
    name: known.get(code) ?? names[code] ?? code,
  }));
  const setSelected = (update: (prev: Zone[]) => Zone[]) =>
    void setParams({ zone: update(selected).map((z) => z.code) });
  const [query, setQuery] = useState("");
  const [searchError, setSearchError] = useState(false);
  const from = params.from == null ? "" : String(params.from);
  const to = params.to == null ? "" : String(params.to);
  const suggestions = useMunicipalitySearch(query);

  const options = optionsFor(level, regions, provinces);
  const zones = zonesFor(level, options, selected);
  const toggle = (zone: Zone, checked: boolean) =>
    setSelected((prev) => toggleZone(prev, zone, checked));

  const addMunicipality = () => {
    const match =
      suggestions.find((s) => s.name.toLowerCase() === query.trim().toLowerCase()) ?? null;
    if (!match) return setSearchError(true);
    setSearchError(false);
    rememberName(match);
    if (!selected.some((z) => z.code === match.code)) toggle(match, true);
    setQuery("");
  };

  const url =
    zones.length > 0
      ? buildExportUrl(apiBaseUrl(), {
          indicator,
          geo: zones.map((z) => z.code),
          from: params.from,
          to: params.to,
        })
      : null;
  const full = zones.length >= MAX_ZONES;
  let searchMessage: string | undefined;
  if (searchError) searchMessage = t("notFound");
  else if (full) searchMessage = t("tooMany", { max: MAX_ZONES });

  return (
    <form
      className={styles.form}
      onSubmit={(e) => e.preventDefault()}
      aria-labelledby={`${ids}-title`}
    >
      <h2 id={`${ids}-title`} className={styles.title}>
        {t("formTitle")}
      </h2>

      <div className={styles.row}>
        <Field id={`${ids}-indicator`} label={t("indicatorLabel")} hint={t("indicatorHint")}>
          {(control) => (
            <Select
              {...control}
              value={indicator}
              onChange={(e) => setIndicator(e.target.value as ExportIndicator)}
            >
              {Object.keys(EXPORT_INDICATORS).map((key) => (
                <option key={key} value={key}>
                  {t(`indicators.${key}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field id={`${ids}-level`} label={t("levelLabel")}>
          {(control) => (
            <Select
              {...control}
              value={level}
              onChange={(e) => setLevel(e.target.value as GeoLevel)}
            >
              {levels.map((l) => (
                <option key={l} value={l}>
                  {t(`levels.${l}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      {level === "region" || level === "province" ? (
        <Fieldset legend={t("zonesLegend", { max: MAX_ZONES })} className={styles.zones}>
          <p className={styles.hint}>{t("zonesHint", { max: MAX_ZONES })}</p>
          <div className={styles.checks}>
            {options.map((o) => {
              const checked = selected.some((z) => z.code === o.code);
              return (
                <Choice
                  key={o.code}
                  label={o.name}
                  checked={checked}
                  disabled={!checked && full}
                  onChange={(e) => toggle(o, e.target.checked)}
                />
              );
            })}
          </div>
          {zones.length > 0 ? (
            <Button
              variant="link"
              onClick={() =>
                setSelected((prev) => prev.filter((z) => !options.some((o) => o.code === z.code)))
              }
            >
              {t("clear")}
            </Button>
          ) : null}
        </Fieldset>
      ) : null}

      {level === "municipality" ? (
        <div className={styles.search}>
          <Field
            id={`${ids}-search`}
            label={t("searchLabel")}
            hint={t("searchHint")}
            error={searchMessage}
          >
            {(control) => (
              <Input
                {...control}
                type="search"
                list={`${ids}-suggestions`}
                autoComplete="off"
                placeholder={t("searchPlaceholder")}
                value={query}
                disabled={full}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addMunicipality();
                  }
                }}
              />
            )}
          </Field>
          <datalist id={`${ids}-suggestions`}>
            {suggestions.map((s) => (
              <option key={s.code} value={s.name}>
                {s.code}
              </option>
            ))}
          </datalist>
          <Button variant="secondary" onClick={addMunicipality} disabled={full}>
            {t("add")}
          </Button>
        </div>
      ) : null}

      {level !== "country" ? (
        <div className={styles.selected} aria-live="polite">
          <p className={styles.label}>{t("selected")}</p>
          {zones.length === 0 ? (
            <p className={styles.hint}>{t("noneSelected")}</p>
          ) : (
            <ul className={styles.chips}>
              {zones.map((z) => (
                <li key={z.code}>
                  <Tag tone="ink">{z.name}</Tag>
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => toggle(z, false)}
                    aria-label={t("remove", { name: z.name })}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      width="14"
                      height="14"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="2.5" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      <div className={styles.row}>
        <Field id={`${ids}-from`} label={t("fromLabel")} hint={t("yearsHint")}>
          {(control) => (
            <Input
              {...control}
              type="number"
              inputMode="numeric"
              min={minYear}
              max={maxYear}
              placeholder={String(minYear)}
              value={from}
              onChange={(e) => void setParams({ from: toYear(e.target.value) })}
            />
          )}
        </Field>
        <Field id={`${ids}-to`} label={t("toLabel")}>
          {(control) => (
            <Input
              {...control}
              type="number"
              inputMode="numeric"
              min={minYear}
              max={maxYear}
              placeholder={String(maxYear)}
              value={to}
              onChange={(e) => void setParams({ to: toYear(e.target.value) })}
            />
          )}
        </Field>
      </div>

      <div className={styles.result}>
        {url ? (
          <>
            <a href={url} className={buttonClassName("primary", "lg")} download>
              {t("submit")}
            </a>
            <Field id={`${ids}-url`} label={t("urlLabel")} hint={t("urlHint")}>
              {(control) => (
                <Input
                  {...control}
                  readOnly
                  value={url}
                  onFocus={(e) => e.currentTarget.select()}
                  className={styles.url}
                />
              )}
            </Field>
          </>
        ) : (
          <Notice tone="info">
            <p>{t("needZone")}</p>
          </Notice>
        )}
      </div>
    </form>
  );
}

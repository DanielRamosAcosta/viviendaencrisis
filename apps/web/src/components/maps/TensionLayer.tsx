"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { Tension, TensionItem } from "@viviendaencrisis/shared";
import { Button } from "@/components/ui/Button";
import type { DataTableColumn } from "@/components/ui/DataTable";
import { Notice } from "@/components/ui/Notice";
import { Tag } from "@/components/ui/Tag";
import { formatNumber, formatPct } from "@/lib/format";
import type { MapLevel } from "@/lib/maps/geometry";
import {
  countByStatus,
  sortTension,
  statusOf,
  TENSION_FILL,
  TENSION_STATUSES,
  type TensionRow,
} from "@/lib/maps/tension";
import type { ZoneTooltip } from "./ChoroplethMap";
import legendStyles from "./Legend.module.css";
import { ZoneListTable } from "./zoneList";
import panelStyles from "./ZonePanel.module.css";
import styles from "./TensionLayer.module.css";

/** Signed percentage points, e.g. "+9,5 p.p." */
const formatPp = (v: number | null | undefined) => formatPct(v).replace("%", "p.p.");

type CriterionKey = "met" | "notMet" | "unknown";
const criterionKey = (v: boolean | null): CriterionKey => {
  if (v === null) return "unknown";
  return v ? "met" : "notMet";
};

/** Prominent disclaimer shown above the map whenever the tension layer is active. */
export function TensionDisclaimer() {
  const t = useTranslations("maps.tension");
  return (
    <Notice tone="warning" title={t("disclaimerTitle")}>
      <p>
        {t("disclaimer")}{" "}
        <Link href="/data/methodology" className={styles.link}>
          {t("methodology")}
        </Link>
      </p>
    </Notice>
  );
}

/** Tooltip lines for a zone of the tension layer. */
export function useTensionTooltip(rows: readonly TensionRow[], tension: Tension | null) {
  const t = useTranslations("maps.tension");
  return useMemo(() => {
    const byCode = new Map(rows.map((r) => [r.code, r]));
    const range = tension ? { from: tension.fromYear, to: tension.toYear } : { from: "—", to: "—" };
    return (code: string): ZoneTooltip => {
      const row = byCode.get(code);
      const item = row?.item ?? null;
      const status = row ? statusOf(row) : "no_data";
      return {
        name: row?.name ?? code,
        value: t(`status.${status}`),
        yoy:
          item?.excessPp == null
            ? undefined
            : t("tooltipGrowth", {
                rent: formatPct(item.rentGrowthPct),
                cpi: formatPct(item.cpiGrowthPct),
                ...range,
              }),
        note: status === "no_data" ? t("noDataWhy") : effortNote(item, t),
      };
    };
  }, [rows, tension, t]);
}

function effortNote(
  item: TensionItem | null,
  t: (key: string, v?: Record<string, string>) => string,
) {
  if (item?.rentEffortPct == null) return undefined;
  return t("tooltipEffort", { effort: formatPct(item.rentEffortPct).replace("+", "") });
}

/** Categorical legend: one entry per status with counts, the two legal criteria and the period. */
export function TensionLegend({
  rows,
  tension,
}: {
  rows: readonly TensionRow[];
  tension: Tension | null;
}) {
  const t = useTranslations("maps.tension");
  const counts = countByStatus(rows);
  return (
    <figure className={legendStyles.legend} aria-labelledby="map-legend-title">
      <figcaption id="map-legend-title" className={legendStyles.title}>
        {t("legendTitle")}
        {tension && (
          <span className={legendStyles.unit}>
            {" "}
            ({tension.fromYear}–{tension.toYear})
          </span>
        )}
      </figcaption>
      <ul className={legendStyles.list}>
        {TENSION_STATUSES.map((status) => (
          <li key={status}>
            <span
              className={legendStyles.swatch}
              style={{ background: `var(${TENSION_FILL[status]})` }}
            />
            <span>
              {t(`status.${status}`)}{" "}
              <span className={styles.count}>({t("count", { count: counts[status] })})</span>
            </span>
          </li>
        ))}
      </ul>
      <ul className={styles.criteria}>
        <li>{t("criteria.price")}</li>
        <li>{t("criteria.effort")}</li>
        <li>{t("criteria.noise")}</li>
      </ul>
    </figure>
  );
}

interface TensionPanelProps {
  row: TensionRow | null;
  level: MapLevel;
  tension: Tension | null;
  onDrill?: () => void;
  onClear: () => void;
}

/** Side panel for the selected zone of the tension layer: status, both criteria and their figures. */
export function TensionPanel({ row, level, tension, onDrill, onClear }: TensionPanelProps) {
  const t = useTranslations("maps.tension");
  const tp = useTranslations("maps.panel");
  if (!row) {
    return (
      <section className={panelStyles.panel} aria-labelledby="zone-panel-title">
        <h2 id="zone-panel-title" className={panelStyles.emptyTitle}>
          {tp("emptyTitle")}
        </h2>
        <p className={panelStyles.hint}>{tp("emptyHint")}</p>
      </section>
    );
  }
  const item = row.item;
  const status = statusOf(row);
  const geo = encodeURIComponent(row.code);
  return (
    <section className={panelStyles.panel} aria-labelledby="zone-panel-title">
      <Tag tone="ink">{tp(`level.${level}`)}</Tag>
      <h2 id="zone-panel-title" className={panelStyles.name}>
        {row.name}
      </h2>
      <p className={styles.status}>
        <span className={styles.swatch} style={{ background: `var(${TENSION_FILL[status]})` }} />
        {t(`status.${status}`)}
      </p>
      {tension && (
        <p className={panelStyles.hint}>
          {t("period", { from: tension.fromYear, to: tension.toYear })}
        </p>
      )}
      <dl className={styles.facts}>
        <div>
          <dt>{t("panel.rentGrowth")}</dt>
          <dd>{formatPct(item?.rentGrowthPct)}</dd>
        </div>
        <div>
          <dt>{t("panel.cpiGrowth")}</dt>
          <dd>{formatPct(item?.cpiGrowthPct)}</dd>
        </div>
        <div>
          <dt>{t("panel.excess")}</dt>
          <dd>{formatPp(item?.excessPp)}</dd>
        </div>
        <div>
          <dt>{t("panel.priceCriterion")}</dt>
          <dd>{t(`criterion.${criterionKey(item?.priceCriterion ?? null)}`)}</dd>
        </div>
        <div>
          <dt>{t("panel.effort")}</dt>
          <dd>{effortText(row)}</dd>
        </div>
        <div>
          <dt>{t("panel.effortCriterion")}</dt>
          <dd>{t(`criterion.${criterionKey(item?.effortCriterion ?? null)}`)}</dd>
        </div>
      </dl>
      {status === "no_data" && <p className={panelStyles.hint}>{t("noDataWhy")}</p>}
      <div className={panelStyles.actions}>
        <Button href={`/prices/evolution?geo=${geo}&indicator=rent&unit=eur_m2`} arrow>
          {tp("evolution")}
        </Button>
        {onDrill && (
          <Button variant="secondary" onClick={onDrill}>
            {tp(level === "province" ? "drillProvince" : "drillParent")}
          </Button>
        )}
        <Button variant="link" onClick={onClear}>
          {tp("clear")}
        </Button>
      </div>
    </section>
  );
}

interface TensionTableProps {
  rows: readonly TensionRow[];
  selected: string | null;
  onSelect: (code: string) => void;
  caption: string;
}

const effortText = (r: TensionRow) =>
  r.item?.rentEffortPct == null ? "—" : `${formatNumber(r.item.rentEffortPct, 1)} %`;

/** Accessible equivalent of the tension map: searchable table sorted by severity. */
export function TensionTable({ rows, selected, onSelect, caption }: TensionTableProps) {
  const t = useTranslations("maps.tension");
  const columns: DataTableColumn<TensionRow>[] = [
    { key: "status", header: t("table.status"), cell: (r) => t(`status.${statusOf(r)}`) },
    {
      key: "rent",
      header: t("panel.rentGrowth"),
      numeric: true,
      cell: (r) => formatPct(r.item?.rentGrowthPct),
    },
    {
      key: "cpi",
      header: t("panel.cpiGrowth"),
      numeric: true,
      cell: (r) => formatPct(r.item?.cpiGrowthPct),
    },
    {
      key: "excess",
      header: t("panel.excess"),
      numeric: true,
      cell: (r) => formatPp(r.item?.excessPp),
    },
    { key: "effort", header: t("panel.effort"), numeric: true, cell: effortText },
  ];
  return (
    <ZoneListTable
      rows={rows}
      columns={columns}
      sort={sortTension}
      selected={selected}
      onSelect={onSelect}
      caption={caption}
    />
  );
}

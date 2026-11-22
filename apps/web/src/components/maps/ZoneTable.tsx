"use client";

import { useCallback, useId, useState } from "react";
import { useTranslations } from "next-intl";
import type { DataTableColumn } from "@/components/ui/DataTable";
import { Field, Select } from "@/components/ui/Field";
import { formatPct } from "@/lib/format";
import type { ZoneDatum } from "@/lib/maps/geometry";
import { formatValue, type MapMetric } from "@/lib/maps/indicators";
import { ZoneListTable } from "./zoneList";
import styles from "./ZoneTable.module.css";

export type SortKey = "value_desc" | "value_asc" | "name_asc" | "yoy_desc" | "yoy_asc";
const SORTS: SortKey[] = ["value_desc", "value_asc", "name_asc", "yoy_desc", "yoy_asc"];

/** Sorts zone rows; zones without data always go last. Exported for unit tests. */
export function sortZones(rows: readonly ZoneDatum[], sort: SortKey): ZoneDatum[] {
  const [key, dir] = sort.split("_") as ["value" | "name" | "yoy", "asc" | "desc"];
  const sign = dir === "asc" ? 1 : -1;
  const pick = (r: ZoneDatum) => (key === "value" ? r.value : r.yoyPct);
  return [...rows].sort((a, b) => {
    if (key === "name") return sign * a.name.localeCompare(b.name, "es");
    const va = pick(a);
    const vb = pick(b);
    if (va == null && vb == null) return a.name.localeCompare(b.name, "es");
    if (va == null) return 1;
    if (vb == null) return -1;
    return sign * (va - vb);
  });
}

interface ZoneTableProps {
  rows: readonly ZoneDatum[];
  metric: MapMetric;
  selected: string | null;
  onSelect: (code: string) => void;
  caption: string;
}

/** Keyboard/screen-reader alternative to the map for quantile metrics: value, YoY and a sort select. */
export function ZoneTable({ rows, metric, selected, onSelect, caption }: ZoneTableProps) {
  const t = useTranslations("maps.table");
  const unit = useTranslations("maps.units")(metric.unit);
  const id = useId();
  const [sortKey, setSortKey] = useState<SortKey>("value_desc");
  const sort = useCallback((list: ZoneDatum[]) => sortZones(list, sortKey), [sortKey]);

  const columns: DataTableColumn<ZoneDatum>[] = [
    {
      key: "value",
      header: `${t("value")} (${unit})`,
      numeric: true,
      cell: (r) => (r.value == null ? t("noData") : formatValue(r.value, metric)),
    },
    { key: "yoy", header: t("yoy"), numeric: true, cell: (r) => formatPct(r.yoyPct) },
  ];

  return (
    <ZoneListTable
      rows={rows}
      columns={columns}
      sort={sort}
      selected={selected}
      onSelect={onSelect}
      caption={caption}
      toolbar={
        <Field id={`${id}-sort`} label={t("sort")} className={styles.sort}>
          {(control) => (
            <Select
              {...control}
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`sorts.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      }
    />
  );
}

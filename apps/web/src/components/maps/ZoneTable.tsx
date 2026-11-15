"use client";

import { useDeferredValue, useId, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { formatPct } from "@/lib/format";
import type { ZoneDatum } from "@/lib/maps/geometry";
import { formatValue, type MapMetric } from "@/lib/maps/indicators";
import styles from "./ZoneTable.module.css";

export type SortKey = "value_desc" | "value_asc" | "name_asc" | "yoy_desc" | "yoy_asc";
const SORTS: SortKey[] = ["value_desc", "value_asc", "name_asc", "yoy_desc", "yoy_asc"];

const PAGE = 50;

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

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

/** Keyboard/screen-reader alternative to the map: searchable, sortable table synced with the selection. */
export function ZoneTable({ rows, metric, selected, onSelect, caption }: ZoneTableProps) {
  const t = useTranslations("maps.table");
  const unit = useTranslations("maps.units")(metric.unit);
  const id = useId();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("value_desc");
  const [limit, setLimit] = useState(PAGE);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = normalize(deferredQuery.trim());
    const matches = q
      ? rows.filter((r) => normalize(r.name).includes(q) || r.code.startsWith(q))
      : rows;
    return sortZones(matches, sort);
  }, [rows, deferredQuery, sort]);

  const visible = filtered.slice(0, limit);
  // Keep the selected zone visible even when it falls beyond the current page.
  const selectedRow = selected ? filtered.find((r) => r.code === selected) : undefined;
  if (selectedRow && !visible.includes(selectedRow)) visible.push(selectedRow);

  const columns: DataTableColumn<ZoneDatum>[] = [
    {
      key: "name",
      header: t("zone"),
      rowHeader: true,
      cell: (r) => (
        <button
          type="button"
          className={styles.zone}
          onClick={() => onSelect(r.code)}
          aria-pressed={r.code === selected}
        >
          {r.name}
        </button>
      ),
    },
    {
      key: "value",
      header: `${t("value")} (${unit})`,
      numeric: true,
      cell: (r) => (r.value == null ? t("noData") : formatValue(r.value, metric)),
    },
    { key: "yoy", header: t("yoy"), numeric: true, cell: (r) => formatPct(r.yoyPct) },
  ];

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <Field id={`${id}-q`} label={t("search")} className={styles.search}>
          {(control) => (
            <Input
              {...control}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE);
              }}
              placeholder={t("searchPlaceholder")}
              autoComplete="off"
              spellCheck={false}
            />
          )}
        </Field>
        <Field id={`${id}-sort`} label={t("sort")} className={styles.sort}>
          {(control) => (
            <Select {...control} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`sorts.${s}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <p className={styles.count} aria-live="polite">
          {t("count", { shown: Math.min(limit, filtered.length), total: filtered.length })}
        </p>
      </div>
      <DataTable
        caption={caption}
        captionHidden
        columns={columns}
        rows={visible}
        rowKey={(r) => r.code}
        empty={t("empty")}
        className={styles.table}
      />
      {filtered.length > limit && (
        <Button
          variant="secondary"
          onClick={() => setLimit((l) => l + PAGE * 4)}
          className={styles.more}
        >
          {t("more", { count: filtered.length - limit })}
        </Button>
      )}
    </div>
  );
}

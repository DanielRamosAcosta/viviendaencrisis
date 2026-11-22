"use client";

import { useDeferredValue, useId, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Field, Input } from "@/components/ui/Field";
import styles from "./ZoneTable.module.css";

const PAGE = 50;

const normalizeName = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

interface ZoneListTableProps<Row extends { code: string; name: string }> {
  rows: readonly Row[];
  /** Data columns after the zone name. */
  columns: DataTableColumn<Row>[];
  sort: (rows: Row[]) => Row[];
  selected: string | null;
  onSelect: (code: string) => void;
  caption: string;
  /** Extra toolbar controls (e.g. a sort select). */
  toolbar?: ReactNode;
}

/**
 * Keyboard/screen-reader alternative to the map: accent-insensitive search, incremental paging and a
 * zone-name button per row synced with the map selection. The selected zone stays visible even beyond
 * the current page.
 */
export function ZoneListTable<Row extends { code: string; name: string }>({
  rows,
  columns,
  sort,
  selected,
  onSelect,
  caption,
  toolbar,
}: ZoneListTableProps<Row>) {
  const t = useTranslations("maps.table");
  const id = useId();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = normalizeName(deferredQuery.trim());
    const matches = q
      ? rows.filter((r) => normalizeName(r.name).includes(q) || r.code.startsWith(q))
      : [...rows];
    return sort(matches);
  }, [rows, deferredQuery, sort]);

  const visible = filtered.slice(0, limit);
  const selectedRow = selected ? filtered.find((r) => r.code === selected) : undefined;
  if (selectedRow && !visible.includes(selectedRow)) visible.push(selectedRow);

  const nameColumn: DataTableColumn<Row> = {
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
  };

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
        {toolbar}
        <p className={styles.count} aria-live="polite">
          {t("count", { shown: Math.min(limit, filtered.length), total: filtered.length })}
        </p>
      </div>
      <DataTable
        caption={caption}
        captionHidden
        columns={[nameColumn, ...columns]}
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

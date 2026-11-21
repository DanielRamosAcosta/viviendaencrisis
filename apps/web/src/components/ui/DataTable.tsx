import type { ReactNode } from "react";
import styles from "./DataTable.module.css";

export interface DataTableColumn<Row> {
  /** Stable key, also used as React key. */
  key: string;
  header: ReactNode;
  /** Cell renderer. Return formatted text (use lib/format). */
  cell: (row: Row) => ReactNode;
  /** Right-align and use tabular numerals. */
  numeric?: boolean;
  /** Render this column's cells as `<th scope="row">` (usually the zone/period name). */
  rowHeader?: boolean;
}

export interface DataTableProps<Row> {
  /** Visible caption: what the table shows, unit and period. Required for accessibility. */
  caption: ReactNode;
  /** Hide the caption visually (still read by screen readers), e.g. inside a `<details>` that already has a summary. */
  captionHidden?: boolean;
  columns: DataTableColumn<Row>[];
  rows: Row[];
  rowKey: (row: Row, index: number) => string;
  /** Shown in a single full-width cell when `rows` is empty. */
  empty?: ReactNode;
  /** Wrap long text in cells (prose tables) instead of sizing columns to their content (numeric tables). */
  wrap?: boolean;
  /** Small print under the table (source, notes). */
  footnote?: ReactNode;
  className?: string;
}

/**
 * Accessible data table: caption, `scope` on headers, tabular numbers, horizontal scroll on narrow screens
 * (the scroll region is focusable so keyboard users can scroll it).
 */
export function DataTable<Row>({
  caption,
  captionHidden = false,
  columns,
  rows,
  rowKey,
  empty,
  footnote,
  wrap = false,
  className,
}: DataTableProps<Row>) {
  return (
    <div className={[styles.wrapper, className].filter(Boolean).join(" ")}>
      <div
        className={styles.scroll}
        tabIndex={0}
        role="region"
        aria-label={typeof caption === "string" ? caption : undefined}
      >
        <table className={wrap ? `${styles.table} ${styles.wrap}` : styles.table}>
          <caption className={captionHidden ? "visually-hidden" : styles.caption}>
            {caption}
          </caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={c.numeric ? styles.num : undefined}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && empty ? (
              <tr>
                <td colSpan={columns.length} className={styles.empty}>
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={rowKey(row, i)}>
                  {columns.map((c) =>
                    c.rowHeader ? (
                      <th key={c.key} scope="row" className={c.numeric ? styles.num : undefined}>
                        {c.cell(row)}
                      </th>
                    ) : (
                      <td key={c.key} className={c.numeric ? styles.num : undefined}>
                        {c.cell(row)}
                      </td>
                    ),
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {footnote ? <p className={styles.footnote}>{footnote}</p> : null}
    </div>
  );
}

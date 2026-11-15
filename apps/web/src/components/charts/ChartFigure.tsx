import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { ChartDataDetails } from "@/components/ui/ChartDataDetails";
import type { DataTableColumn } from "@/components/ui/DataTable";
import { SectionHeader } from "@/components/ui/SectionHeader";
import styles from "./Chart.module.css";

/** Pre-formatted table: first column is the row header, the rest are numeric. */
interface FigureTable {
  caption: string;
  columns: string[];
  rows: string[][];
}

export const tableColumns = (columns: string[]): DataTableColumn<string[]>[] =>
  columns.map((header, i) => ({
    key: `c${i}`,
    header,
    cell: (row) => row[i],
    numeric: i > 0,
    rowHeader: i === 0,
  }));

interface Props {
  id: string;
  title: string;
  description?: ReactNode;
  /** Source line under the chart, e.g. "MIVAU · Valor tasado de la vivienda". */
  source?: string;
  /** Accessible data table rendered in the kit's ChartDataDetails (memoir §16). */
  table: FigureTable;
  children: ReactNode;
}

/** Chart section: kit SectionHeader, chart, source and the collapsible data table with the same numbers. */
export async function ChartFigure({ id, title, description, source, table, children }: Props) {
  const t = await getTranslations("charts");
  const headingId = `${id}-title`;
  return (
    <section className={styles.figure} aria-labelledby={headingId} id={id}>
      <SectionHeader id={headingId} title={title} description={description} level={2} />
      {children}
      {source && (
        <p className={styles.source}>
          {t("source")}: {source}
        </p>
      )}
      <ChartDataDetails
        caption={table.caption}
        columns={tableColumns(table.columns)}
        rows={table.rows}
        rowKey={(row, i) => `${row[0]}-${i}`}
      />
    </section>
  );
}

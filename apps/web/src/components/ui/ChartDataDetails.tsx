import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { DataTable, type DataTableProps } from "./DataTable";
import styles from "./ChartDataDetails.module.css";

export interface ChartDataDetailsProps<Row> extends Omit<DataTableProps<Row>, "captionHidden"> {
  /** Summary text of the disclosure. Defaults to "Ver los datos del gráfico en una tabla". */
  summary?: ReactNode;
  /** Open by default (e.g. when the chart failed to render). */
  open?: boolean;
}

/**
 * Accessible alternative for every chart (memoir §16): a native `<details>` disclosure containing the
 * chart's data as a `DataTable`. Place it directly under the chart.
 */
export function ChartDataDetails<Row>({
  summary,
  open,
  className,
  ...table
}: ChartDataDetailsProps<Row>) {
  const t = useTranslations("ui");
  return (
    <details className={[styles.details, className].filter(Boolean).join(" ")} open={open}>
      <summary className={styles.summary}>{summary ?? t("chartData")}</summary>
      <div className={styles.body}>
        <DataTable {...table} />
      </div>
    </details>
  );
}

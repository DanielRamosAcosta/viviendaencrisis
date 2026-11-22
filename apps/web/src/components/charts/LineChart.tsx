"use client";

import { useTranslations } from "next-intl";
import {
  CartesianGrid,
  Line,
  LineChart as RLineChart,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Unit } from "@viviendaencrisis/shared";
import { formatAxisTick, formatUnitValue } from "@/lib/charts/format";
import { CHART_COLORS, seriesStyle, type SeriesStyle } from "@/lib/charts/styles";
import type { ChartRow } from "@/lib/charts/transforms";
import { ChartLegend } from "./ChartLegend";
import { MarkerShape } from "./MarkerShape";
import styles from "./Chart.module.css";

interface LineSeries {
  key: string;
  name: string;
  /** Fixed style; defaults to the palette entry for its position. */
  style?: SeriesStyle;
}

interface Props {
  rows: ChartRow[];
  series: LineSeries[];
  unit: Unit | "pct";
  /** Summary of the key trend, read by screen readers instead of the SVG. */
  ariaLabel: string;
  /** Optional horizontal reference (e.g. 100 for base-100 charts). */
  reference?: { value: number; label: string };
}

interface TooltipEntry {
  dataKey?: string | number;
  value?: number | string | null;
}

/** Multi-zone line chart (Recharts). Data arrives ready from a server component. */
export function LineChart({ rows, series, unit, ariaLabel, reference }: Props) {
  const t = useTranslations("charts");
  const suffix = t(`units.${unit}`);
  const markerStep = Math.max(1, Math.ceil(rows.length / 12));
  const names = new Map(series.map((s) => [s.key, s.name]));
  const styled = series.map((s, i) => ({ ...s, style: s.style ?? seriesStyle(i) }));

  return (
    <div className={styles.chartArea}>
      <div role="img" aria-label={ariaLabel} className={styles.svgWrap}>
        <RLineChart
          responsive
          data={rows}
          style={{ width: "100%", height: "100%" }}
          margin={{ top: 12, right: 16, bottom: 4, left: 4 }}
          accessibilityLayer={false}
        >
          <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: CHART_COLORS.axis }}
            minTickGap={24}
          />
          <YAxis
            tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={formatAxisTick}
            width={56}
            domain={["auto", "auto"]}
          />
          {reference && (
            <ReferenceLine
              y={reference.value}
              stroke={CHART_COLORS.axis}
              strokeDasharray="4 4"
              label={{
                value: reference.label,
                position: "insideBottomLeft",
                fill: CHART_COLORS.axis,
                fontSize: 12,
              }}
            />
          )}
          <Tooltip
            cursor={{ stroke: CHART_COLORS.axis, strokeWidth: 1 }}
            isAnimationActive={false}
            content={({ active, label, payload }) =>
              active && payload.length ? (
                <div className={styles.tooltip}>
                  <p className={styles.tooltipLabel}>{String(label)}</p>
                  <ul>
                    {(payload as readonly TooltipEntry[]).map((p) => (
                      <li key={String(p.dataKey)}>
                        <span>{names.get(String(p.dataKey))}</span>{" "}
                        <strong>
                          {formatUnitValue(typeof p.value === "number" ? p.value : null, unit)}{" "}
                          {suffix}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null
            }
          />
          {styled.map((s) => {
            const st = s.style;
            return (
              <Line
                key={s.key}
                type="linear"
                dataKey={s.key}
                name={s.name}
                stroke={st.color}
                strokeWidth={2.5}
                strokeDasharray={st.dash}
                connectNulls
                isAnimationActive={false}
                dot={(props: { cx?: number; cy?: number; index?: number; value?: unknown }) => {
                  const { cx, cy, index = 0, value } = props;
                  const show =
                    cx != null &&
                    cy != null &&
                    value != null &&
                    (index % markerStep === 0 || index === rows.length - 1);
                  return show ? (
                    <MarkerShape
                      key={`${s.key}-${index}`}
                      marker={st.marker}
                      cx={cx}
                      cy={cy}
                      color={st.color}
                    />
                  ) : (
                    <g key={`${s.key}-${index}`} />
                  );
                }}
                activeDot={{ r: 5, stroke: CHART_COLORS.black, strokeWidth: 1, fill: st.color }}
              />
            );
          })}
        </RLineChart>
      </div>
      <ChartLegend items={styled} />
    </div>
  );
}

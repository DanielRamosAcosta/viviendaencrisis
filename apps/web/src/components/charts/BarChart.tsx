"use client";

import { useTranslations } from "next-intl";
import {
  Bar,
  BarChart as RBarChart,
  CartesianGrid,
  LabelList,
  Rectangle,
  type RectangleProps,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Unit } from "@viviendaencrisis/shared";
import { formatAxisTick, formatUnitValue } from "@/lib/charts/format";
import { CHART_COLORS } from "@/lib/charts/styles";
import styles from "./Chart.module.css";

export interface BarDatum {
  key: string;
  name: string;
  value: number;
  /** Emphasized bar (red); the rest are black. Pair with a label/threshold so color is not the only cue. */
  highlight?: boolean;
}

interface Props {
  data: BarDatum[];
  unit: Unit | "pct" | "years";
  ariaLabel: string;
  /** Vertical reference line, e.g. the 30 % rent-burden threshold. */
  threshold?: { value: number; label: string };
}

const ROW_HEIGHT = 30;

/** Horizontal bar chart with value labels at the end of each bar (ranked lists, latest values). */
export function BarChart({ data, unit, ariaLabel, threshold }: Props) {
  const t = useTranslations("charts");
  const suffix = t(`units.${unit}`);
  const height = data.length * ROW_HEIGHT + 48;

  return (
    <div role="img" aria-label={ariaLabel} className={styles.barWrap} style={{ height }}>
      <RBarChart
        responsive
        layout="vertical"
        data={data}
        style={{ width: "100%", height: "100%" }}
        margin={{ top: 20, right: 72, bottom: 4, left: 4 }}
        barCategoryGap={6}
        accessibilityLayer={false}
      >
        <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
        <XAxis
          type="number"
          domain={[0, "auto"]}
          tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
          tickFormatter={formatAxisTick}
          tickLine={false}
          axisLine={{ stroke: CHART_COLORS.axis }}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={136}
          interval={0}
          tick={{ fill: CHART_COLORS.black, fontSize: 12 }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          cursor={{ fill: "rgba(26, 26, 26, 0.06)" }}
          isAnimationActive={false}
          content={({ active, payload }) => {
            const d = active ? (payload[0]?.payload as BarDatum | undefined) : undefined;
            return d ? (
              <div className={styles.tooltip}>
                <p className={styles.tooltipLabel}>{d.name}</p>
                <strong>
                  {formatUnitValue(d.value, unit)} {suffix}
                </strong>
              </div>
            ) : null;
          }}
        />
        <Bar
          dataKey="value"
          isAnimationActive={false}
          shape={(props: RectangleProps & { payload?: BarDatum }) => (
            <Rectangle
              {...props}
              fill={props.payload?.highlight ? CHART_COLORS.red : CHART_COLORS.black}
            />
          )}
        >
          <LabelList
            dataKey="value"
            position="right"
            fill={CHART_COLORS.black}
            fontSize={12}
            formatter={(v: unknown) => (typeof v === "number" ? formatUnitValue(v, unit) : "")}
          />
        </Bar>
        {threshold && (
          <ReferenceLine
            x={threshold.value}
            ifOverflow="extendDomain"
            stroke={CHART_COLORS.red}
            strokeWidth={2}
            strokeDasharray="6 3"
            label={{
              value: threshold.label,
              position: "top",
              fill: CHART_COLORS.red,
              fontSize: 12,
              fontWeight: 700,
            }}
          />
        )}
      </RBarChart>
    </div>
  );
}

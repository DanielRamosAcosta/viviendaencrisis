/**
 * Series styles for multi-zone charts. SVG presentation attributes need literal colors, so these
 * mirror the tokens in globals.css (--color-red, --color-black, --color-gray). Every series also has
 * its own dash pattern and marker so color is never the only encoding (WCAG 1.4.1).
 */
export const CHART_COLORS = {
  red: "#cc0000",
  black: "#1a1a1a",
  gray: "#3d3d3d",
  grid: "#c9b896",
  axis: "#3d3d3d",
  muted: "#8a8378",
} as const;

export type Marker = "circle" | "square" | "triangle" | "diamond" | "cross";

export interface SeriesStyle {
  color: string;
  dash: string | undefined;
  marker: Marker;
}

const SERIES_STYLES: readonly SeriesStyle[] = [
  { color: CHART_COLORS.red, dash: undefined, marker: "circle" },
  { color: CHART_COLORS.black, dash: undefined, marker: "square" },
  { color: CHART_COLORS.red, dash: "7 4", marker: "triangle" },
  { color: CHART_COLORS.black, dash: "7 4", marker: "diamond" },
  { color: CHART_COLORS.gray, dash: "2 3", marker: "cross" },
];

export const seriesStyle = (index: number): SeriesStyle =>
  SERIES_STYLES[index % SERIES_STYLES.length];

/** Fixed styles of the affordability indices, identical in every zone panel (rent, income, sale). */
export const INDEX_STYLES = {
  rent: { color: CHART_COLORS.red, dash: undefined, marker: "circle" },
  income: { color: CHART_COLORS.black, dash: "7 4", marker: "square" },
  sale: { color: CHART_COLORS.gray, dash: "2 3", marker: "cross" },
} as const satisfies Record<string, SeriesStyle>;

import type { SeriesStyle } from "@/lib/charts/styles";
import { MarkerShape } from "./MarkerShape";
import styles from "./Chart.module.css";

/** HTML legend: line sample (color + dash) and marker per series, same order as the chart. */
export function ChartLegend({ items }: { items: { name: string; style: SeriesStyle }[] }) {
  if (items.length < 2) return null;
  return (
    <ul className={styles.legend} aria-hidden="true">
      {items.map(({ name, style: st }) => {
        return (
          <li key={name}>
            <svg width="32" height="12" viewBox="0 0 32 12" focusable="false">
              <line
                x1="0"
                y1="6"
                x2="32"
                y2="6"
                stroke={st.color}
                strokeWidth="2.5"
                strokeDasharray={st.dash}
              />
              <MarkerShape marker={st.marker} cx={16} cy={6} r={3.5} color={st.color} />
            </svg>
            {name}
          </li>
        );
      })}
    </ul>
  );
}

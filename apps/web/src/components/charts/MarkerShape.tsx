import type { Marker } from "@/lib/charts/styles";

interface Props {
  marker: Marker;
  cx: number;
  cy: number;
  r?: number;
  color: string;
}

/** Small geometric marker (SVG) so each series is distinguishable without color. */
export function MarkerShape({ marker, cx, cy, r = 4, color }: Props) {
  switch (marker) {
    case "square":
      return <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} fill={color} />;
    case "triangle":
      return (
        <path
          d={`M${cx},${cy - r - 1} L${cx + r + 1},${cy + r} L${cx - r - 1},${cy + r} Z`}
          fill={color}
        />
      );
    case "diamond":
      return (
        <path
          d={`M${cx},${cy - r - 1} L${cx + r + 1},${cy} L${cx},${cy + r + 1} L${cx - r - 1},${cy} Z`}
          fill={color}
        />
      );
    case "cross":
      return (
        <path
          d={`M${cx - r},${cy - r} L${cx + r},${cy + r} M${cx + r},${cy - r} L${cx - r},${cy + r}`}
          stroke={color}
          strokeWidth={2.5}
        />
      );
    default:
      return <circle cx={cx} cy={cy} r={r} fill={color} />;
  }
}

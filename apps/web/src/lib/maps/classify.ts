/** Number of colour classes of the choropleth (tokens `--scale-0` … `--scale-4`). */
const CLASS_COUNT = 5;

/** A class interval [min, max] (inclusive on both ends for display; lookup uses upper bounds). */
export interface ClassRange {
  min: number;
  max: number;
}

const quantile = (sorted: number[], p: number): number => {
  const i = (sorted.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
};

/**
 * Quantile classification: each class holds roughly the same number of zones, which keeps a skewed
 * price distribution (Madrid, Baleares…) from flattening the rest of the map into one colour.
 * Returns up to `classes` ranges; fewer when there are not enough distinct values. Non-finite values are ignored.
 */
export function quantileBreaks(values: readonly number[], classes = CLASS_COUNT): ClassRange[] {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  const distinct = new Set(sorted).size;
  const n = Math.max(1, Math.min(classes, distinct));
  const bounds = [sorted[0]];
  for (let k = 1; k < n; k++) bounds.push(quantile(sorted, k / n));
  bounds.push(sorted[sorted.length - 1]);
  const unique = bounds.filter((b, i) => i === 0 || b > bounds[i - 1]);
  if (unique.length === 1) return [{ min: unique[0], max: unique[0] }];
  return unique.slice(1).map((max, i) => ({ min: unique[i], max }));
}

/** Index of the class a value falls into, or -1 for missing values. Values outside the range are clamped. */
export function classIndex(
  value: number | null | undefined,
  ranges: readonly ClassRange[],
): number {
  if (value == null || !Number.isFinite(value) || ranges.length === 0) return -1;
  for (let i = 0; i < ranges.length; i++) if (value <= ranges[i].max) return i;
  return ranges.length - 1;
}

/**
 * Maps a class index to a colour step so that fewer than 5 classes still span cream → red
 * (e.g. 2 classes use scale-0 and scale-4).
 */
export function scaleStep(index: number, classCount: number): number {
  if (index < 0) return -1;
  if (classCount <= 1) return CLASS_COUNT - 1;
  return Math.round((index * (CLASS_COUNT - 1)) / (classCount - 1));
}

import { Picture } from "@/components/ui/Picture";
import { fragments, type FragmentInk, type FragmentName } from "./fragments";
import styles from "./Collage.module.css";

const OVERLAP = 14; // px each copy tucks under the next (see .copy)

export interface FragmentRepeatProps {
  fragment: FragmentName;
  /** `duo` (red + black) on paper, `ink` (black only) over the red blocks. */
  ink?: FragmentInk;
  /** Rendered height of each copy, in px (the width follows the cut-out's aspect ratio). */
  height: number;
  /** Length of the row to fill, in px; the number of copies follows from it. */
  span: number;
  className?: string;
}

/**
 * The same cut-out fragment repeated in a rhythmic row, each copy slightly rotated and offset
 * (constructivist photomontage). The file is fetched once however many copies there are.
 * Decorative: hidden from assistive tech, lazy, explicit dimensions (no layout shift).
 */
export function FragmentRepeat({
  fragment,
  ink = "duo",
  height,
  span,
  className,
}: FragmentRepeatProps) {
  const src = fragments[fragment][ink];
  const width = Math.round((src.width / src.height) * height);
  const count = Math.ceil(span / (width - OVERLAP));
  return (
    <div className={`${styles.repeat} ${className ?? ""}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <Picture
          key={i}
          src={src}
          alt=""
          width={width}
          height={height}
          sizes={`${width}px`}
          className={styles.copy}
        />
      ))}
    </div>
  );
}

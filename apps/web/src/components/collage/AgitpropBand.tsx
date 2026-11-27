import type { FragmentName } from "./fragments";
import { FragmentRepeat } from "./FragmentRepeat";
import styles from "./Collage.module.css";

export interface AgitpropBandProps {
  /** Slogan set in the huge display type, on a solid sheet. */
  slogan: string;
  fragment: FragmentName;
  /** Mirror the composition (black block from the right). */
  flip?: boolean;
}

/** Section separator: diagonal red/black blocks, a repeated photomontage fragment, a slogan sheet. */
export function AgitpropBand({ slogan, fragment, flip = false }: AgitpropBandProps) {
  return (
    <div className={`${styles.band} ${flip ? styles.flip : ""}`}>
      <span className={`${styles.blockRed} print-rough`} aria-hidden="true" />
      <span className={styles.blockBlack} aria-hidden="true" />
      <FragmentRepeat
        fragment={fragment}
        ink="ink"
        height={170}
        span={2000}
        className={styles.bandRow}
      />
      <p className={styles.slogan} data-impeccable-ignore="hard-offset-shadow">
        <span>{slogan}</span>
      </p>
    </div>
  );
}

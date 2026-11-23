import { MapControlsPlaceholder } from "./MapExplorer";
import styles from "./MapExplorer.module.css";

/** Static shell matching MapExplorer's box sizes, so streaming in the explorer causes no layout shift. */
export function MapExplorerSkeleton() {
  return (
    <div className={styles.explorer}>
      <MapControlsPlaceholder />
      <div aria-hidden="true" className={styles.crumbs} style={{ minHeight: "1.6rem" }} />
      <div aria-hidden="true" className={styles.layout}>
        <div className={styles.mapCol}>
          <div className={styles.mapBox} />
        </div>
        <div className={styles.side} />
      </div>
    </div>
  );
}

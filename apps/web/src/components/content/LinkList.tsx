import Link from "next/link";
import styles from "./LinkList.module.css";

export interface LinkListItem {
  href: string;
  title: string;
  description: string;
}

/** Ruled index of links (hub pages). Each row is one large link; the arrow is decorative. */
export function LinkList({
  items,
  label,
  compact = false,
}: {
  items: LinkListItem[];
  label?: string;
  /** Smaller rows, e.g. next to a featured block on the landing. */
  compact?: boolean;
}) {
  return (
    <ul className={compact ? `${styles.list} ${styles.compact}` : styles.list} aria-label={label}>
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className={styles.row}>
            <span>
              <span className={styles.title}>{item.title}</span>
              <span className={styles.description}>{item.description}</span>
            </span>
            <svg
              className={styles.arrow}
              viewBox="0 0 24 24"
              width="32"
              height="32"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M3 12h15M12 5l7 7-7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="square"
              />
            </svg>
          </Link>
        </li>
      ))}
    </ul>
  );
}

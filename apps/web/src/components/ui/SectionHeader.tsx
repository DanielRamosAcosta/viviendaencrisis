import type { ReactNode } from "react";
import styles from "./SectionHeader.module.css";

export interface SectionHeaderProps {
  /** Heading text. Becomes the section's accessible name via `id`. */
  title: ReactNode;
  /** id for the heading, so the parent `<section aria-labelledby>` can reference it. */
  id?: string;
  level?: 2 | 3;
  /** One or two sentences under the heading. */
  description?: ReactNode;
  /** Right-aligned slot (e.g. a link to the full tool). */
  action?: ReactNode;
  /** `ink` for headers placed on black bands. */
  tone?: "paper" | "ink";
  className?: string;
}

/** Agitprop section heading: condensed uppercase title struck through by a thick red bar with a diagonal cut. */
export function SectionHeader({
  title,
  id,
  level = 2,
  description,
  action,
  tone = "paper",
  className,
}: SectionHeaderProps) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className={[styles.header, styles[tone], className].filter(Boolean).join(" ")}>
      <div className={styles.text}>
        <Heading id={id} className={level === 2 ? styles.h2 : styles.h3}>
          <span className={styles.bar} aria-hidden="true" />
          {title}
        </Heading>
        {description ? <p className={styles.description}>{description}</p> : null}
      </div>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}

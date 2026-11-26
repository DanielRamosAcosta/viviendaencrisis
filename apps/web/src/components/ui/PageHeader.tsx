import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import styles from "./PageHeader.module.css";

export interface PageHeaderProps {
  /** The page's single `<h1>`. */
  title: ReactNode;
  /** Lead paragraph under the title. */
  lead?: ReactNode;
  /** Trail without "Inicio" (added automatically) and including the current page last. */
  breadcrumbs?: Crumb[];
  /** Extra content under the lead (actions, filters, meta). */
  children?: ReactNode;
}

/** Top of every inner page: breadcrumbs, uppercase h1 with a red diagonal wedge, lead paragraph. */
export function PageHeader({ title, lead, breadcrumbs, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <Breadcrumbs items={breadcrumbs} className={styles.crumbs} />
        ) : null}
        <h1 className={styles.title}>{title}</h1>
        {lead ? <p className={styles.lead}>{lead}</p> : null}
        {children ? <div className={styles.extra}>{children}</div> : null}
      </div>
      <span className={`${styles.wedge} print-rough`} aria-hidden="true" />
    </header>
  );
}

import Link from "next/link";
import { useTranslations } from "next-intl";
import styles from "./Breadcrumbs.module.css";

export interface Crumb {
  label: string;
  /** Omit for the current page (last crumb). */
  href?: string;
}

/** Breadcrumb trail. "Inicio" is prepended automatically; the last item is the current page. */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const t = useTranslations("ui");
  const all: Crumb[] = [{ label: t("home"), href: "/" }, ...items];
  return (
    <nav
      aria-label={t("breadcrumbsLabel")}
      className={[styles.nav, className].filter(Boolean).join(" ")}
    >
      <ol className={styles.list}>
        {all.map((c, i) => {
          const current = i === all.length - 1;
          return (
            <li key={`${c.label}-${i}`} className={styles.item}>
              {current || !c.href ? (
                <span aria-current={current ? "page" : undefined}>{c.label}</span>
              ) : (
                <Link href={c.href}>{c.label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

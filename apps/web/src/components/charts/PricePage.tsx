import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui/PageHeader";
import styles from "./PricePage.module.css";

interface Props {
  /** nav.* key of the current page, used for the breadcrumb. */
  navKey: "pricesEvolution" | "pricesCompare" | "pricesAffordability" | "pricesRanking";
  title: string;
  intro: ReactNode;
  children: ReactNode;
}

/** Common frame for the price pages: kit PageHeader (breadcrumbs, h1, lead) and a content column. */
export async function PricePage({ navKey, title, intro, children }: Props) {
  const t = await getTranslations("nav");
  return (
    <>
      <PageHeader
        title={title}
        lead={intro}
        breadcrumbs={[{ label: t("prices"), href: "/prices" }, { label: t(navKey) }]}
      />
      <div className={`container ${styles.page}`}>{children}</div>
    </>
  );
}

export function StatGrid({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className={styles.statGrid} aria-label={label}>
      {children}
    </section>
  );
}

/** Prose block (methodology notes, formulas). */
export function Note({ children }: { children: ReactNode }) {
  return <div className={`prose ${styles.note}`}>{children}</div>;
}

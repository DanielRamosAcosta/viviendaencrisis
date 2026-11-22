import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LinkList } from "@/components/content/LinkList";
import { SectionHeader } from "@/components/ui/SectionHeader";
import styles from "./Landing.module.css";

const FEATURED = { key: "map", href: "/prices/map" } as const;
const TOOLS = [
  { key: "evolution", href: "/prices/evolution" },
  { key: "compare", href: "/prices/compare" },
  { key: "affordability", href: "/prices/affordability" },
  { key: "ranking", href: "/prices/ranking" },
  { key: "explorer", href: "/data/explorer" },
  { key: "download", href: "/data/download" },
] as const;

function Arrow() {
  return (
    <svg
      className={styles.featuredArrow}
      viewBox="0 0 24 24"
      width="28"
      height="28"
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
  );
}

/** Editorial index of the tools: one featured block (map) plus a ruled list. Whole rows are links. */
export async function ToolsSection() {
  const t = await getTranslations("landing.tools");
  return (
    <section className={`container ${styles.section}`} aria-labelledby="tools-title">
      <SectionHeader id="tools-title" title={t("title")} description={t("description")} />
      <div className={`${styles.tools} ${styles.reveal}`}>
        <Link href={FEATURED.href} className={styles.featured}>
          <span className={styles.featuredMap} aria-hidden="true" />
          <span className={styles.featuredText}>
            <span className={styles.featuredTitle}>{t(`${FEATURED.key}.title`)}</span>
            <span className={styles.featuredDesc}>{t(`${FEATURED.key}.description`)}</span>
          </span>
          <Arrow />
        </Link>
        <LinkList
          compact
          items={TOOLS.map((tool) => ({
            href: tool.href,
            title: t(`${tool.key}.title`),
            description: t(`${tool.key}.description`),
          }))}
        />
      </div>
    </section>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Notice } from "@/components/ui/Notice";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { CountUp } from "@/components/ui/CountUp";
import { getLandingStats } from "./landingStats";
import { getPeriodFormatter } from "./period";
import styles from "./Landing.module.css";

export async function StatsSection() {
  const t = await getTranslations("landing.stats");
  return (
    <section className={`container ${styles.section}`} aria-labelledby="stats-title">
      <SectionHeader
        id="stats-title"
        title={t("title")}
        description={t("description")}
        action={<Link href="/data/methodology">{t("howCalculated")}</Link>}
      />
      <Suspense fallback={<StatsGridSkeleton />}>
        <StatsGrid />
      </Suspense>
    </section>
  );
}

function StatsGridSkeleton() {
  return (
    <div className={styles.statsGrid}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={styles.statSkeleton}>
          <Skeleton height="3.5rem" width="70%" announce={i === 0} />
          <Skeleton lines={2} height="0.9rem" />
        </div>
      ))}
    </div>
  );
}

async function StatsGrid() {
  const [t, stats, period] = await Promise.all([
    getTranslations("landing.stats"),
    getLandingStats(),
    getPeriodFormatter(),
  ]);
  const { sale, hpi, rentTop, affordabilityEs } = stats;
  // Messages hold the unit around `{value}`; split them so only the number counts up.
  const counted = (key: string, to: number, decimals = 0) => {
    const [prefix = "", suffix = ""] = t(key, { value: "\u0000" }).split("\u0000");
    return <CountUp to={to} decimals={decimals} prefix={prefix} suffix={suffix} />;
  };

  if (!sale && !hpi && !rentTop && !affordabilityEs) {
    return (
      <Notice tone="warning" title={t("unavailable")}>
        <p>
          <Link href="/prices">{t("unavailableHint")}</Link>
        </p>
      </Notice>
    );
  }

  return (
    <div className={`${styles.statsGrid} ${styles.reveal}`}>
      {sale ? (
        <StatCard
          tone="ink"
          className={styles.statLead}
          label={t("saleLabel")}
          value={counted("saleValue", sale.value)}
          trendPct={sale.yoyPct}
          trendContext={t("saleContext")}
          footnote={t("saleFootnote", { period: period(sale.year, sale.period) })}
        />
      ) : null}
      {hpi ? (
        <StatCard
          label={t("hpiLabel")}
          value={counted("hpiValue", Math.round(hpi.value - 100))}
          trendPct={hpi.yoyPct}
          trendContext={t("hpiContext")}
          footnote={t("hpiFootnote", { period: period(hpi.year, hpi.period) })}
        />
      ) : null}
      {rentTop ? (
        <StatCard
          label={t("rentLabel", { zone: rentTop.name })}
          value={counted("rentValue", Math.round(rentTop.value))}
          trendPct={rentTop.yoyPct}
          trendContext={t("rentContext")}
          footnote={t("rentFootnote", { year: rentTop.year })}
        />
      ) : null}
      {affordabilityEs?.saleEffortYears != null ? (
        <StatCard
          label={t("effortLabel")}
          value={counted("effortValue", affordabilityEs.saleEffortYears, 1)}
          footnote={t("effortFootnote", { year: affordabilityEs.year })}
        />
      ) : null}
    </div>
  );
}

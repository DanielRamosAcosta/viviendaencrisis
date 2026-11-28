import type { Metadata } from "next";
import { Suspense } from "react";
import { getFormatter, getTranslations } from "next-intl/server";
import { AdminStats, API_ROUTES } from "@viviendaencrisis/shared";
import { requireAdmin } from "@/lib/auth/admin";
import { serverApi } from "@/lib/auth/session";
import { AdminSkeleton, Forbidden, LoadError } from "@/components/admin/AdminFeedback";
import { AdminSubnav } from "@/components/admin/AdminSubnav";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import ui from "@/components/auth/ui.module.css";
import styles from "@/components/admin/admin.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("metaTitle") };
}

export default async function AdminPage() {
  const t = await getTranslations("admin");
  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")}>
        <AdminSubnav />
      </PageHeader>
      <div className={`container ${ui.page}`}>
        <Suspense fallback={<AdminSkeleton />}>
          <Dashboard />
        </Suspense>
      </div>
    </>
  );
}

async function Dashboard() {
  if (!(await requireAdmin("/admin"))) return <Forbidden />;
  let stats: AdminStats;
  try {
    stats = await serverApi(API_ROUTES.adminStats, AdminStats);
  } catch {
    return <LoadError retryHref="/admin" />;
  }
  const t = await getTranslations("admin.stats");
  const format = await getFormatter();
  const n = (v: number) => format.number(v);

  return (
    <>
      <section className={styles.statGroup} aria-labelledby="stats-users">
        <h2 id="stats-users" className={ui.panelTitle}>
          {t("usersTitle")}
        </h2>
        <div className={styles.stats}>
          <StatCard label={t("total")} value={n(stats.users.total)} />
          <StatCard label={t("admins")} value={n(stats.users.admins)} />
          <StatCard label={t("banned")} value={n(stats.users.banned)} />
          <StatCard label={t("last7d")} value={n(stats.users.last7d)} />
        </div>
      </section>
      <section className={styles.statGroup} aria-labelledby="stats-data">
        <h2 id="stats-data" className={ui.panelTitle}>
          {t("dataTitle")}
        </h2>
        <div className={styles.stats}>
          <StatCard label={t("zones")} value={n(stats.data.zones)} />
          <StatCard label={t("observations")} value={n(stats.data.observations)} />
          <StatCard
            tone="ink"
            label={t("lastLoad")}
            value={
              stats.data.lastLoadAt
                ? format.dateTime(new Date(stats.data.lastLoadAt), { dateStyle: "medium" })
                : t("never")
            }
            footnote={
              stats.data.lastLoadAt
                ? format.dateTime(new Date(stats.data.lastLoadAt), { timeStyle: "short" })
                : undefined
            }
          />
        </div>
      </section>
      <Button href="/admin/users" arrow>
        {t("manageUsers")}
      </Button>
    </>
  );
}

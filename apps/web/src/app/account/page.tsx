import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { requireSession } from "@/lib/auth/session";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { DeleteAccount } from "@/components/auth/DeleteAccount";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tag } from "@/components/ui/Tag";
import ui from "@/components/auth/ui.module.css";
import styles from "./account.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account");
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function AccountPage() {
  const t = await getTranslations("account");
  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")} />
      <div className={`container ${ui.page}`}>
        <Suspense
          fallback={
            <div className={styles.grid}>
              <Card>
                <Skeleton lines={4} height="1.5rem" announce />
              </Card>
              <Card>
                <Skeleton lines={4} height="1.5rem" />
              </Card>
            </div>
          }
        >
          <AccountContent />
        </Suspense>
      </div>
    </>
  );
}

async function AccountContent() {
  const { user, expiresAt } = await requireSession("/account");
  const t = await getTranslations("account");
  const format = await getFormatter();
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "long" });

  return (
    <div className={styles.grid}>
      <ProfileForm initialName={user.name} />

      <Card as="section" aria-labelledby="session-title">
        <h2 id="session-title" className={ui.panelTitle}>
          {t("session.title")}
        </h2>
        <dl className={styles.dl}>
          <dt>{t("session.email")}</dt>
          <dd className={styles.mono}>{user.email}</dd>
          <dt>{t("session.role")}</dt>
          <dd>
            <Tag tone={user.role === "admin" ? "ink" : "outline"}>
              {t(`session.roles.${user.role}`)}
            </Tag>
          </dd>
          <dt>{t("session.memberSince")}</dt>
          <dd>{date(user.createdAt)}</dd>
          <dt>{t("session.expires")}</dt>
          <dd>{date(expiresAt)}</dd>
        </dl>
        <div className={ui.actions}>
          <SignOutButton />
          {user.role === "admin" ? <Link href="/admin">{t("session.adminLink")}</Link> : null}
        </div>
      </Card>

      <DeleteAccount email={user.email} />

      <p className={styles.privacy}>
        {t.rich("privacy", { link: (c) => <Link href="/privacy">{c}</Link> })}
      </p>
    </div>
  );
}

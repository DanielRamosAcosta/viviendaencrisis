import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/auth/LoginForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { magicLinkErrorKey } from "@/lib/auth/errors";
import { safeNextPath } from "@/lib/auth/next-path";
import { getSession } from "@/lib/auth/session";
import ui from "@/components/auth/ui.module.css";
import styles from "@/components/auth/LoginForm.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.login");
  return { title: t("metaTitle"), robots: { index: false } };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const t = await getTranslations("auth.login");
  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")} />
      <div className={`container ${ui.page}`}>
        <div className={styles.layout}>
          {/* The shell paints an inert copy of the form (same box) while the session is checked. */}
          <Suspense
            fallback={
              <div inert className={styles.placeholder}>
                <LoginForm next="/" />
              </div>
            }
          >
            <LoginContent searchParams={searchParams} />
          </Suspense>
          <aside className={styles.aside} aria-labelledby="login-aside-title">
            <h2 id="login-aside-title" className={styles.asideTitle}>
              {t("asideTitle")}
            </h2>
            <p>{t("firstTime")}</p>
            <p>{t("why")}</p>
          </aside>
        </div>
      </div>
    </>
  );
}

async function LoginContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next);
  const error = typeof sp.error === "string" ? sp.error : undefined;
  if (!error && (await getSession())) redirect(next);
  return <LoginForm next={next} linkError={magicLinkErrorKey(error)} />;
}

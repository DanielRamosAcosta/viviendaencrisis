import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { Skeleton } from "@/components/ui/Skeleton";
import ui from "@/components/auth/ui.module.css";

/** 403 view for signed-in users without the admin role. */
export async function Forbidden() {
  const t = await getTranslations("auth.forbidden");
  return (
    <Card className={ui.stack}>
      <h2 className={ui.panelTitle}>{t("title")}</h2>
      <p>{t("body")}</p>
      <Button href="/account" variant="secondary">
        {t("back")}
      </Button>
    </Card>
  );
}

/** API failure while loading admin data. */
export async function LoadError({ retryHref }: { retryHref: string }) {
  const t = await getTranslations("admin.errors");
  return (
    <div className={ui.stack}>
      <Notice tone="error" title={t("loadTitle")}>
        {t("loadBody")}
      </Notice>
      <a href={retryHref}>{t("retry")}</a>
    </div>
  );
}

export function AdminSkeleton() {
  return (
    <Card>
      <Skeleton lines={6} height="1.75rem" announce />
    </Card>
  );
}

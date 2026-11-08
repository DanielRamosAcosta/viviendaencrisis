import { getTranslations } from "next-intl/server";
import { Notice } from "./Notice";
import { PageHeader } from "./PageHeader";

/** Temporary placeholder for routes not implemented yet. Delete when the page is built. */
export async function PagePlaceholder({ page, owner }: { page: string; owner: string }) {
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t(`pages.${page}.title`)} />
      <section className="container" style={{ paddingBlock: "var(--space-12)" }}>
        <Notice tone="info">
          <p>{t("common.underConstruction", { owner })}</p>
        </Notice>
      </section>
    </>
  );
}

import { getTranslations } from "next-intl/server";

/** Temporary placeholder for routes not implemented yet. Delete when the page is built. */
export async function PagePlaceholder({ page, owner }: { page: string; owner: string }) {
  const t = await getTranslations();
  return (
    <section className="container" style={{ paddingBlock: "var(--space-12)" }}>
      <h1>{t(`pages.${page}.title`)}</h1>
      <p>{t("common.underConstruction", { owner })}</p>
    </section>
  );
}

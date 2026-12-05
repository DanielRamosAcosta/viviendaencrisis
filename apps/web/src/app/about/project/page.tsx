import type { Metadata } from "next";
import { Picture } from "@/components/ui/Picture";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import styles from "@/components/content/Content.module.css";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import proun from "../../../../public/images/lissitzky-proun-street.webp";

const REPO_URL = "https://github.com/DanielRamosAcosta/viviendaencrisis";

export async function generateMetadata(): Promise<Metadata> {
  const [p, t] = await Promise.all([
    getTranslations("pages.aboutProject"),
    getTranslations("content.project"),
  ]);
  return pageMetadata({
    title: p("title"),
    description: t("metaDescription"),
    path: "/about/project",
  });
}

export default async function Page() {
  const [p, t] = await Promise.all([getTranslations("pages"), getTranslations("content.project")]);
  const what = t.raw("what") as string[];
  const principles = t.raw("principles") as string[];
  return (
    <>
      <PageHeader
        title={p("aboutProject.title")}
        lead={t("lead")}
        breadcrumbs={[
          { label: p("about.title"), href: "/about" },
          { label: p("aboutProject.title") },
        ]}
      />
      <div className={`container ${styles.body}`}>
        <div className={styles.split}>
          <div>
            <section className={styles.section} aria-labelledby="why">
              <SectionHeader id="why" title={t("whyTitle")} />
              <div className="prose">
                <p>{t("why1")}</p>
                <p>{t("why2")}</p>
              </div>
            </section>
            <section className={styles.section} aria-labelledby="what">
              <SectionHeader id="what" title={t("whatTitle")} />
              <ul className={styles.checklist}>
                {what.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          </div>
          <figure className={styles.figure}>
            <Picture
              src={proun}
              alt={t("artAlt")}
              placeholder="blur"
              sizes="(min-width: 1024px) 480px, 100vw"
            />
            <figcaption>{t("artCaption")}</figcaption>
          </figure>
        </div>

        <section className={styles.section} aria-labelledby="principles">
          <SectionHeader id="principles" title={t("principlesTitle")} />
          <ul className={styles.checklist}>
            {principles.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className={styles.section} aria-labelledby="who">
          <SectionHeader id="who" title={t("whoTitle")} />
          <div className="prose">
            <p>{t("who")}</p>
            <h3>{t("stackTitle")}</h3>
            <p>{t("stack")}</p>
            <h3>{t("artTitle")}</h3>
            <p>{t("art")}</p>
          </div>
          <div className={styles.actions}>
            <Button href={REPO_URL} variant="secondary" arrow>
              {t("repo")}
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}

import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <section className="container" style={{ paddingBlock: "var(--space-12)" }}>
      <h1>{t("notFoundTitle")}</h1>
      <p>
        <Link href="/">{t("backHome")}</Link>
      </p>
    </section>
  );
}

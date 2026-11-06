import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PagePlaceholder } from "@/components/ui/PagePlaceholder";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.pricesEvolution");
  return { title: t("title") };
}

export default function Page() {
  return <PagePlaceholder page="pricesEvolution" owner="WEB-CHARTS" />;
}

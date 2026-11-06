import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PagePlaceholder } from "@/components/ui/PagePlaceholder";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.pricesAffordability");
  return { title: t("title") };
}

export default function Page() {
  return <PagePlaceholder page="pricesAffordability" owner="WEB-CHARTS" />;
}

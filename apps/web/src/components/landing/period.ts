import { getTranslations } from "next-intl/server";

/** Returns a formatter for observation periods: "2.º trimestre de 2026" (quarterly) or "2024" (annual, period 0). */
export async function getPeriodFormatter() {
  const t = await getTranslations("landing.period");
  return (year: number, period: number) =>
    period > 0 ? t("quarter", { quarter: period, year }) : t("year", { year });
}

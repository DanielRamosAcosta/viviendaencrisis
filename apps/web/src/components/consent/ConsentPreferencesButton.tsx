"use client";

import { useTranslations } from "next-intl";
import { reopenConsent } from "./consentStore";

/** Footer control to review the analytics consent choice. */
export function ConsentPreferencesButton({ className }: { className?: string }) {
  const t = useTranslations("consent");
  return (
    <button type="button" className={className} onClick={reopenConsent}>
      {t("preferences")}
    </button>
  );
}

import type { AbstractIntlMessages } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE } from "./config";

// shortcut: single static locale (keeps pages cacheable with cacheComponents); add cookie-based selection when `en` ships.
export default getRequestConfig(async () => {
  const locale = DEFAULT_LOCALE;
  return {
    locale,
    messages: (
      (await import(`../../messages/${locale}/index.ts`)) as { default: AbstractIntlMessages }
    ).default,
    timeZone: "Europe/Madrid",
  };
});

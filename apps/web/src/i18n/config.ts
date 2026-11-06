export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];
/** Spanish is the only published locale for now; `en` messages are kept in sync for later. */
export const DEFAULT_LOCALE: Locale = "es";

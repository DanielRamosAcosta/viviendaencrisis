/** Public origin of the web app, without trailing slash. */
export const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL ?? "https://viviendaencrisis.com").replace(/\/$/, "");

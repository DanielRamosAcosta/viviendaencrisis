import { createMiddleware } from "hono/factory";

/** Open data changes rarely (quarterly ETL): browsers cache 1 h, the CDN 1 day. Only 200s are cached. */
export const publicCache = createMiddleware(async (c, next) => {
  await next();
  if (c.res.status === 200) c.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
});

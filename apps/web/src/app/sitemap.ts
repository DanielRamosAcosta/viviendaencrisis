import type { MetadataRoute } from "next";
import { NAV_ITEMS } from "@/lib/nav";

import { siteUrl } from "@/lib/site";

/** Public, indexable routes. Account, admin and login are excluded (see robots.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const paths = [
    "/",
    ...NAV_ITEMS.flatMap((i) => [i.href, ...(i.children?.map((c) => c.href) ?? [])]),
    "/privacy",
  ];
  const priority = (path: string) => {
    if (path === "/") return 1;
    return path.split("/").length === 2 ? 0.8 : 0.6;
  };
  return paths.map((path) => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: path.startsWith("/prices") || path === "/" ? "weekly" : "monthly",
    priority: priority(path),
  }));
}

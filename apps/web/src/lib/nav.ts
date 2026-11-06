/** Primary navigation (sitemap v1.2 without the optional reports/reviews modules). `key` maps to `nav.*` messages. */
export interface NavItem {
  key: string;
  href: string;
  children?: { key: string; href: string }[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    key: "prices",
    href: "/prices",
    children: [
      { key: "pricesEvolution", href: "/prices/evolution" },
      { key: "pricesCompare", href: "/prices/compare" },
      { key: "pricesMap", href: "/prices/map" },
      { key: "pricesAffordability", href: "/prices/affordability" },
      { key: "pricesRanking", href: "/prices/ranking" },
    ],
  },
  {
    key: "data",
    href: "/data",
    children: [
      { key: "dataExplorer", href: "/data/explorer" },
      { key: "dataDownload", href: "/data/download" },
      { key: "dataMethodology", href: "/data/methodology" },
    ],
  },
  {
    key: "about",
    href: "/about",
    children: [
      { key: "aboutProject", href: "/about/project" },
      { key: "aboutFaq", href: "/about/faq" },
      { key: "aboutGlossary", href: "/about/glossary" },
    ],
  },
];

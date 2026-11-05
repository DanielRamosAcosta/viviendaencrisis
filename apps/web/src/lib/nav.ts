/** Primary navigation (sitemap v1.2, without optional reports/reviews modules). */
export interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Precios",
    href: "/precios",
    children: [
      { label: "Evolución temporal", href: "/precios/evolucion" },
      { label: "Comparar zonas", href: "/precios/comparar" },
      { label: "Precio por m² (mapa)", href: "/precios/metro-cuadrado" },
      { label: "Asequibilidad", href: "/precios/asequibilidad" },
      { label: "Ranking de zonas", href: "/precios/ranking" },
    ],
  },
  {
    label: "Datos",
    href: "/datos",
    children: [
      { label: "Explorador por municipio", href: "/datos/explorador" },
      { label: "Descargar datos", href: "/datos/descargar" },
      { label: "Fuentes y metodología", href: "/datos/metodologia" },
    ],
  },
  {
    label: "Info",
    href: "/info",
    children: [
      { label: "Qué es Vivienda en Crisis", href: "/info/que-es" },
      { label: "Preguntas frecuentes", href: "/info/faq" },
      { label: "Glosario", href: "/info/glosario" },
    ],
  },
];

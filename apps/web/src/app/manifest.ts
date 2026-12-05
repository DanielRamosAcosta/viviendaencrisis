import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} · Observatorio de datos abiertos sobre vivienda`,
    short_name: SITE_NAME,
    description:
      "Observatorio público de datos abiertos sobre el mercado de la vivienda en España: precios de alquiler y compraventa, comparativas y mapas.",
    start_url: "/",
    display: "standalone",
    lang: "es",
    background_color: "#faf7f0",
    theme_color: "#1a1a1a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

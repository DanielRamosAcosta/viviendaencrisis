---
id: VC-0083
title: Favicon con la marca del header y meta tags SEO y de redes sociales completos
status: In Review
assignee: []
created_date: '2026-12-05T21:28:21Z'
updated_date: '2026-12-05T21:31:21Z'
labels:
  - refined
dependencies: []
priority: high
type: enhancement
ordinal: 51000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cambiar el favicon por el logo del header (BrandMark): icono SVG, apple-touch-icon y manifest. Completar los metadatos de SEO: keywords, canonical por página, Open Graph y Twitter con título y descripción por página, autores, theme-color y datos estructurados JSON-LD.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El favicon y el apple-touch-icon reproducen el BrandMark del header
- [x] #2 Hay un web manifest con nombre, colores e iconos
- [x] #3 Cada página pública tiene og:title, og:description, og:url, twitter:* y canonical
- [x] #4 El layout define keywords, autores, creator, theme-color y formatDetection
- [x] #5 La home incluye datos estructurados JSON-LD (WebSite y Dataset u Organization)
- [x] #6 Pasan el typecheck, el lint y los tests
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Iconos generados desde el SVG del BrandMark: src/app/icon.svg, favicon.ico (16/32/48), apple-icon.png (180, sobre el negro del header) y public/icons (192, 512 y maskable). src/app/manifest.ts. Helper src/lib/seo.ts (pageMetadata + siteJsonLd), aplicado a las 16 páginas públicas: el openGraph de una página sustituye entero al del layout, así que se pasan explícitamente title, description, url e images. En el layout: keywords, authors, creator, publisher, robots/googleBot, formatDetection y viewport themeColor. JSON-LD en la home (WebSite, Organization, Dataset). Comprobado con next dev, sirviendo las etiquetas y los ficheros. Typecheck, lint y tests OK.
<!-- SECTION:NOTES:END -->

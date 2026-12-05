---
id: VC-0083
title: Favicon con la marca del header y meta tags SEO y de redes sociales completos
status: In Progress
assignee: []
created_date: '2026-12-05T21:28:21Z'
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
- [ ] #1 El favicon y el apple-touch-icon reproducen el BrandMark del header
- [ ] #2 Hay un web manifest con nombre, colores e iconos
- [ ] #3 Cada página pública tiene og:title, og:description, og:url, twitter:* y canonical
- [ ] #4 El layout define keywords, autores, creator, theme-color y formatDetection
- [ ] #5 La home incluye datos estructurados JSON-LD (WebSite y Dataset u Organization)
- [ ] #6 Pasan el typecheck, el lint y los tests
<!-- AC:END -->

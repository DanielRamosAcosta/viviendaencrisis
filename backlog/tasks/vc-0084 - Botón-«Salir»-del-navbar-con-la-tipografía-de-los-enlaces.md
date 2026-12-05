---
id: VC-0084
title: Botón «Salir» del navbar con la tipografía de los enlaces
status: In Review
assignee: []
created_date: '2026-12-05T21:31:59Z'
labels:
  - refined
dependencies: []
modified_files:
  - apps/web/src/components/auth/NavAccount.module.css
priority: medium
type: bug
ordinal: 52000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
El botón «Salir» (y su estado «Cerrando sesión…») usaba la fuente display (Russo One) en vez de la condensada (Oswald) de los enlaces del navbar (Precios, Datos, Info, Mi cuenta).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 «Salir» y «Cerrando sesión…» usan la misma fuente, el mismo tamaño, el mismo alto táctil (44 px) y la misma transición que los enlaces del navbar
<!-- AC:END -->

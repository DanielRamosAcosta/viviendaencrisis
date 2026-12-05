---
id: VC-0085
title: >-
  El mapa se rompe al volver a una ruta conservada (Activity) — Leaflet
  appendChild
status: In Progress
assignee: []
created_date: '2026-12-05T21:58:45Z'
labels:
  - refined
dependencies: []
priority: high
type: bug
ordinal: 53000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sentry VIVIENDAENCRISIS-WEB-1 («Map container is being reused by another instance») y VIVIENDAENCRISIS-WEB-2 («Cannot read properties of undefined (reading 'appendChild')»). Con cacheComponents, Next 16 conserva las rutas visitadas en <Activity>. Al volver (atrás, o al navegar de nuevo a /prices/map), React desconecta y vuelve a conectar los efectos sin desmontar. El MapContainer de react-leaflet 5 destruye el mapa en el cleanup, pero conserva la instancia en el contexto, así que las capas se añaden a un mapa muerto y se ve la pantalla de error. Reproducido en producción: /prices → tarjeta del mapa → Precios → atrás.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El mapa coroplético y el mapa de localización crean y destruyen la instancia de Leaflet en el mismo efecto, sin estado que sobreviva a una reconexión
- [ ] #2 Un test unitario simula la reconexión de efectos (Activity hidden → visible) y comprueba que no hay errores y que las capas están en un mapa vivo
- [ ] #3 Un test e2e recorre /prices → mapa → Precios → atrás y falla si hay pageerror
- [ ] #4 Pasan el typecheck, el lint y los tests
<!-- AC:END -->

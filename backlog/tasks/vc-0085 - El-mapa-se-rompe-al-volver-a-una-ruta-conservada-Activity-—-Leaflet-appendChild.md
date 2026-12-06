---
id: VC-0085
title: >-
  El mapa se rompe al volver a una ruta conservada (Activity) — Leaflet
  appendChild
status: Done
assignee: []
created_date: '2026-12-05T21:58:45Z'
updated_date: '2026-12-06T20:13:13Z'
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
- [x] #1 El mapa coroplético y el mapa de localización crean y destruyen la instancia de Leaflet en el mismo efecto, sin estado que sobreviva a una reconexión
- [x] #2 Un test unitario simula la reconexión de efectos (Activity hidden → visible) y comprueba que no hay errores y que las capas están en un mapa vivo
- [x] #3 Un test e2e recorre /prices → mapa → Precios → atrás y falla si hay pageerror
- [x] #4 Pasan el typecheck, el lint y los tests
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Causa confirmada con Sentry (sentry CLI) y reproducida en producción con Playwright (/prices → mapa → Precios → atrás). Arreglo: ChoroplethMap deja de usar react-leaflet. Cada ZonesMap crea y destruye L.map en un mismo efecto, declarado antes de los efectos de capas (en una reconexión corren en orden de declaración). Se quita la capa antes de map.remove(). Se elimina la dependencia react-leaflet. LocatorMap ya seguía este patrón. Tests: ChoroplethMap.test.tsx (Activity hidden→visible; antes del arreglo fallaba con los mismos errores de Sentry) y e2e/specs/maps/map-navigation.spec.ts. Contra un build local pasan los 20 e2e de maps; contra producción (código viejo), el nuevo e2e falla en el «atrás». Unit 158/158, typecheck, lint y prettier OK.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Desplegado en producción el 2026-12-06 (commit 6ba463c). ChoroplethMap deja react-leaflet y crea/destruye L.map en un mismo efecto; tests unitario (Activity hidden→visible) y e2e (map-navigation) en verde contra build con datos sembrados (95/95 e2e). Sin errores nuevos en Sentry tras el despliegue.
<!-- SECTION:FINAL_SUMMARY:END -->

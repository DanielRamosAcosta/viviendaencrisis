---
id: VC-0082
title: >-
  Aviso de sesgo en asequibilidad: ingresos medios y alquiler con contratos
  antiguos
status: In Progress
assignee: []
created_date: '2026-12-05T21:21:01Z'
labels:
  - refined
dependencies: []
priority: high
type: enhancement
ordinal: 50000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Hoy el indicador de asequibilidad compara el alquiler con la renta neta MEDIA de todos los hogares, y el SERPAVI incluye contratos antiguos. Las dos cosas hacen que parezca que no pasa nada. Hoy se cambia la redacción («renta» pasa a «ingresos de los hogares»), se añade un aviso visible y se recoge la limitación en la metodología y en la memoria, con la propuesta de mejora. Para el P4 quedan la mediana y la desigualdad del ADRH (Gini, P80/P20), la tasa de sobrecarga de la ECV por régimen de tenencia, los percentiles del SERPAVI y los registros de fianzas.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los textos visibles de la comparativa de alquiler e ingresos hablan de «ingresos de los hogares» y no de «renta»
- [ ] #2 Hay un aviso visible (no plegado) en la evolución del alquiler frente a los ingresos que explica el sesgo de la media y de los contratos antiguos
- [ ] #3 La landing deja de decir «El sueldo aguanta» cuando los ingresos medios suben más que el alquiler
- [ ] #4 La página de metodología recoge las dos limitaciones
- [ ] #5 La memoria recoge la limitación y la propuesta de mejora para el P4
- [ ] #6 Pasan los tests unitarios y los e2e afectados se actualizan
<!-- AC:END -->

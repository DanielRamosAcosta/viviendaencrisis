---
id: VC-0082
title: >-
  Aviso de sesgo en asequibilidad: ingresos medios y alquiler con contratos
  antiguos
status: In Review
assignee: []
created_date: '2026-12-05T21:21:01Z'
updated_date: '2026-12-05T21:23:11Z'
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
- [x] #1 Los textos visibles de la comparativa de alquiler e ingresos hablan de «ingresos de los hogares» y no de «renta»
- [x] #2 Hay un aviso visible (no plegado) en la evolución del alquiler frente a los ingresos que explica el sesgo de la media y de los contratos antiguos
- [x] #3 La landing deja de decir «El sueldo aguanta» cuando los ingresos medios suben más que el alquiler
- [x] #4 La página de metodología recoge las dos limitaciones
- [x] #5 La memoria recoge la limitación y la propuesta de mejora para el P4
- [ ] #6 Pasan los tests unitarios y los e2e afectados se actualizan
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Hecho: renombrado «renta» → «ingresos» en los textos de asequibilidad, mapas y landing (es; en ya decía income). Aviso visible «Ojo» (Notice) en AffordabilityTrend. «El sueldo aguanta» sustituido. Dos limitaciones nuevas en /data/methodology. Memoria: limitación en 05_frontend_visualizaciones.typ y propuesta en 02_lineas_de_trabajo_futuro.typ, con la nueva entrada ine_ecv del .bib sin verificar. Typecheck, Prettier y 156 tests unitarios OK. Los e2e se han actualizado pero no se han ejecutado: hace falta la build, la API y MongoDB.
<!-- SECTION:NOTES:END -->

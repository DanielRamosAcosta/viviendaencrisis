== Planificación del Trabajo <sec:planificacion>

El desarrollo del proyecto se estructura en cinco fases alineadas con las Pruebas de Evaluación Continua (PEC) del máster. La @tabla:fases-planificacion detalla el alcance, los hitos y los entregables de cada fase, y la @fig:gantt-planificacion ofrece la vista temporal del calendario.

#show figure: set block(breakable: true)
#figure(
  table(
    columns: (0.55fr, 0.9fr, 0.4fr, 2.5fr),
    align: (left, center, center, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header(
      [*Fase*], [*Periodo*], [*Horas*], [*Hitos y entregables*],
    ),
      [*P1* --- Plan de trabajo],
      [23/09 -- 04/10],
      [32],
      [
        #list(
          [Definición de objetivos y alcance],
          [Análisis del estado del arte],
          [Elección del conjunto tecnológico],
          [Planificación temporal y estimación de esfuerzo],
        )
        *Entregables:* Memoria parcial (plan de trabajo y estado del arte).
      ],

      [*P2* --- Diseño],
      [05/10 -- 02/11],
      [70],
      [
        #list(
          [Investigación de fuentes de datos oficiales],
          [Diseño de la arquitectura del sistema],
          [DCU: investigación con usuarios y encuesta],
          [Benchmarking de plataformas existentes],
          [Definición de personas usuarias],
          [Arquitectura de la información y diagramas de flujo],
          [Prototipado de baja y alta fidelidad (móvil y escritorio)],
          [Propuesta gráfica y guía de estilo],
        )
        *Entregables:* Prototipos validados, arquitectura documentada, memoria parcial con diseño completo.
      ],

      [*P3* --- Desarrollo e integración],
      [03/11 -- 05/12],
      [72],
      [
        #list(
          [Scaffolding del monorepo y CI/CD],
          [Proceso ETL (_Extract, Transform, Load_)],
          [Sistema de autenticación (enlace mágico + roles)],
          [Dashboard: evolución de precios y comparativas],
          [Mapas coropléticos interactivos],
          [Panel de administración y gestión de usuarios (adelantado desde P4)],
          [Despliegue público de la beta],
          [Inventario de recursos de terceros],
        )
        *Entregables:* Versión beta pública con el núcleo funcional operativo (visualización de precios, mapas, autenticación, panel de administración).
      ],

      [*P4* --- Versión final],
      [06/12 -- 05/01],
      [90],
      [
        #list(
          [Pruebas con usuarios reales],
          [Evaluación de accesibilidad (WCAG 2.1 AA)],
          [Revisión de seguridad (OWASP Top 10)],
          [Pulido de UI/UX y correcciones derivadas de las pruebas],
          [Redacción completa de la memoria],
        )
        *Entregables:* Plataforma final, informe de pruebas, memoria completa.
      ],

      [*DV* --- Defensa virtual],
      [06/01 -- 22/01],
      [36],
      [
        #list(
          [Preparación de la presentación],
          [Grabación de la defensa virtual],
        )
        *Entregables:* Vídeo de defensa y presentación de soporte.
      ],

      table.cell(colspan: 2, align: right, [*Total*]),
      [*300*],
      [],
    ),
  caption: [Fases del proyecto: alcance, hitos y entregables por periodo.],
) <tabla:fases-planificacion>

#include "../99_charts/gantt-planificacion-resumen.typ"

=== Recursos necesarios

La @tabla:recursos-necesarios resume los recursos técnicos y herramientas previstos para el desarrollo del proyecto, organizados por categoría funcional.

#figure(
  block(
    width: 100%,
    inset: 1em,
    table(
      columns: (1fr, 1.2fr, 2fr),
      align: (left, left, left),
      stroke: 0.5pt + luma(180),
      fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
      table.header(
        [*Categoría*], [*Recurso*], [*Función*],
      ),
      [Frontend],
      [Next.js + TypeScript],
      [_Framework_ para la capa de presentación con renderizado híbrido.],

      [Frontend],
      [Recharts / Nivo],
      [Bibliotecas de gráficos (líneas, barras, áreas) para visualización temporal.],

      [Frontend],
      [Leaflet / Mapbox GL],
      [Renderizado de mapas coropléticos interactivos.],

      [Backend],
      [Hono (Node.js)],
      [Biblioteca de enrutamiento para la API REST.],

      [Backend],
      [MongoDB (Atlas M0)],
      [Base de datos documental para almacenamiento de datos y reportes.],

      [Backend],
      [Better Auth],
      [Autenticación sin contraseña (enlace mágico) y gestión de sesiones.],

      [Infraestructura],
      [Docker],
      [Contenedorización de servicios para desarrollo y despliegue.],

      [Infraestructura],
      [GitHub Actions],
      [Integración continua: linting, pruebas y despliegue automático.],

      [Infraestructura],
      [Scaleway],
      [Hospedaje del frontend y la API en _Serverless Containers_ con energía 100% renovable.],

      [Datos],
      [MIVAU / SERPAVI],
      [Índices de precios de vivienda por comunidad autónoma y municipio.],

      [Datos],
      [INE],
      [Censo de vivienda, indicadores demográficos y series temporales.],

      [Datos],
      [Catastro],
      [Datos abiertos de uso, superficie y localización de inmuebles.],

      [Herramientas],
      [VS Code + Typst],
      [Entorno de desarrollo y composición de la memoria académica.],

      [Herramientas],
      [Git / GitHub],
      [Control de versiones y gestión del repositorio.],
    ),
  ),
  caption: [Recursos técnicos y herramientas previstos para el desarrollo del proyecto.],
) <tabla:recursos-necesarios>

=== Priorización y dependencias

La priorización de tareas sigue un criterio de producto mínimo viable (MVP). El MVP comprometido para este curso comprende tres bloques funcionales: la visualización interactiva de la evolución de precios de la vivienda, la gestión de usuarios con autenticación y roles, y el panel de administración de la plataforma. Estos tres bloques constituyen el alcance no negociable del proyecto; tras la replanificación de P3, los tres figuran en la versión beta y P4 se dedica a su validación y refinamiento.

En cuanto a las dependencias técnicas, el proceso ETL de datos oficiales y el sistema de autenticación son dependencias bloqueantes que se abordan al inicio de P3: sin datos normalizados no es posible construir visualizaciones, y sin autenticación no es posible ofrecer funcionalidades diferenciadas por rol. Las visualizaciones temporales y los mapas coropléticos se desarrollan una vez establecida la canalización de datos, y el panel de administración, previsto inicialmente para P4, se adelantó a P3 por formar parte del MVP y de la lista de verificación de la entrega (véase la sección @sec:ejecucion-p3). La revisión de accesibilidad y seguridad permanece en P4.

El sistema de reportes ciudadanos y el sistema de reseñas inmobiliarias quedan expresamente fuera del alcance comprometido del curso. Ambas funcionalidades se documentan como líneas de trabajo futuro (sección 4.2) y solo se abordarán si la ejecución del núcleo concluye con margen suficiente. En caso de desviación temporal, la jerarquía de descarte es: reportes ciudadanos > reseñas inmobiliarias > indicadores estadísticos derivados > visualizaciones complementarias. El desglose completo de tareas y sus dependencias puede consultarse en el @anexo:gantt-detallado.

=== Análisis de riesgos y planes de contingencia

La @tabla:riesgos identifica los principales riesgos del proyecto junto con su probabilidad estimada, su impacto potencial y las medidas de contingencia previstas.

#figure(
  block(
    width: 100%,
    inset: 1em,
    table(
      columns: (2fr, 0.8fr, 0.7fr, 2fr),
      align: (left, center, center, left),
      stroke: 0.5pt + luma(180),
      fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
      table.header(
        [*Riesgo*], [*Probabilidad*], [*Impacto*], [*Plan de contingencia*],
      ),
      [Cambio de formato o discontinuidad en las fuentes de datos oficiales (MIVAU, INE, Catastro).],
      [Media],
      [Alto],
      [Mantener una copia local de los datos ya descargados; diseñar el ETL con adaptadores intercambiables; reducir el alcance geográfico si una fuente deja de estar disponible.],

      [Subestimación de la complejidad técnica de alguna funcionalidad.],
      [Media],
      [Alto],
      [Reservar un colchón del 15--20~% del tiempo de cada fase; aplicar la jerarquía de descarte para preservar el MVP.],

      [Indisponibilidad personal por causas imprevistas.],
      [Baja],
      [Alto],
      [Planificar márgenes de 5--7 días antes de cada fecha de entrega; mantener entregables parciales funcionales al final de cada semana.],

      [Incompatibilidad entre versiones de bibliotecas o del entorno de ejecución.],
      [Media],
      [Medio],
      [Fijar versiones en el fichero de bloqueo desde el inicio; configurar integración continua desde la fase de scaffolding para detectar regresiones de forma temprana.],

      [Alcance excesivo que impida completar el MVP dentro del calendario.],
      [Media],
      [Alto],
      [Aplicar priorización estricta MVP-first. El núcleo comprometido (precios + usuarios + administración) no se descarta bajo ninguna circunstancia. Jerarquía de descarte de funcionalidades fuera del núcleo: reportes ciudadanos > reseñas inmobiliarias > indicadores estadísticos derivados > visualizaciones complementarias.],
    ),
  ),
  caption: [Principales riesgos del proyecto y planes de contingencia asociados.],
) <tabla:riesgos>

=== Seguimiento de la ejecución de P3 y replanificación <sec:ejecucion-p3>

El diagrama de Gantt de esta memoria (@fig:gantt-planificacion y @anexo:gantt-detallado) conserva la planificación original, que sirve de referencia. Durante P3 la ejecución se reorganizó respecto a esa secuencia, y esta sección describe el cambio y su efecto sobre P4.

La planificación original preveía una secuencia escalonada: _scaffolding_ y CI/CD, después ETL y autenticación, luego visualizaciones y, por último, el despliegue público. Para la fase de desarrollo se adoptó una replanificación deliberada: el trabajo se organizó en frentes paralelos —datos y ETL, API, _frontend_, CI/CD y despliegue, y documentación— con integración continua sobre la rama principal. Este esquema permitió avanzar de forma simultánea en todas las capas del sistema y validar su integración de forma temprana mediante las barreras automáticas descritas en la sección @sec:calidad-ci. Durante P3 el trabajo se desarrolló de forma sostenida a lo largo de todo el periodo: la primera semana se dedicó a los contratos de datos, el proceso ETL, la API, la autenticación y las barreras de integración continua; a mediados de mes se realizó el despliegue; después se incorporaron las visualizaciones y, finalmente, los indicadores complementarios, el informe de calidad y la documentación. Las pruebas con usuarios reales se mantienen en P4, conforme a lo previsto en la tabla de fases.

En el marco de esta replanificación se incorporaron tres cambios de alcance y diseño. El panel de administración y la gestión de usuarios, previstos para P4, se adelantaron a P3 por ser parte del MVP y de la lista de verificación. Se revisaron las decisiones de infraestructura por razones de coste (sección @sec:decisiones-infra). Se incorporó el inventario de recursos de terceros que exige el enunciado (@anexo:recursos-terceros).

El impacto sobre P4 (6 de diciembre a 5 de enero) es acotado. La fase conserva la auditoría de accesibilidad WCAG 2.1 AA, el refuerzo de seguridad conforme a OWASP, el pulido de la interfaz, las pruebas con usuarios, la memoria final y la presentación. El tiempo que estaba previsto para el panel de administración se reasigna a consolidar y validar lo construido en P3. Si el calendario lo exige, se aplica la jerarquía de descarte descrita en la sección anterior para preservar el núcleo del MVP.

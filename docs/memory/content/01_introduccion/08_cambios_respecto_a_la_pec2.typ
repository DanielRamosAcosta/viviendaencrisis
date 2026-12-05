== Cambios y mejoras respecto a la PEC2 <sec:cambios-pec2>

Esta sección recoge, conforme al enunciado de la PEC3, los cambios y mejoras introducidos en esta versión de la memoria respecto a la entrega anterior. Se agrupan en seis bloques: decisiones de infraestructura, alcance y planificación, funcionalidades incorporadas en la implementación, capítulos y anexos nuevos, correcciones a partir de la evaluación de la PEC2 y revisión de contenidos existentes. Cada cambio remite a la sección donde se desarrolla.

=== Decisiones de infraestructura

Durante el desarrollo se revisaron varias decisiones de diseño por razones de coste, de compatibilidad técnica y de seguridad. Su justificación completa se encuentra en la sección @sec:decisiones-infra, y la @tabla:cambios-infra resume la comparación.

#figure(
  table(
    columns: (1fr, 1.4fr, 1.4fr),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Aspecto*], [*PEC2*], [*PEC3*]),
    [Base de datos], [Scaleway Managed Database for MongoDB (≈ 78 €/mes con el nodo más económico)], [MongoDB Atlas M0, región AWS eu-west-3 (París), coste nulo],
    [Backend], [Scaleway Serverless Function], [Scaleway Serverless Container con el adaptador oficial de Node.js],
    [Dominio y TLS], [No definido], [Dominio propio en Cloudflare DNS `viviendaencrisis.com`, certificado de Let's Encrypt a través de Scaleway],
    [Acceso a la base de datos], [Red de Scaleway], [Lista de acceso `0.0.0.0/0` con TLS, usuario `readWrite` y contraseña de 40 caracteres],
    [Autenticación], [Correo y contraseña con JWT sin estado], [Enlace mágico sin contraseña con Better Auth; sesiones en MongoDB y _cookie_ `HttpOnly` compartida entre subdominios; correo con Scaleway Transactional Email],
    [Roles], [Usuario y administrador fijos], [Rol de administrador dinámico, gestionado desde el panel con dos salvaguardas],
    [Entornos], [Desarrollo, _staging_ y producción], [Desarrollo y producción; calidad garantizada por integración continua en cada _pull request_],
    [Modelo de datos], [Valores en español (`ccaa`, `alquiler`, `eur_mes`)], [Código íntegramente en inglés (`region`, `rent`, `eur_month`); colecciones de Better Auth en lugar de `users`],
    [Observabilidad], [No definida], [Sentry (región UE) y Umami Cloud sin _cookies_ con aviso de consentimiento; página `/privacy`],
    [Coste de infraestructura estimado], [5--25 €/mes], [≈ 9 €/mes durante la semana de defensa; nulo en desarrollo],
  ),
  caption: [Comparación de las decisiones de infraestructura entre la PEC2 y la PEC3.],
) <tabla:cambios-infra>

=== Alcance y planificación

El panel de administración y la gestión de usuarios, previstos para P4, se adelantan a P3 por formar parte del MVP. La fase de desarrollo se reorganizó en frentes paralelos con integración continua. Los sistemas de reportes ciudadanos y de reseñas inmobiliarias se mantienen como desarrollos futuros opcionales, sin cambios de alcance. La sección @sec:ejecucion-p3 documenta la ejecución real de P3 y la replanificación de P4. El diagrama de Gantt detallado (@anexo:gantt-detallado) se conserva como referencia de la planificación original.

=== Funcionalidades incorporadas en la implementación

Durante el desarrollo se incorporaron funcionalidades que no figuraban en el diseño de la PEC2, con el propósito de relacionar los precios con la capacidad económica de los hogares y de reforzar la calidad del producto. Se describen en el capítulo de desarrollo (@cap:desarrollo).

- *Capa de zonas tensionadas*: aproximación a los criterios de la Ley 12/2023 con datos abiertos (crecimiento del alquiler frente al IPC y esfuerzo sobre la renta), con aviso expreso de que no es una declaración oficial (@sec:impl-indicadores).
- *Asequibilidad y tendencia alquiler frente a renta*: esfuerzo del alquiler, años de renta para comprar 80 m² e índices de base 100 desde 2015.
- *IPC del INE* como nueva fuente e indicador (`cpi`) del modelo de datos, necesario para el criterio de precio (@sec:impl-etl).
- *Autenticación sin contraseña* mediante enlace mágico, con sesiones en MongoDB y salvaguardas de rol (@sec:impl-auth).
- *Barreras de calidad automáticas* en cada _pull request_: pruebas en paralelo con comprobaciones de accesibilidad, presupuestos de Lighthouse, detector de antipatrones de diseño, detección de secretos y verificación de los mensajes de _commit_ (@sec:impl-guardrails).
- *Explorador de municipios, exportación CSV, internacionalización (español e inglés) y aviso de consentimiento* con analítica sin _cookies_.

=== Desviaciones respecto al diseño

La @tbl:impl-desviaciones recoge las desviaciones del _frontend_. Además, el Catastro y el sondeo de portales no se integraron en la beta, y los sistemas de reportes y reseñas permanecen como desarrollos futuros opcionales. La renta municipal de los hogares no pudo integrarse por las restricciones de descarga del INE (@sec:impl-etl).

=== Capítulos y anexos nuevos

Se incorpora el capítulo «Desarrollo e implementación» (@cap:desarrollo), que describe la construcción de la versión beta: monorepo, proceso ETL, API, autenticación, _frontend_, panel de administración, pruebas, despliegue y estado de la beta. También se añade el anexo de recursos de terceros (@anexo:recursos-terceros), exigido por el enunciado, con el inventario de bibliotecas, datos, servicios y recursos de diseño utilizados y su licencia.

=== Correcciones a partir de la evaluación de la PEC2

Se atendieron las observaciones recibidas en la evaluación de la PEC2, que se resumen a continuación.

- *Menor protagonismo de reportes y reseñas*: los flujos de usuario se reordenan con los siete flujos del MVP en primer lugar y los de reportes y reseñas como ampliación futura, y el flujo de referencia pasa a ser el del mapa de precios (@sec:diagrama-flujo). Se ajustan en coherencia el mapa del sitio (@sec:arquitectura-informacion), los _wireframes_ (@sec:wireframes), los casos de uso (@sec:casos-de-uso) y el flujo interactivo (@sec:flujo-interactivo). Se elimina además el capítulo vacío de resultados del sistema de reportes.
- *Análisis DAFO* al final del análisis de mercado (@sec:dafo).
- *Prueba de usabilidad*: la tarea T3 pasa a ser la descarga en CSV de los datos de alquiler de una provincia (@sec:prueba-usabilidad).
- *Documentación de la API* en un anexo propio (@anexo:api).
- *Modelo de datos*: la renta de los hogares y el IPC se almacenan como indicadores de `price_series`, y se incorpora la tabla de índices reales, con el índice único compuesto alineado con la clave de deduplicación del proceso ETL (@sec:modelo-datos).
- *Seguridad*: la protección frente a CSRF se trata como defensa por capas con condiciones de suficiencia, y no como garantía absoluta (@sec:seguridad).
- *Legibilidad en papel*: se regeneran los diagramas en formato vertical y con mayor tamaño de letra, y se amplían las imágenes del anexo de mapas de empatía.
- *Referencias cruzadas*: las referencias internas se resaltan visualmente como enlaces.

=== Revisión de contenidos existentes

Se añadieron las barreras de calidad automáticas en cada _pull request_ (sección @sec:calidad-ci), la protección de datos y la observabilidad (@sec:privacidad) y se cambió la licencia de la memoria a CC BY-NC-ND 4.0, con el código fuente bajo licencia MIT. Se actualizaron las secciones afectadas por los cambios anteriores: el enfoque y método seguido, el impacto en sostenibilidad (que reconoce ahora que la base de datos queda fuera del proveedor con credenciales ambientales verificadas), el diseño de la arquitectura, la seguridad y autenticación, el despliegue e infraestructura y la viabilidad económica. Asimismo, se completaron el sumario de productos y la descripción de los capítulos, y se incorporaron tres nuevas referencias bibliográficas sobre precios, límites del servicio gratuito y adaptadores de Hono.

El resultado de la implementación es que todas las funcionalidades núcleo del MVP están operativas en producción, con unas 300 pruebas automáticas entre unitarias, de integración y extremo a extremo (@tbl:impl-piramide), y con el estado detallado en la @sec:impl-beta.

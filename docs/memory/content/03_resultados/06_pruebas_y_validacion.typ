== Pruebas y validación

Este apartado resume la validación de la plataforma desde tres perspectivas: las pruebas automáticas, las comprobaciones de accesibilidad y la prueba con personas usuarias. El detalle de cada una se desarrolla en las secciones a las que se remite.

=== Pruebas automáticas

La plataforma dispone de una pirámide de pruebas de aproximadamente trescientos casos, repartidos entre pruebas unitarias, de integración contra una base de datos MongoDB real y pruebas extremo a extremo con navegador. La @tbl:impl-piramide de la @sec:impl-testing recoge el recuento por nivel, que no se reproduce aquí para evitar duplicidades.

Estas pruebas se ejecutan en cada _pull request_ dentro del flujo de integración continua, junto con las demás barreras de calidad descritas en la @sec:impl-guardrails. Las pruebas extremo a extremo incluyen además una comprobación automática de accesibilidad con axe-core @axe_core_2026 sobre cada ruta pública.

=== Accesibilidad

El diseño técnico orientado a la accesibilidad se describe en la @sec:accesibilidad, y las comprobaciones automáticas con axe-core se integran en las pruebas extremo a extremo mencionadas. Los resultados de la auditoría específica se recogen en la sección _Auditoría de accesibilidad_ de este mismo capítulo, a la que se remite para evitar su duplicación.

=== Prueba con personas usuarias

La plataforma se evaluó con seis personas del entorno cercano sobre la versión beta desplegada. La mayoría completó la tarea propuesta sin dificultades de navegación, lo que apunta a que los flujos principales son comprensibles. El principal hallazgo fue una dificultad de comprensión de los conceptos de asequibilidad por parte de una de las personas participantes.

Dado que se trata de una muestra de conveniencia, sin cuestionario SUS ni mediciones sistemáticas, estos resultados deben interpretarse como evidencia cualitativa. El protocolo, la ejecución, las limitaciones y las líneas de mejora se detallan en la @sec:prueba-usabilidad.

== Breve sumario de productos obtenidos

Los entregables producidos hasta esta entrega son los siguientes:

- Una versión beta de la plataforma web, accesible públicamente en `https://viviendaencrisis.com`, con evolución de precios, comparativas, ranking y mapa coroplético a tres niveles territoriales, indicadores de asequibilidad y una aproximación a las zonas tensionadas, explorador de municipios con exportación de datos, autenticación sin contraseña con dos roles y panel de administración (@sec:impl-beta).
- Una API REST documentada por contratos compartidos, que sirve los datos abiertos con validación, caché y pruebas de integración (@sec:impl-api).
- El código fuente del monorepo, con instrucciones de instalación y uso.
- Los conjuntos de datos abiertos normalizados (8.210 territorios y 95.602 observaciones de MIVAU, SERPAVI e INE, con geometrías del IGN) y el proceso de carga que los genera (@sec:impl-etl).
- Una infraestructura reproducible mediante _scripts_ y un flujo de integración y despliegue continuos con barreras de calidad automáticas en cada _pull request_ (@sec:impl-guardrails y @sec:impl-deploy).
- Un vídeo de demostración de la primera versión de la aplicación, de duración máxima de cinco minutos.
- La presente memoria, con los capítulos de diseño y de desarrollo, y el inventario de recursos de terceros (@anexo:recursos-terceros).

== API REST y modelo de datos implementado <sec:impl-api>

La API se ha implementado con Hono sobre Node.js, tal y como se justificó en la @sec:arquitectura. Su contrato es el definido en `packages/shared`, de modo que las rutas, los parámetros y las respuestas están tipados de extremo a extremo. Esta sección describe las rutas, la validación, la caché, el tratamiento de errores y el modelo de datos tal como ha quedado implementado.

=== Rutas implementadas

Los datos de precios y territorios son públicos y no requieren autenticación, en coherencia con el principio de transparencia de la plataforma. La @tbl:impl-endpoints enumera las rutas públicas, y el @anexo:api documenta la API completa con sus parámetros, permisos y ejemplos de respuesta. Las rutas de autenticación, perfil y administración se describen en las secciones @sec:impl-auth y @sec:impl-admin.

#figure(
  table(
    columns: (auto, 1fr),
    align: (left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Ruta*], [*Descripción*]),
    [`GET /api/health`], [Estado del servicio y de la conexión a la base de datos (`{"status":"ok","db":"ok"}`).],
    [`GET /api/geo`], [Lista de zonas filtrable por nivel, zona superior y texto `q` (insensible a mayúsculas y tildes, ordenado por población y limitado a 50 resultados cuando se usa `q`). Nunca devuelve la geometría.],
    [`GET /api/geo/locate`], [Zona que contiene un punto (`lat`, `lng`) mediante `$geoIntersects`; 404 si ninguna lo contiene.],
    [`GET /api/geo/:code`], [Detalle de una zona; 400 si el código no es válido y 404 si no existe.],
    [`GET /api/prices/meta`], [Indicadores, unidades, periodicidades, fuentes, niveles y rango de años disponibles, en una sola agregación.],
    [`GET /api/prices/series`], [Series temporales de hasta diez zonas para un indicador, con rango de años opcional.],
    [`GET /api/prices/snapshot`], [Último valor de cada zona de un nivel, para mapas y rankings, con variación interanual.],
    [`GET /api/prices/affordability`], [Esfuerzo del alquiler (%) y años de renta para comprar 80 m² por zona (país, región y provincia).],
    [`GET /api/prices/affordability/series`], [Evolución anual del alquiler, la venta, la renta y sus índices de base 100 (hasta cinco zonas).],
    [`GET /api/prices/tension`], [Aproximación a los criterios de zona tensionada de la Ley 12/2023 por región, provincia o municipio.],
    [`GET /api/prices/export.csv`], [Exportación en CSV (RFC 4180) con los mismos parámetros que las series, con cabecera en inglés.],
  ),
  caption: [Rutas públicas de la API de datos.],
) <tbl:impl-endpoints>

Las rutas de indicadores calculan en el servidor las magnitudes derivadas, con la misma fórmula que se documenta en la aplicación: el esfuerzo del alquiler es la renta mensual multiplicada por doce y dividida por la renta anual del hogar, y los años de renta para comprar son el precio por metro cuadrado multiplicado por 80 y dividido por la renta anual. Los valores ausentes permanecen nulos y no se imputan, y las rutas de asequibilidad rechazan el nivel municipal con el error `level_not_supported`, por la ausencia de renta municipal (@sec:impl-etl).

=== Validación, errores y caché

Toda petición se valida con los esquemas compartidos mediante una función única, `validate()`, de modo que los parámetros inválidos nunca alcanzan la capa de acceso a datos. Los errores, tanto los esperados como los inesperados, se convierten en un sobre común (`ApiError`) con la forma `{ "error": { "code", "message", "details" } }`. Los códigos son estables (`validation_error`, `not_found`, `last_admin`, `self_demotion`, entre otros) y permiten a la interfaz mostrar mensajes específicos. Los errores inesperados (5xx) se notifican a Sentry; los errores esperados (4xx) no.

Una petición completa ejecuta un número fijo de consultas, sin patrones de consulta N+1, con proyecciones y con los índices creados por el ETL. En local, sobre el conjunto completo de datos, la ruta de metadatos tarda unos 190 ms, la instantánea municipal unos 80 ms, la asequibilidad regional unos 100 ms y el resto menos de 15 ms. Para las respuestas más costosas se aplica una política de caché pública: un _middleware_ añade `Cache-Control: public, max-age=3600, s-maxage=86400` únicamente a las respuestas 200, de modo que nunca se cachean errores. Además, la API fija las cabeceras de seguridad con `secureHeaders` y restringe CORS a los orígenes de la aplicación, con credenciales habilitadas para la cookie de sesión.

=== Modelo de datos implementado

El modelo se ha implementado con dos colecciones propias y cuatro de Better Auth, y difiere del diseño original (@sec:modelo-datos) en los puntos recogidos en la @tbl:impl-modelo. Todos los identificadores y valores de enumeraciones están en inglés. Las colecciones opcionales `reports` y `reviews` no se han creado, al quedar fuera de la beta.

#figure(
  table(
    columns: (auto, 1fr),
    align: (left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Colección*], [*Contenido e índices*]),
    [`geodata`], [Territorios (8.210): `code`, `level` (`country`, `region`, `province`, `municipality`), `name`, `parentCode`, `geometry` y `properties` (población, año y superficie). Índices: `code` único, `level` con `parentCode`, `geometry` `2dsphere`.],
    [`price_series`], [Observaciones (95.602): `geoCode`, `indicator` (`rent`, `sale`, `household_income`, `hpi`, `cpi`), `unit` (`eur_month`, `eur_m2`, `eur_year`, `index`), `periodicity` (`Q`, `A`), `year`, `period` (1–4 si es trimestral y 0 si es anual), `value`, `source` y `dataset`. Índices: clave única compuesta e índice por indicador, año y periodo.],
    [`user`, `session`, `account`, `verification`], [Gestionadas por Better Auth: cuenta con `role` y `banned`, sesiones en servidor, proveedor de acceso y _tokens_ de enlace mágico. Índices únicos por correo y _token_, y caducidad automática (TTL) de sesiones y verificaciones.],
  ),
  caption: [Colecciones de MongoDB implementadas.],
) <tbl:impl-modelo>

Respecto al diseño, se añadió el indicador `cpi` (índice de precios de consumo del INE) para el criterio de precio de las zonas tensionadas, se incorporó el campo `dataset` para identificar el conjunto de origen de cada observación, y se estableció la convención de que `period` vale 0 en las series anuales. Los esquemas contemplan `Catastro` como fuente posible, aunque la beta no incluye ningún conjunto de esa procedencia.

=== Pruebas de la API

La API cuenta con más de setenta pruebas de integración y unitarias con Vitest. Las primeras invocan directamente la aplicación Hono (`app.request`) contra una instancia real de MongoDB sembrada con datos de prueba, de modo que se ejercitan las consultas, los índices y la serialización reales, y no simulacros. En la integración continua se utiliza un contenedor `mongo:8.0`. Se prueban, entre otros aspectos, el filtrado y la búsqueda de zonas, la localización geográfica, las instantáneas y las series, las fórmulas de asequibilidad y de tensión con sus umbrales, y la coherencia del sobre de errores.

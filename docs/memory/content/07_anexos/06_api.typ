== Documentación de la API REST <anexo:api>

Este anexo documenta la API que expone el _backend_ desarrollado con Hono (@sec:arquitectura, @sec:impl-api). La referencia refleja las rutas, los parámetros, los códigos de error y los permisos tal como están implementados en `apps/api`, y los tipos proceden del paquete compartido `packages/shared`, que valida cada petición con esquemas Zod. Los ejemplos de respuesta están recortados y los valores numéricos son ilustrativos del formato, no datos oficiales.

=== Convenciones generales

La API se publica bajo la URL base `https://api.viviendaencrisis.com`, y todas las rutas cuelgan del prefijo `/api`. Las peticiones y las respuestas utilizan JSON (`application/json`), con la excepción de la exportación CSV. Los parámetros de las consultas `GET` se envían en la cadena de consulta, y las listas se expresan separadas por comas (por ejemplo, `geo=CA13,CA09`). Los códigos territoriales siguen la codificación del INE: `ES` para el país, `CA` más dos dígitos para las comunidades autónomas (`CA13`), dos dígitos para las provincias (`28`) y cinco dígitos para los municipios (`28079`).

Existen tres niveles de permiso. Las rutas de datos y de territorios son *públicas*, de modo que la plataforma es utilizable sin registro. Las rutas de la cuenta propia exigen una *sesión* de usuario autenticado, y las rutas de administración exigen además el rol *administrador*. La autenticación no emplea _tokens_ en cabeceras: Better Auth emite una _cookie_ de sesión `HttpOnly`, `SameSite=Lax` y `Secure` en producción, con una vigencia de siete días renovable, que el navegador envía automáticamente. CORS está restringido a los orígenes de la aplicación web con credenciales habilitadas.

Las respuestas `200` de las rutas públicas incluyen `Cache-Control: public, max-age=3600, s-maxage=86400`, y los errores nunca se cachean. Toda respuesta no exitosa utiliza un mismo sobre, `{ "error": { "code", "message", "details" } }`, donde `details` solo aparece en los errores de validación y contiene la lista de incidencias de Zod. La @tabla:api-errores recoge los códigos comunes.

#figure(
  table(
    columns: (auto, auto, 1fr),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Código*], [*HTTP*], [*Cuándo se devuelve*]),
    [`validation_error`], [400], [Parámetro ausente, con formato o rango inválido.],
    [`level_not_supported`], [400], [Asequibilidad solicitada a nivel municipal (no hay renta municipal).],
    [`unauthorized`], [401], [No hay sesión o ha caducado.],
    [`banned`], [403], [La cuenta está suspendida.],
    [`forbidden`], [403], [El usuario no tiene el rol administrador.],
    [`not_found`], [404], [Zona, usuario o datos inexistentes; también para rutas desconocidas.],
    [`last_admin`], [409], [La operación dejaría el sistema sin administradores activos.],
    [`self_demotion`], [409], [Un administrador intenta degradarse, suspenderse o borrarse a sí mismo.],
    [`internal_error`], [500], [Error inesperado (se notifica a Sentry).],
  ),
  caption: [Códigos de error comunes de la API.],
) <tabla:api-errores>

=== Resumen de endpoints

La @tabla:api-resumen enumera los 19 endpoints propios de la API, agrupados por función, con el permiso necesario. Las rutas bajo `/api/auth/*` las gestiona Better Auth y se describen de forma agregada al final de la sección.

#figure(
  table(
    columns: (auto, auto, auto, 1fr),
    align: (left, left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Método*], [*Ruta*], [*Permiso*], [*Descripción*]),
    table.cell(colspan: 4, fill: luma(225))[*Estado*],
    [GET], [`/api/health`], [Público], [Estado del servicio y de la base de datos.],
    table.cell(colspan: 4, fill: luma(225))[*Precios y series*],
    [GET], [`/api/prices/meta`], [Público], [Indicadores, unidades, fuentes y rangos de años.],
    [GET], [`/api/prices/series`], [Público], [Series temporales de hasta diez zonas.],
    table.cell(colspan: 4, fill: luma(225))[*Comparativas*],
    [GET], [`/api/prices/snapshot`], [Público], [Último valor por zona de un nivel (mapas y rankings).],
    [GET], [`/api/prices/affordability`], [Público], [Esfuerzo del alquiler y años de renta para comprar.],
    [GET], [`/api/prices/affordability/series`], [Público], [Evolución anual de asequibilidad e índices base 100.],
    [GET], [`/api/prices/tension`], [Público], [Aproximación a la zona tensionada (Ley 12/2023).],
    table.cell(colspan: 4, fill: luma(225))[*Datos geográficos*],
    [GET], [`/api/geo`], [Público], [Listado y búsqueda de zonas, sin geometría.],
    [GET], [`/api/geo/locate`], [Público], [Zona que contiene unas coordenadas.],
    [GET], [`/api/geo/:code`], [Público], [Detalle de una zona.],
    table.cell(colspan: 4, fill: luma(225))[*Exportación*],
    [GET], [`/api/prices/export.csv`], [Público], [Descarga de series en CSV.],
    table.cell(colspan: 4, fill: luma(225))[*Cuenta propia*],
    [GET], [`/api/me`], [Sesión], [Usuario y caducidad de la sesión actual.],
    [PATCH], [`/api/users/me`], [Sesión], [Actualiza el nombre del perfil.],
    [DELETE], [`/api/users/me`], [Sesión], [Elimina la cuenta y sus sesiones.],
    table.cell(colspan: 4, fill: luma(225))[*Administración*],
    [GET], [`/api/admin/users`], [Admin], [Listado paginado y filtrable de usuarios.],
    [GET], [`/api/admin/users/:id`], [Admin], [Detalle de un usuario.],
    [PATCH], [`/api/admin/users/:id`], [Admin], [Cambia rol, suspensión o nombre.],
    [DELETE], [`/api/admin/users/:id`], [Admin], [Elimina un usuario.],
    [GET], [`/api/admin/stats`], [Admin], [Contadores de usuarios y de datos cargados.],
  ),
  caption: [Endpoints de la API con su método y permiso. «Sesión» = usuario autenticado; «Admin» = rol administrador.],
) <tabla:api-resumen>

=== Precios y series temporales

La ruta `/api/prices/meta` no recibe parámetros y devuelve, para cada combinación de indicador, unidad y conjunto de datos, los niveles territoriales disponibles y el rango de años. El _frontend_ la utiliza para construir los filtros sin valores fijos en el código. La ruta `/api/prices/series` devuelve una serie por zona, unidad y conjunto de datos, con los puntos ordenados cronológicamente. La @tabla:api-precios resume sus parámetros.

#figure(
  table(
    columns: (auto, auto, 1fr),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Parámetro*], [*Oblig.*], [*Descripción y valores*]),
    [`geo`], [Sí], [De 1 a 10 códigos territoriales separados por comas.],
    [`indicator`], [Sí], [`rent`, `sale`, `household_income`, `hpi` o `cpi`.],
    [`unit`], [No], [`eur_month`, `eur_m2`, `eur_year` o `index`.],
    [`periodicity`], [No], [`Q` (trimestral) o `A` (anual).],
    [`from`, `to`], [No], [Año inicial y final, ambos inclusivos.],
  ),
  caption: [Parámetros de `GET /api/prices/series`.],
) <tabla:api-precios>

Una petición como `GET /api/prices/series?geo=CA13,CA09&indicator=sale&unit=eur_m2&from=2024` produce una lista con una serie por comunidad, en el orden solicitado (@lst:api-series). El campo `label` identifica el trimestre (`2024-Q3`) o el año, y `period` vale 0 en las series anuales.

#figure(
  ```json
  [
    {
      "geoCode": "CA13", "name": "Comunidad de Madrid",
      "indicator": "sale", "unit": "eur_m2", "periodicity": "Q",
      "source": "MIVAU", "dataset": "mivau-valor-tasado",
      "points": [
        { "year": 2024, "period": 1, "label": "2024-Q1", "value": 3000 },
        { "year": 2024, "period": 2, "label": "2024-Q2", "value": 3000 }
      ]
    },
    { "geoCode": "CA09", "name": "Cataluña", "...": "..." }
  ]
  ```,
  caption: [Respuesta recortada de `GET /api/prices/series`.],
  kind: "listado",
  supplement: [Listado],
) <lst:api-series>

=== Comparativas entre zonas

Las comparativas se sirven con cuatro rutas de lectura pública. La @tabla:api-comparativas recoge sus parámetros. El nivel `municipality` se admite en `snapshot` y `tension`, pero las dos rutas de asequibilidad lo rechazan con `level_not_supported`, porque la renta de los hogares no se publica a escala municipal. Cuando no existen datos para el nivel y el indicador solicitados, `snapshot` y `tension` responden `404 not_found`.

#figure(
  table(
    columns: (auto, auto, 1fr),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Ruta*], [*Parámetros*], [*Resultado*]),
    [`/snapshot`], [`level`, `indicator`, `unit` (obligatorios); `parent`, `year`, `period`], [Valor de cada zona del nivel en el último periodo disponible y variación interanual (`yoyPct`).],
    [`/affordability`], [`level` (obligatorio, sin `municipality`); `parent`, `year`], [Por zona: alquiler, precio por m², renta, esfuerzo del alquiler (%) y años de renta para 80 m².],
    [`/affordability/series`], [`geo`: de 1 a 5 códigos (sin municipios)], [Evolución anual de los tres indicadores y de sus índices de base 100.],
    [`/tension`], [`level` (obligatorio); `parent`, `toYear`], [Criterios de precio y de esfuerzo y estado (`both`, `price`, `effort`, `none`, `no_data`).],
  ),
  caption: [Rutas de comparativa bajo el prefijo `/api/prices`.],
) <tabla:api-comparativas>

El @lst:api-snapshot muestra la respuesta de `GET /api/prices/snapshot?level=region&indicator=sale&unit=eur_m2`, que alimenta los mapas coropléticos y los rankings. El @lst:api-tension corresponde a `GET /api/prices/tension?level=region`; los valores `null` indican ausencia de dato y nunca se imputan.

#figure(
  ```json
  {
    "level": "region", "indicator": "sale", "unit": "eur_m2",
    "year": 2025, "period": 2,
    "items": [
      { "geoCode": "CA13", "name": "Comunidad de Madrid",
        "value": 3150, "year": 2025, "period": 2, "yoyPct": 5.0 },
      { "geoCode": "CA09", "name": "Cataluña",
        "value": 2640, "year": 2025, "period": 2, "yoyPct": 10.0 }
    ]
  }
  ```,
  caption: [Respuesta recortada de `GET /api/prices/snapshot`.],
  kind: "listado",
  supplement: [Listado],
) <lst:api-snapshot>

#figure(
  ```json
  {
    "level": "region", "fromYear": 2019, "toYear": 2024,
    "items": [
      { "geoCode": "CA13", "name": "Comunidad de Madrid",
        "rentGrowthPct": 42.1, "cpiGrowthPct": 14.8, "excessPp": 27.3,
        "priceCriterion": true,
        "rentEffortPct": 30.0, "effortCriterion": false,
        "status": "price" }
    ]
  }
  ```,
  caption: [Respuesta recortada de `GET /api/prices/tension`.],
  kind: "listado",
  supplement: [Listado],
) <lst:api-tension>

=== Datos geográficos

Las rutas de `/api/geo` sirven los metadatos de los territorios (código, nivel, nombre, zona superior y propiedades de población y superficie). Nunca devuelven la geometría, que el _frontend_ obtiene de ficheros TopoJSON estáticos. La @tabla:api-geo resume los parámetros.

#figure(
  table(
    columns: (auto, auto, 1fr),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Ruta*], [*Parámetros*], [*Resultado y errores*]),
    [`/api/geo`], [`level`, `parent`, `q` (2 a 80 caracteres)], [Lista de zonas. Con `q`, búsqueda insensible a mayúsculas y tildes, ordenada por población y limitada a 50 resultados.],
    [`/api/geo/locate`], [`lat` (−90 a 90), `lng` (−180 a 180), `level` (por defecto `municipality`)], [Zona que contiene el punto; `404` si ninguna lo contiene.],
    [`/api/geo/:code`], [`code` en la ruta], [Detalle de la zona; `400` si el código es inválido y `404` si no existe.],
  ),
  caption: [Rutas de datos geográficos.],
) <tabla:api-geo>

#figure(
  ```json
  {
    "code": "28079", "level": "municipality", "name": "Madrid",
    "parentCode": "28",
    "properties": { "population": 3400000 }
  }
  ```,
  caption: [Respuesta de `GET /api/geo/28079` (campos opcionales omitidos si no hay dato).],
  kind: "listado",
  supplement: [Listado],
) <lst:api-geo>

=== Exportación de datos

La ruta `GET /api/prices/export.csv` acepta exactamente los mismos parámetros que `/api/prices/series` y devuelve las series en CSV (`text/csv; charset=utf-8`, RFC 4180) con la cabecera `Content-Disposition: attachment; filename="vivienda-en-crisis-<indicador>.csv"`. Cada fila corresponde a una observación, y las columnas son `geo_code`, `name`, `indicator`, `unit`, `periodicity`, `year`, `period`, `label`, `value`, `source` y `dataset`. Es una ruta pública, en coherencia con el carácter de datos abiertos de la plataforma.

=== Cuenta de usuario y administración

Las rutas de la cuenta propia exigen sesión. `GET /api/me` devuelve el usuario y la fecha de caducidad de la sesión (`401` si no hay sesión y `403 banned` si la cuenta está suspendida). `PATCH /api/users/me` acepta `{ "name": string }` (de 2 a 60 caracteres) y devuelve el usuario actualizado. `DELETE /api/users/me` elimina la cuenta y sus sesiones y responde `204`, salvo que sea el último administrador activo (`409 last_admin`).

Todas las rutas bajo `/api/admin` exigen sesión y rol administrador (`401` sin sesión, `403 forbidden` sin el rol). La @tabla:api-admin resume sus parámetros y restricciones.

#figure(
  table(
    columns: (auto, auto, 1fr),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Ruta*], [*Entrada*], [*Resultado y errores*]),
    [`GET /users`], [`q` (nombre o correo), `role` (`user` o `admin`), `page` (≥ 1, por defecto 1), `pageSize` (1 a 100, por defecto 20)], [Página de usuarios ordenada por fecha de alta descendente: `items`, `page`, `pageSize`, `total`.],
    [`GET /users/:id`], [`id` en la ruta], [Usuario; `404` si no existe.],
    [`PATCH /users/:id`], [JSON con al menos uno de `role`, `banned`, `name`], [Usuario actualizado. Suspender a un usuario revoca sus sesiones. `409 last_admin` o `409 self_demotion` al retirar el rol o suspender al último administrador o a uno mismo.],
    [`DELETE /users/:id`], [`id` en la ruta], [`204`. Mismas salvaguardas `409` que la edición.],
    [`GET /stats`], [Ninguna], [Usuarios (total, administradores, suspendidos, altas de los últimos siete días) y datos (zonas, observaciones y fecha de la última carga ETL).],
  ),
  caption: [Rutas de administración bajo el prefijo `/api/admin`.],
) <tabla:api-admin>

#figure(
  ```json
  {
    "users": { "total": 42, "admins": 2, "banned": 1, "last7d": 5 },
    "data": { "zones": 8210, "observations": 95602,
              "lastLoadAt": "2026-11-20T09:15:00.000Z" }
  }
  ```,
  caption: [Respuesta de `GET /api/admin/stats`.],
  kind: "listado",
  supplement: [Listado],
) <lst:api-stats>

#figure(
  ```json
  { "error": { "code": "last_admin",
               "message": "At least one administrator must remain" } }
  ```,
  caption: [Sobre de error de una operación de administración rechazada (`409`).],
  kind: "listado",
  supplement: [Listado],
) <lst:api-error>

=== Autenticación con Better Auth

Better Auth monta su propio manejador en `/api/auth/*` (métodos `GET` y `POST`) y no se documenta ruta a ruta, al tratarse de una biblioteca de terceros. El acceso es sin contraseña mediante enlace mágico, y en la práctica intervienen tres operaciones: `POST /api/auth/sign-in/magic-link` (cuerpo con `email` y, opcionalmente, `callbackURL` y `errorCallbackURL`, que deben pertenecer a un origen de la aplicación web) envía el enlace por correo; `GET /api/auth/magic-link/verify?token=...` lo valida, establece la _cookie_ de sesión y redirige; y `POST /api/auth/sign-out` cierra la sesión. El enlace caduca a los diez minutos, y en producción se aplica un límite de 100 peticiones por minuto. Un usuario suspendido no puede obtener sesiones nuevas.

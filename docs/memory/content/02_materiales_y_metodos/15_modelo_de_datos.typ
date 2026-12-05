== Modelo de datos <sec:modelo-datos>

=== Diseño general y colecciones del núcleo

El modelo de datos de la plataforma se articula en torno a colecciones MongoDB. El núcleo del sistema lo forman `geodata`, `price_series` y las cuatro colecciones de la biblioteca de autenticación Better Auth (`user`, `session`, `account` y `verification`). Dos colecciones adicionales, `reports` y `reviews`, constituyen una ampliación futura opcional que no forma parte del MVP. Una colección auxiliar, `etl_runs`, guarda la marca temporal y los recuentos de la última carga de datos. Todos los nombres de colecciones, campos y valores de enumeraciones están en inglés, igual que el resto del código. La división entre núcleo y ampliación responde a las decisiones de alcance descritas en la @sec:enfoque.

La decisión de modelar las relaciones entre colecciones mediante referencias (patrón _reference_) en lugar de incrustar documentos (patrón _embed_) se fundamenta en el volumen esperado de los datos. La colección `price_series` puede llegar a contener centenares de miles de registros trimestrales: incrustar las series directamente dentro del documento de `geodata` produciría documentos de tamaño ilimitado que MongoDB no gestiona de forma eficiente y que dificultarían las consultas analíticas sobre rangos temporales o indicadores concretos. Con el patrón de referencias, cada documento de `price_series` almacena únicamente el código de la zona (`geoCode`) como clave foránea hacia `geodata.code`, lo que permite consultas directas sobre la colección de series sin necesidad de cargar el documento geoespacial completo.

La @fig:data-model recoge el diagrama entidad-relación de las colecciones, con indicación de los campos, sus tipos, las claves primarias y foráneas, y los índices relevantes.

#page(flipped: true, header: none, margin: (x: 1.5cm, top: 1.5cm, bottom: 2cm))[
  #figure(
    image("/images/data-model.png", width: 100%, height: 16cm, fit: "contain"),
    caption: [Diagrama entidad-relación del modelo de datos de MongoDB. Las colecciones del núcleo (MVP) son _user_, _geodata_ y _price_series_; _reports_ y _reviews_ corresponden a la ampliación futura opcional. Las líneas de relación expresan cardinalidad; los campos marcados como FK son referencias entre colecciones, no claves foráneas en sentido relacional estricto.],
  ) <fig:data-model>
]

=== Colecciones del núcleo (MVP)

==== Usuarios y sesiones: colecciones de Better Auth

La autenticación sin contraseña (sección @sec:seguridad) se apoya en cuatro colecciones gestionadas por Better Auth. La colección `user` almacena la cuenta: identificador, correo electrónico único, nombre opcional, marca de verificación del correo, rol (`user` o `admin`) y marcas temporales. La colección `session` almacena las sesiones activas en el servidor, con el identificador de la persona usuaria, la fecha de expiración y los metadatos de la conexión. La colección `verification` guarda los _tokens_ de un solo uso de los enlaces mágicos. La colección `account` vincula la cuenta con el proveedor de acceso.

Al no existir contraseñas, el modelo no contiene ningún dato de credenciales reutilizable. El rol se almacena en el documento `user` y se modifica desde el panel de administración, con las salvaguardas descritas en la sección @sec:seguridad. Eliminar un documento de `session` revoca el acceso de forma inmediata. El acceso a los datos de precios y geodatos no requiere autenticación; es completamente público, en coherencia con el principio de transparencia que fundamenta la plataforma (@sec:contexto).

==== Zonas territoriales: `geodata`

La colección `geodata` centraliza toda la información territorial de la plataforma. Cada documento representa una unidad geográfica —comunidad autónoma, provincia o municipio— e incluye el código oficial (INE) como identificador único, el nivel territorial (`country`, `region`, `province` o `municipality`), el nombre de la zona, el código de la zona superior como referencia jerárquica (`parentCode`), la geometría en formato GeoJSON Polygon o MultiPolygon, y un campo de propiedades (`properties`) con metadatos como la población, su año de referencia o la superficie. La geometría puede ser nula cuando la fuente no la proporciona o cuando no supera la validación del índice geoespacial.

El código territorial adopta cuatro formas: `ES` para el país, `CA` seguido de dos dígitos para las comunidades autónomas, dos dígitos para las provincias y cinco para los municipios. El campo `geometry` está indexado con un índice geoespacial de tipo `2dsphere`, que es el índice de MongoDB optimizado para datos geográficos sobre una esfera terrestre. Este índice permite ejecutar consultas de intersección y proximidad que son necesarias para los mapas coropléticos: dado un punto, la API localiza la zona correspondiente mediante una consulta `$geoIntersects` en lugar de recorrer todos los documentos de la colección. El índice `2dsphere` requiere que la geometría cumpla la especificación GeoJSON RFC 7946, lo que impone una restricción de calidad sobre los datos geográficos que se ingestan.

La jerarquía territorial country › region › province › municipality se modela como una relación autorreferencial dentro de la misma colección mediante el campo `parentCode`: un municipio apunta al código de su provincia, una provincia al de su comunidad autónoma (`region`) y esta al del país. Este diseño evita la necesidad de colecciones separadas por nivel territorial y simplifica las consultas de agregación por nivel.

La normalización de los códigos territoriales es una decisión de diseño con consecuencias transversales: todos los registros de `price_series` y de las colecciones opcionales que referencian una zona lo hacen mediante el código INE almacenado en `geodata.code`. Esta normalización garantiza la coherencia de las consultas cruzadas entre fuentes de datos con distintas procedencias.

==== Series de precios: `price_series`

La colección `price_series` almacena los valores de los indicadores de mercado de forma desagregada por zona, indicador, periodicidad y fuente. Cada documento representa una observación: el código de la zona (`geoCode`, referencia a `geodata.code`), el indicador (`rent`, `sale`, `household_income`, `hpi` o `cpi`), la unidad de medida (`eur_month` para el alquiler mensual, `eur_m2` para el precio por metro cuadrado, `eur_year` para la renta anual de los hogares e `index` para los índices), el año, el periodo (1–4 en las series trimestrales y 0 en las anuales), la periodicidad, el valor numérico, la fuente de procedencia (`MIVAU`, `INE` o `Catastro`) y el conjunto de datos de origen (`dataset`). La implementación final se describe en la @sec:impl-api.

Todos los indicadores comparten esta misma estructura, de modo que la capacidad adquisitiva se calcula combinando series de la misma colección y no mediante una colección específica de salarios. La renta se almacena con `indicator: "household_income"` y `unit: "eur_year"`. Procede del Atlas de distribución de renta de los hogares del INE (tabla 53689), que ofrece la renta neta media por hogar con periodicidad anual (`period: 0`) para España, comunidades autónomas y provincias. El índice de precios de consumo se guarda como `indicator: "cpi"` y `unit: "index"`, con la media anual de los valores mensuales (base 2021 = 100), y se emplea en el indicador de tensión. El índice de precios de vivienda (`hpi`) es trimestral. Un documento de renta tiene, por ejemplo, la forma siguiente:

```json
{ "geoCode": "CA13", "indicator": "household_income", "unit": "eur_year",
  "periodicity": "A", "year": 2022, "period": 0, "value": 38250.12,
  "source": "INE", "dataset": "ine-adrh" }
```

La comparación entre precios y renta se realiza en la API y en la capa de visualización a partir de índices con año base común (alquiler e ingresos), sin duplicar datos en el almacenamiento. Esta decisión evita mantener una tabla derivada, pero implica que la renta solo está disponible con la granularidad territorial de la fuente, por lo que la comparación a escala municipal no es posible con los datos actuales.

La integridad de las observaciones se garantiza mediante índices, definidos por el proceso ETL al cargar los datos (@tbl:indices-mongodb). El índice único compuesto `series_unique` sobre (`geoCode`, `indicator`, `unit`, `periodicity`, `year`, `period`, `source`) impide que existan dos observaciones con la misma clave, y coincide exactamente con la clave de deduplicación de la fase de transformación y con el filtro de las operaciones _upsert_ de la carga. El campo `dataset` no forma parte de la clave, porque describe la procedencia concreta y no la identidad de la observación. Un segundo índice (`indicator`, `year`, `period`) acelera las consultas por indicador y fecha utilizadas en los mapas coropléticos y en las instantáneas por periodo. Las series históricas de una zona se resuelven con el prefijo `geoCode` del índice único.

#figure(
  table(
    columns: (auto, auto, 1fr),
    align: (left, left, left),
    table.header([*Colección*], [*Índice*], [*Campos y propósito*]),
    [`geodata`], [`code_unique` (único)], [`code`; identidad de la zona],
    [`geodata`], [`level_parent`], [`level`, `parentCode`; listados jerárquicos por nivel y zona superior],
    [`geodata`], [`geometry_2dsphere`], [`geometry`; consultas `$geoIntersects`],
    [`price_series`], [`series_unique` (único compuesto)], [`geoCode`, `indicator`, `unit`, `periodicity`, `year`, `period`, `source`; unicidad de cada observación],
    [`price_series`], [`indicator_year_period`], [`indicator`, `year`, `period`; instantáneas por indicador y fecha],
  ),
  caption: [Índices de las colecciones `geodata` y `price_series`, creados por el proceso ETL.],
) <tbl:indices-mongodb>

Esta granularidad de almacenamiento —un documento por observación— facilita la agregación por periodos y la comparación entre zonas con una sola consulta de tipo `$group` en el pipeline de agregación de MongoDB, sin necesidad de transformaciones en el backend más allá de la serialización de los resultados.

=== Colecciones de ampliación futura (opcional)

Las dos colecciones descritas en esta subsección corresponden a funcionalidades identificadas en el estudio del público objetivo (@sec:publico-objetivo) como de alta demanda —el 82,5 % de los encuestados declaró disposición a reportar, y el 92,5 % valoró útil un sistema de reseñas—, pero que quedan fuera del alcance del MVP por su mayor coste de implementación y moderación. Su inclusión en el modelo de datos responde a una decisión de planificación prospectiva: definir el esquema desde esta fase evita migraciones disruptivas si se decide incorporar estas funcionalidades en iteraciones posteriores.

==== Reportes ciudadanos: `reports`

La colección `reports` almacenaría las denuncias de irregularidades en el mercado de la vivienda enviadas por usuarios registrados. Cada documento incluye la referencia al usuario que lo redacta (`authorId`, FK hacia `user._id`), el código de la zona territorial (`geoCode`, FK hacia `geodata.code`), la categoría de la irregularidad, el texto descriptivo, una geometría de tipo GeoJSON Point con índice `2dsphere` para la ubicación precisa del inmueble denunciado, el estado de moderación (`pending`, `approved` o `rejected`, con índice para facilitar el filtrado en el panel de administración) y la marca temporal de envío.

La presencia de un campo de geometría puntual (`location`) independiente del campo `geoCode` permite representar la localización exacta del inmueble dentro de la zona administrativa, lo que resulta útil para los mapas de densidad de reportes previstos como funcionalidad de la sección _Reportes y reseñas_ del sitemap (@sec:arquitectura-informacion).

==== Reseñas de agentes inmobiliarios: `reviews`

La colección `reviews` almacenaría las valoraciones de usuarios sobre agencias inmobiliarias. Cada documento incluye la referencia al usuario autor (`authorId`, FK hacia `user._id`), el nombre de la agencia reseñada con índice para búsquedas por nombre, la valoración numérica en escala 1–5, el texto de la reseña, el estado de moderación y la marca temporal de envío. A diferencia de los reportes, las reseñas no tienen componente geoespacial: el campo de búsqueda principal es el nombre de la agencia, que actúa como identificador de facto en ausencia de un registro oficial de agentes inmobiliarios en España.

=== Tabla resumen de colecciones

La @tbl:colecciones-mongodb sintetiza las colecciones, su pertenencia al núcleo o a la ampliación futura, los campos más relevantes y los índices.

#figure(
  table(
    columns: (auto, auto, 1fr, auto),
    align: (left, center, left, left),
    table.header(
      [*Colección*],
      [*Alcance*],
      [*Campos principales*],
      [*Índices*],
    ),
    [`user`, `session`, `account`, `verification`], [MVP], [Gestionadas por Better Auth: `user` (`email` UK, `role`, `banned`, `emailVerified`), sesiones del servidor y _tokens_ de enlace mágico], [`user.email` único; `session.token` único, `userId` y caducidad automática (TTL); `verification` con caducidad (TTL)],
    [`geodata`], [MVP], [`code` (UK), `level`, `name`, `parentCode` (FK), `geometry` (GeoJSON), `properties`], [`code` único; `level` + `parentCode`; `geometry` (2dsphere)],
    [`price_series`], [MVP], [`geoCode` (FK), `indicator`, `unit`, `periodicity`, `year`, `period`, `value`, `source`, `dataset`], [Único compuesto (@tbl:indices-mongodb); `indicator` + `year` + `period`],
    [`reports`], [Opcional], [`authorId` (FK), `geoCode` (FK), `category`, `description`, `location` (GeoJSON Point), `status`, `createdAt`], [`status`; `location` (2dsphere)],
    [`reviews`], [Opcional], [`authorId` (FK), `agencyName`, `rating`, `comment`, `status`, `createdAt`], [`agencyName`; `status`],
  ),
  caption: [Resumen de las colecciones MongoDB de la plataforma. Las colecciones de ampliación futura (_reports_ y _reviews_) están fuera del MVP y se incluyen en el modelo con carácter prospectivo.],
) <tbl:colecciones-mongodb>

=== Pipeline de ingesta de datos (ETL)

Los datos que alimentan la colección `price_series` y la colección `geodata` no son introducidos manualmente: proceden de fuentes de datos abiertas de la Administración española y se incorporan mediante un proceso de extracción, transformación y carga (ETL) implementado como proceso independiente de la API.

Las fuentes principales son tres. El Ministerio de Vivienda y Agenda Urbana (MIVAU) publica el Sistema Estatal de Referencia del Precio del Alquiler de la Vivienda (SERPAVI) con precios de alquiler anuales desagregados por municipio, a partir de contratos declarados @mivau_serpavi, y publica además el valor tasado de la vivienda libre. La implementación efectiva del proceso se describe en la @sec:impl-etl. El Instituto Nacional de Estadística (INE) proporciona datos censales, indicadores demográficos y series de indicadores de mercado de vivienda. El Catastro publica datos abiertos sobre usos del suelo y superficie de inmuebles. Como fuente complementaria de contraste se contempla la consulta puntual de portales inmobiliarios mediante acceso a sus páginas públicas, únicamente dentro del marco legal vigente: exclusivamente sobre contenido accesible sin autenticación, sin evadir medidas técnicas de control de acceso ni mecanismos de limitación de frecuencia de peticiones.

El proceso ETL se estructura en tres fases. En la fase de extracción se obtienen los ficheros en los formatos que distribuye cada fuente: CSV y Excel para SERPAVI e INE, y GeoJSON para las geometrías territoriales del IGN. En la fase de transformación se aplican las siguientes operaciones: normalización de los códigos territoriales al estándar INE de cinco dígitos para municipios; validación de la integridad de las geometrías GeoJSON conforme a la especificación RFC 7946 antes de su inserción en MongoDB; conversión de unidades monetarias a formato decimal normalizado; y eliminación de duplicados por la clave compuesta (`geoCode`, `indicator`, `unit`, `periodicity`, `year`, `period`, `source`), respaldada por el índice único `series_unique`. En la fase de carga se insertan los documentos normalizados en MongoDB, utilizando operaciones de tipo _upsert_ para garantizar la idempotencia del proceso: si un registro ya existe con la misma clave compuesta, se reemplaza en lugar de crear un duplicado, y el índice único garantiza en la base de datos lo que la transformación ya aplica en el proceso.

La idempotencia del proceso ETL es una propiedad de diseño deliberada: permite ejecutar el proceso periódicamente para incorporar nuevas publicaciones de datos sin riesgo de duplicar registros, y simplifica la recuperación ante fallos parciales en mitad de una carga.

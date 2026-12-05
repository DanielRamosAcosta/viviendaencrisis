== Proceso ETL y datos abiertos <sec:impl-etl>

El proceso de extracción, transformación y carga (ETL) se ha implementado como un paquete independiente (`apps/etl`) que descarga datos reales de la Administración, los normaliza al contrato compartido y los carga en MongoDB. La @fig:etl-pipeline resume el flujo. Este diseño materializa lo previsto en la sección @sec:modelo-datos, con las adaptaciones que se describen a continuación.

#page(flipped: true, header: none, margin: (x: 1.5cm, top: 1.5cm, bottom: 2cm))[
  #figure(
  image("/images/etl-pipeline.png", width: 100%, height: 15.5cm, fit: "contain"),
  caption: [Flujo del proceso ETL, desde las fuentes oficiales hasta la base de datos y la copia de geometrías a la aplicación web.],
) <fig:etl-pipeline>
]

=== Fuentes integradas

La @tbl:impl-fuentes recoge los conjuntos de datos integrados. Todos son datos abiertos publicados por organismos oficiales y reutilizables conforme a la Ley 37/2007 sobre reutilización de la información del sector público, citando la fuente. El inventario completo, con las URL de descarga, las licencias y las transformaciones, se mantiene en el fichero `data/SOURCES.md` del repositorio y se resume en el anexo de recursos de terceros (@anexo:recursos-terceros).

#figure(
  table(
    columns: (auto, 1.2fr, 1.5fr, auto, auto),
    align: (left, left, left, left, right),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Conjunto*], [*Indicador y periodicidad*], [*Niveles territoriales*], [*Periodo*], [*Filas*]),
    [Valor tasado de vivienda libre @mivau_valor_tasado], [Venta, euros por m², trimestral], [España, 19 regiones, 52 provincias], [1995–2026], [8.910],
    [Valor tasado, municipios > 25.000 hab. @mivau_valor_tasado], [Venta, euros por m², trimestral], [297 municipios], [2005–2026], [24.861],
    [SERPAVI @mivau_serpavi], [Alquiler, euros por m² y euros al mes, anual], [19 regiones, 52 provincias, 2.616 municipios], [2011–2024], [59.280],
    [IPV, tabla 25171 @ine_ipv_25171], [Índice de precios de vivienda, trimestral], [España, 19 regiones], [2007–2025], [1.520],
    [ADRH, tabla 53689 @ine_adrh_53689], [Renta neta media por hogar, anual], [España, 19 regiones, 52 provincias], [2015–2024], [691],
    [IPC, tabla 50913 @ine_ipc_50913], [Índice general, media anual, base 2021], [España, 19 regiones], [2009–2025], [340],
    [Padrón, tabla 29005 @ine_padron_29005], [Población (propiedad de `geodata`)], [8.138 municipios], [2026], [—],
  ),
  caption: [Conjuntos de datos integrados por el proceso ETL. Total: 95.602 observaciones en `price_series`.],
) <tbl:impl-fuentes>

La integración de las fuentes difiere en un aspecto de lo previsto en el diseño: el Catastro no se ha incorporado a la beta. Los datos de uso y superficie del Catastro no eran necesarios para los indicadores del MVP, de modo que se priorizaron las series de precios, renta e inflación, y se consigna como línea de trabajo futuro. Asimismo, el sondeo de portales inmobiliarios previsto como contraste complementario no se ha implementado.

=== Adaptadores y normalización

Cada fuente dispone de un adaptador (`transformers/mivau.ts`, `transformers/ine.ts` y `transformers/geometries.ts`) que convierte el formato original en observaciones del contrato compartido. Los ficheros de Excel del Ministerio se leen detectando las filas de año y de trimestre, y las tablas del INE se obtienen a través de su API Tempus en formato JSON. En la fase de extracción se registran la fecha, el tamaño y la huella SHA-256 de cada descarga en un manifiesto, de modo que la procedencia de cada dato es auditable.

La normalización más delicada afecta a los códigos territoriales. Las tablas del Ministerio identifican las zonas por su nombre y no por un código, por lo que se asocian con los códigos INE mediante una tabla de alias y, para los municipios, mediante el Padrón: primero dentro de la provincia y, si no hay coincidencia, por correspondencia nacional única, normalizando tildes y artículos. Se resolvieron a mano ocho equivalencias (por ejemplo, «Mahón» con Maó) y no quedó ningún nombre sin asociar. Para las siete comunidades uniprovinciales, el valor se publica una sola vez y se asigna tanto a la región como a su única provincia, por tratarse del mismo territorio.

Los principios aplicados a los datos son dos: no se interpola ni se imputa ningún valor, y lo que falta en el origen falta también en la base de datos. Las celdas marcadas como no representativas se omiten, y cada observación se valida con el esquema `PriceObservation` antes de escribirse. Para la serie de alquiler de SERPAVI se emplea la tipología de vivienda en edificio colectivo, la más habitual en el mercado de arrendamiento, y se cargan la mediana de renta por metro cuadrado y la mediana de renta mensual de la vivienda.

=== Geometrías y niveles de detalle

Las geometrías proceden de las líneas límite municipales del Instituto Geográfico Nacional (edición de 2020, licencia CC BY 4.0) @ign_lineas_limite_2020, obtenidas a partir de la copia que distribuye el Ministerio, que se limita a reproyectarla a Web Mercator y a añadir el código INE de cada municipio, dado que el centro de descargas del IGN exige aceptar la licencia de forma interactiva. Se procesan con mapshaper: se reproyectan a WGS84, se filtran por código de municipio y se simplifican con el algoritmo de Visvalingam. Las provincias y las regiones se obtienen disolviendo los municipios ya simplificados, de modo que todas las fronteras coinciden.

Para equilibrar precisión y peso se generan dos niveles de detalle (_levels of detail_), que se resumen en la @tbl:impl-geometrias. La vista nacional emplea una tolerancia de unos 200 m, y la vista de una provincia, de unos 40 m, cargada bajo demanda cuando la persona usuaria profundiza en el mapa. Las geometrías se almacenan en `geodata`, donde sirven a las consultas de localización, y además se publican como ficheros TopoJSON estáticos, mucho más compactos que GeoJSON, que se copian a la aplicación web durante la compilación.

#figure(
  table(
    columns: (1.6fr, auto, auto, auto),
    align: (left, right, right, right),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Fichero*], [*Tolerancia*], [*Entidades*], [*Tamaño*]),
    [`regions.topojson`], [≈ 200 m], [19], [131 KB],
    [`provinces.topojson`], [≈ 200 m], [52], [195 KB],
    [`municipalities.topojson`], [≈ 200 m], [8.131], [2,7 MB],
    [`municipalities/{provincia}.topojson` (52 ficheros)], [≈ 40 m], [8.131 en total], [≤ 292 KB cada uno],
  ),
  caption: [Geometrías generadas y sus dos niveles de detalle.],
) <tbl:impl-geometrias>

=== Carga, volumen e índices

La fase de carga realiza operaciones de _upsert_ por lotes (`bulkWrite`), por lo que es idempotente, y crea los índices del contrato: `code` único, `level` con `parentCode`, e índice `2dsphere` sobre la geometría en `geodata`; y una clave única compuesta por zona, indicador, unidad, periodicidad, año, periodo y fuente, más un índice por indicador, año y periodo en `price_series`. Las geometrías que el índice `2dsphere` rechaza por autointersecciones introducidas en la simplificación se reparan mediante una unión de polígonos; se repararon 17 y ninguna quedó nula.

El resultado cargado en MongoDB Atlas es de 8.210 territorios y 95.602 observaciones. El tamaño de la base de datos es de unos 52 MB de datos y 17 MB de índices, con unos 27 MB de almacenamiento tras la compresión, muy por debajo del límite de 512 MB del clúster gratuito M0, que se computa sobre los documentos sin comprimir más sus índices @mongodb_atlas_free_limits_2026. Siete municipios creados después de 2020 y el total nacional carecen de geometría y, por tanto, no pueden dibujarse en el mapa. El proceso se valida con una batería de pruebas unitarias (43 en la entrega del ETL) que cubre, entre otros aspectos, la normalización de nombres y la media anual del IPC.

=== Huecos de cobertura y renta municipal

Algunos huecos del origen condicionan lo que la plataforma puede mostrar. El valor tasado de venta solo se publica para municipios de más de 25.000 habitantes. SERPAVI cubre unos 2.600 municipios con suficientes contratos declarados, no dispone de total nacional, y País Vasco y Navarra, con régimen foral, solo tienen años recientes. El índice IPV únicamente existe para el total nacional y las regiones.

El caso más relevante es la renta de los hogares a nivel municipal, que no se ha podido integrar. El INE la publica en 52 tablas provinciales que mezclan municipios, distritos y secciones censales, y su API rechaza la descarga por restricciones de volumen incluso filtrando el indicador; la descarga completa en CSV supera los 400 MB por provincia. Como consecuencia, los indicadores que dependen de la renta (esfuerzo del alquiler y años de renta para comprar) solo se calculan para España, regiones y provincias. Esta limitación se traslada a la interfaz, que lo indica de forma explícita (@sec:impl-frontend), y se recoge como trabajo futuro.

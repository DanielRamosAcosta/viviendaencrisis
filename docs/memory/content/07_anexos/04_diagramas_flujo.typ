== Diagramas de flujo de usuario <anexo:diagramas-flujo>

A continuación se recogen los once diagramas de flujo de usuario diseñados a partir del sitemap v1.2 (@fig:sitemap) y de las personas usuarias definidas en @sec:personas-usuarias. Cada diagrama modela un recorrido completo, con su _happy path_ y sus _unhappy paths_. Primero se presentan los siete flujos del MVP y, a continuación, los cuatro flujos de diseño de ampliación futura. La descripción metodológica y la tabla resumen se encuentran en @sec:diagrama-flujo.

=== Flujos del MVP

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-01-exploracion-precios.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 1 — Evolución de precios. El usuario ajusta indicador, zonas (máximo cinco) y periodo, y obtiene un gráfico de líneas con resumen de tendencia, tabla y fuente. Contempla los _unhappy paths_ de ausencia de datos y de error del servicio.],
  ) <fig:flow-exploracion-precios>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-02-comparativa-zonas.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 2 — Comparativa entre zonas. Comparativa precargada con cuatro comunidades autónomas, a la que se añaden zonas hasta un máximo de cinco. Contempla los _unhappy paths_ de ausencia total y parcial de datos.],
  ) <fig:flow-comparativa-zonas>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-03-mapa-precios.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 3 — Mapa de precios y ficha de zona. Cambio de indicador y nivel territorial con aviso de disponibilidad, y panel de detalle con enlaces a evolución, comparativa y ficha de municipio.],
  ) <fig:flow-mapa-precios-anexo>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-04-ficha-municipio.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 4 — Ficha de municipio. Localización por buscador o por ubicación del navegador. Contempla los _unhappy paths_ de búsqueda sin coincidencias y de ubicación no disponible.],
  ) <fig:flow-ficha-municipio>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-05-descarga-datos.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 5 — Descarga de datos abiertos. Selección de indicador, nivel y zonas (máximo diez), rango de años opcional y descarga de un fichero CSV.],
  ) <fig:flow-descarga-datos>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-06-autenticacion.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 6 — Autenticación con enlace mágico. Envío de un enlace de un solo uso al correo electrónico y creación de la sesión. Contempla los _unhappy paths_ de correo inválido y de enlace caducado o ya utilizado.],
  ) <fig:flow-autenticacion>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-07-gestion-cuenta.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 7 — Gestión de cuenta. Edición del nombre de perfil, cierre de sesión y eliminación de cuenta con confirmación explícita.],
  ) <fig:flow-gestion-cuenta>
]

=== Diseño de ampliaciones futuras (fuera del alcance del MVP)

Los siguientes flujos corresponden al sistema de reportes ciudadanos y al de reseñas de agentes inmobiliarios, que no se implementan en el MVP.

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-08-reporte-irregularidad.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 8 — Reporte de irregularidad. Autenticación, aviso de anonimato, formulario en tres pasos, detección de duplicados y cola de moderación con tres resoluciones.],
  ) <fig:flow-reporte-irregularidad-anexo>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-09-resena-agente.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 9 — Reseña de agente inmobiliario. Búsqueda del agente, formulario de valoración y publicación.],
  ) <fig:flow-resena-agente>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-10-consultar-reportes.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 10 — Consultar reportes. Lista y mapa de reportes aprobados con filtros por zona y tipo de irregularidad.],
  ) <fig:flow-consultar-reportes>
]

#page(header: none, footer: none, margin: 2cm)[
  #figure(
    image("/images/user-flows/flow-11-consultar-resenas.png", width: 100%, height: 17cm, fit: "contain"),
    caption: [Flujo 11 — Consultar reseñas. Búsqueda de agente, reseñas con filtros y valoración de su utilidad.],
  ) <fig:flow-consultar-resenas>
]

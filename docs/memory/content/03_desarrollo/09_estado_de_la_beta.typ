== Estado de la versión beta <sec:impl-beta>

La versión beta se encuentra disponible públicamente en `https://viviendaencrisis.com`. Dado que el acceso es sin contraseña, no existen credenciales que compartir en este documento ni en el repositorio: el acceso del tribunal al panel de administración se concede desde el propio panel a la dirección de correo electrónico que se indique, y se utiliza mediante un enlace mágico enviado a esa dirección (@sec:impl-auth).

Algunas redes corporativas bloquean los dominios de registro muy reciente, por lo que el sitio puede no resolverse desde ellas. En ese caso, la aplicación está disponible en la dirección alternativa del proveedor, `https://viviendaencrisis0af3b1f1-web.functions.fnc.fr-par.scw.cloud`, que sirve el mismo contenido. Además, al usar contenedores con escala a cero, la primera petición tras un periodo de inactividad puede tardar varios segundos en responder.

=== Funcionalidades operativas frente al MVP

La @tbl:impl-mvp contrasta las funcionalidades núcleo comprometidas en el MVP con su estado. Todas las comprometidas están operativas en producción, y se han añadido otras no previstas inicialmente, vinculadas a los indicadores de asequibilidad y de tensión del mercado.

#figure(
  table(
    columns: (1.6fr, auto, 1.6fr),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Funcionalidad*], [*Estado*], [*Observaciones*]),
    [Evolución temporal de precios], [Operativa], [`/prices/evolution`; hasta cinco zonas],
    [Comparativas entre zonas y precio por m²], [Operativa], [`/prices/compare` y `/prices/ranking`],
    [Mapas coropléticos por región y municipio], [Operativa], [También por provincia; capa de zonas tensionadas],
    [Autenticación con dos roles], [Operativa], [Enlace mágico; roles dinámicos con salvaguardas],
    [Panel de administración y gestión de usuarios], [Operativa], [Concesión de rol, bloqueo y eliminación],
    [Datos y visualizaciones sin registro], [Operativa], [Toda la información pública es accesible sin cuenta],
    [Asequibilidad, alquiler frente a renta y zonas tensionadas], [Añadida], [No prevista en el MVP; con salvedades metodológicas],
    [Explorador de municipios y exportación CSV], [Añadida], [`/data/explorer` y `/data/download`],
    [Sistema de reportes ciudadanos], [No implementada], [Desarrollo futuro opcional],
    [Sistema de reseñas inmobiliarias], [No implementada], [Desarrollo futuro opcional],
  ),
  caption: [Estado de las funcionalidades frente al MVP comprometido.],
) <tbl:impl-mvp>

=== Limitaciones conocidas

Las limitaciones de la beta, ya mencionadas en las secciones anteriores, son las siguientes:

- La cobertura municipal es parcial: el valor tasado de venta solo existe para municipios de más de 25.000 habitantes, SERPAVI cubre unos 2.600 municipios y siete municipios carecen de geometría.
- La renta de los hogares solo está disponible hasta el nivel provincial, por lo que el esfuerzo del alquiler y los años de renta no se calculan por municipio.
- El alquiler procede de SERPAVI y su último año es 2024, por lo que retrasa respecto al mercado; el IPV solo existe por regiones.
- La capa de zonas tensionadas es una aproximación con las salvedades expuestas en la @sec:impl-indicadores, y no equivale a una declaración oficial.
- El Catastro y el sondeo de portales inmobiliarios no se han integrado.
- El proceso ETL no registra sus ejecuciones, por lo que el panel no puede mostrar la fecha de la última carga, y la carga se lanza de forma manual.
- Los sistemas de reportes y reseñas no están implementados.
- La base de datos gratuita M0 y los contenedores con escala a cero no garantizan una disponibilidad continuada.

El vídeo de demostración, de duración máxima de cinco minutos, acompaña a esta memoria como entregable independiente.

== Definición del diagrama de flujo de la aplicación <sec:diagrama-flujo>

El sitemap v1.2 (@sec:arquitectura-informacion) establece la estructura de la información y los destinos de navegación de la plataforma, pero no describe la lógica de interacción que un usuario sigue para completar una tarea concreta. Los diagramas de flujo de usuario cubren ese nivel de detalle: modelan los recorridos paso a paso, las decisiones que el sistema plantea al usuario, los estados intermedios y las bifurcaciones hacia situaciones de error o de recuperación. Su elaboración en esta fase, con anterioridad al prototipado, permite identificar y resolver inconsistencias de diseño antes de que se materialicen en pantallas concretas, reduciendo el coste de las correcciones posteriores.

Los once diagramas elaborados parten de las cinco personas usuarias definidas en @sec:personas-usuarias. Cada flujo responde a la pregunta de qué recorrido seguiría una persona concreta para satisfacer una necesidad de su perfil: Marina Delgado consultando si el precio de su alquiler es razonable, Alejandro Ruiz descargando una serie de datos para un informe, o Antonio García tratando de entender cómo ha evolucionado el precio en su barrio sin formación técnica previa.

Los flujos se agrupan en dos bloques claramente diferenciados. Los siete primeros corresponden a las funcionalidades del producto mínimo viable (MVP) que se implementan en la plataforma: visualización de precios, comparativas, mapas, ficha de municipio, descarga de datos, autenticación y gestión de cuenta. Los cuatro últimos recogen el diseño de las ampliaciones futuras (reportes ciudadanos y reseñas), que se mantienen como referencia para iteraciones posteriores. Todos los diagramas contemplan el recorrido exitoso (_happy path_) y los principales estados de error o recuperación (_unhappy paths_), en coherencia con la indicación metodológica de la profesora responsable de la asignatura.

#figure(
  table(
    columns: (1fr, auto, auto, 1fr),
    align: (left, center, center, left),
    table.header(
      [*Flujo*],
      [*Ámbito*],
      [*Sesión*],
      [*Personas principales*],
    ),
    table.cell(colspan: 4, fill: luma(235))[*MVP*],
    [1. Evolución de precios],            [MVP],         [No],  [Marina Delgado, Pablo Navarro, Antonio García],
    [2. Comparativa entre zonas],         [MVP],         [No],  [Pablo Navarro, Marina Delgado],
    [3. Mapa de precios y ficha de zona], [MVP],         [No],  [Marina Delgado, Antonio García],
    [4. Ficha de municipio],              [MVP],         [No],  [Marina Delgado, Antonio García],
    [5. Descarga de datos abiertos],      [MVP],         [No],  [Alejandro Ruiz, Elena Marín, Pablo Navarro],
    [6. Autenticación (enlace mágico)],   [MVP],         [—],   [Todos los perfiles],
    [7. Gestión de cuenta],               [MVP],         [Sí],  [Marina Delgado, Alejandro Ruiz],
    table.cell(colspan: 4, fill: luma(235))[*Diseño de ampliación futura*],
    [8. Reporte de irregularidad],        [Futuro],      [Sí],  [Marina Delgado, Alejandro Ruiz],
    [9. Reseña de agente inmobiliario],   [Futuro],      [Sí],  [Marina Delgado, Alejandro Ruiz],
    [10. Consultar reportes y mapa],      [Futuro],      [No],  [Antonio García, Marina Delgado, Alejandro Ruiz],
    [11. Consultar reseñas de agentes],   [Futuro],      [No],  [Marina Delgado, Antonio García],
  ),
  caption: [Resumen de los diagramas de flujo de usuario de la plataforma Vivienda en Crisis. La columna «Sesión» indica si el flujo requiere sesión activa («Sí»), si es accesible sin registro («No») o si actúa como soporte de otros flujos («—»).],
) <tbl:flujos-usuario>

=== Flujos del MVP

*Flujo 1 — Evolución de precios.* El punto de entrada es la sección _Precios_, vista _Evolución_. La persona ajusta el indicador (venta o alquiler en euros por metro cuadrado, alquiler mensual o índice de precios), las zonas, hasta un máximo de cinco, y el periodo. El resultado es un gráfico de líneas acompañado de un resumen de tendencia, una tabla de datos equivalente y la fuente. Los _unhappy paths_ son la ausencia de datos para la zona o el periodo, con aviso informativo, y el error del servicio de datos.

*Flujo 2 — Comparativa entre zonas.* La vista _Comparar_ se presenta precargada con cuatro comunidades autónomas. La persona añade o quita zonas, hasta un máximo de cinco, y elige la medida de comparación. El sistema muestra barras con el último valor disponible, series superpuestas y una tabla comparativa. Si alguna zona carece de datos, un aviso las identifica y la comparativa continúa con las restantes; si ninguna tiene datos, se muestra un aviso y se permite modificar la selección.

*Flujo 3 — Mapa de precios y ficha de zona.* Se describe en detalle más adelante, como flujo de referencia del documento.

*Flujo 4 — Ficha de municipio.* La entrada es el explorador de la sección _Datos abiertos_. La persona localiza el municipio escribiendo su nombre en un buscador con sugerencias o mediante la opción _Cerca de mí_, que solicita la ubicación al navegador. La ficha resultante muestra los últimos valores de venta y alquiler, la variación anual, un minigráfico de tendencia y un mapa de situación. Los _unhappy paths_ son la búsqueda sin coincidencias y la ubicación no disponible o denegada, que devuelven a la persona al buscador. Desde la ficha se accede a la evolución del municipio (Flujo 1) o a su descarga (Flujo 5).

*Flujo 5 — Descarga de datos abiertos.* La persona elige el indicador y el nivel territorial compatible (país, comunidad autónoma, provincia o municipio), selecciona hasta diez zonas y, opcionalmente, un rango de años, y descarga un fichero CSV con la selección. No se ofrece la descarga hasta que se ha elegido al menos una zona. Al finalizar, se dispone de un acceso a la página de fuentes y metodología. No se requiere sesión en ningún paso.

*Flujo 6 — Autenticación.* Flujo transversal invocado al acceder a una ruta protegida. La persona introduce su correo electrónico, el sistema envía un enlace de un solo uso y, al abrirlo, crea una sesión en el servidor almacenada en una _cookie_ HttpOnly. Los _unhappy paths_ son el correo con formato inválido, el reenvío del enlace tras un tiempo de espera y el enlace caducado o ya utilizado, que permite solicitar uno nuevo. La implementación se detalla en la sección @sec:seguridad.

*Flujo 7 — Gestión de cuenta.* Accesible desde _Mi cuenta_ con sesión activa. La persona consulta los datos de su sesión, edita su nombre de perfil, cierra la sesión o elimina su cuenta tras una confirmación explícita en un diálogo. Las personas con rol de administración disponen además del acceso al panel de administración.

=== Flujo de referencia: mapa de precios y ficha de zona

El Flujo 3 se selecciona como diagrama representativo porque reúne las decisiones de diseño más relevantes del núcleo del MVP. Combina una vista cartográfica con dos controles interdependientes (indicador y nivel territorial), una comprobación de disponibilidad que explica al usuario por qué un indicador no está publicado en un nivel determinado, y un panel lateral que conecta el mapa con el resto de flujos de consulta.

La persona accede a la vista _Mapa_ de la sección _Precios_, que muestra un mapa coroplético por provincias para el indicador por defecto. Puede cambiar el indicador (venta o alquiler en euros por metro cuadrado, alquiler mensual, índice de precios o zonas tensionadas) o el nivel territorial. Cuando la fuente no publica la combinación elegida, un aviso explica la causa y el mapa se mantiene. Si la combinación existe, se repintan el mapa y la leyenda. Al pulsar una zona, un panel lateral presenta el último valor, la variación anual, la posición en el ranking y la tendencia, con enlaces a la evolución, la comparativa y la ficha del municipio.

#figure(
  image("/images/user-flows/flow-03-mapa-precios.png", width: 80%),
  caption: [Diagrama del flujo de mapa de precios y ficha de zona (Flujo 3). El recorrido parte de la vista _Mapa_, contempla el cambio de indicador y de nivel con el aviso de disponibilidad, y la selección de una zona con su panel de detalle y los enlaces a los flujos de evolución, comparativa y ficha de municipio.],
) <fig:flow-mapa-precios>

=== Diseño de ampliaciones futuras

Los flujos 8 a 11 modelan el sistema de reportes ciudadanos y el de reseñas de agentes inmobiliarios, funcionalidades opcionales que no forman parte del alcance del MVP. Se conservan como diseño de referencia para iteraciones posteriores y se recogen íntegros en el @anexo:diagramas-flujo.

*Flujo 8 — Reporte de irregularidad.* Requiere sesión (Flujo 6). Presenta un aviso de garantías de anonimato, un formulario progresivo en tres pasos, la detección de reportes duplicados y una cola de moderación con tres resoluciones posibles (aprobación, rechazo con motivo y solicitud de información adicional), con notificaciones en cada cambio de estado. *Flujo 9 — Reseña de agente inmobiliario.* Requiere sesión; solicita una puntuación y un texto valorativo. *Flujos 10 y 11 — Consulta de reportes y de reseñas.* Flujos de solo lectura sin registro, con filtros por zona, tipo de irregularidad, puntuación y periodo, y vista de lista y de mapa en el caso de los reportes.

El conjunto completo de los once diagramas de flujo se recoge en el @anexo:diagramas-flujo.

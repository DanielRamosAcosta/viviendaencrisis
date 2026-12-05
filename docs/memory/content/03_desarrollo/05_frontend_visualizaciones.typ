== Frontend y visualizaciones <sec:impl-frontend>

La aplicación web se ha desarrollado con Next.js 16 y React 19 sobre el enrutador de aplicaciones (_App Router_). Esta sección describe su arquitectura de renderizado, el sistema de diseño, las páginas y visualizaciones implementadas, los indicadores analíticos incorporados en esta fase y las desviaciones respecto al diseño de la fase anterior.

=== Renderizado, caché e internacionalización

La aplicación activa la opción `cacheComponents` de Next.js, que combina el prerenderizado parcial con la directiva `"use cache"` @nextjs_cache_components_2026. Cada página se compone de una envoltura estática, que se sirve de inmediato, y de zonas dinámicas dentro de fronteras `Suspense` que se transmiten cuando los datos están disponibles. Los datos se obtienen en funciones de servidor con `"use cache"`, `cacheLife` (horas o días) y `cacheTag`, y se validan con los esquemas compartidos. Cuando la API no está disponible, por ejemplo durante la compilación, el resultado se cachea apenas unos segundos y se muestra un aviso de contingencia, para no fijar un estado erróneo.

Los filtros de las páginas de gráficos son formularios GET reales, de modo que funcionan sin JavaScript, y su estado vive en la URL, lo que permite compartir enlaces y utilizar el historial del navegador. Con JavaScript, cada cambio actualiza la URL dentro de una transición y se atenúa el contenido mientras se renderiza en el servidor. Todos los textos se gestionan con next-intl en español y en inglés, con espacios de nombres sincronizados por idioma.

=== Sistema de diseño y componentes accesibles

El estilo gráfico constructivista definido en la propuesta gráfica (@sec:propuesta-grafica) se tradujo en un sistema de diseño documentado en el fichero `DESIGN.md` de la aplicación, elaborado con la habilidad _impeccable_ de Claude Code, que además proporciona un detector automático de antipatrones visuales utilizado en la integración continua (@sec:impl-testing). El sistema define _tokens_ semánticos de color, tipografía, espaciado y movimiento; texturas de papel generadas con SVG y semitonos en CSS, sin imágenes de mapa de bits; y una tipografía de títulos (Russo One) que sustituyó a la inicialmente prevista tras comprobar que no se podía acreditar su licencia.

Sobre esos _tokens_ se construyó un conjunto de componentes propios (`components/ui`) diseñado para la accesibilidad desde el origen: botones y tarjetas con objetivos de al menos 44 píxeles, tablas de datos con cabeceras de ámbito y región de desplazamiento enfocable, campos de formulario con `aria-describedby` y `aria-invalid` conectados automáticamente, avisos con `role="status"` o `role="alert"` según su urgencia, y estados de carga que respetan la preferencia de movimiento reducido. Cada gráfico se acompaña de un componente `ChartDataDetails` que ofrece sus datos en una tabla, en cumplimiento de lo establecido en la @sec:accesibilidad. Se verificó que el color rojo sobre fondo negro cumple el contraste AA mediante un tono específico.

=== Páginas y rutas

La @tbl:impl-paginas resume las rutas implementadas. Las páginas de cuenta y administración no se indexan, y existen mapa del sitio, `robots.txt`, metadatos y datos estructurados en las páginas de contenido.

#figure(
  table(
    columns: (auto, 1fr),
    align: (left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Ruta*], [*Contenido*]),
    [`/`], [Portada con cuatro estadísticas en vivo (precio de venta nacional, índice IPV, mayor alquiler regional y años de renta para comprar), banda de asequibilidad y fuentes.],
    [`/prices/evolution`], [Series de hasta cinco zonas con indicador y rango de años.],
    [`/prices/compare`], [Barras de venta y alquiler por zona con rentabilidad bruta, evolución relativa de base 100 y variación interanual.],
    [`/prices/map`], [Mapa coroplético con tres niveles territoriales y capa de zonas tensionadas.],
    [`/prices/ranking`], [Clasificación ordenable por nivel e indicador, con las tres zonas más caras y las tres más baratas.],
    [`/prices/affordability`], [Esfuerzo del alquiler, años de renta, tendencia alquiler frente a renta y evolución del esfuerzo.],
    [`/data/explorer`], [Explorador de municipios con búsqueda, geolocalización y ficha por municipio.],
    [`/data/download`], [Constructor de exportaciones CSV.],
    [`/data/methodology`], [Fuentes, licencias, definiciones de los indicadores, limitaciones y forma de citar.],
    [`/about/*`, `/privacy`], [Proyecto, preguntas frecuentes, glosario y política de privacidad.],
    [`/login`, `/account`, `/admin`], [Acceso, cuenta de la persona usuaria y panel de administración (@sec:impl-admin).],
  ),
  caption: [Rutas principales de la aplicación web.],
) <tbl:impl-paginas>

=== Gráficos con Recharts

Las visualizaciones temporales y comparativas se han implementado con Recharts, en lugar de las alternativas D3 y Nivo que se evaluaron en el diseño, por su integración con React y su menor coste de mantenimiento. Cada gráfico se envuelve en un elemento con `role="img"` y una etiqueta que resume la tendencia en lenguaje natural (por ejemplo, «de 2.100 €/m² en 2016-Q2 a 4.090 €/m² en 2026-Q2»), seguido de su tabla de datos. El color nunca es la única codificación: cada serie tiene un patrón de trazo y una forma de marcador propios, que se reflejan también en la leyenda, y los umbrales se rotulan como líneas con texto. Los valores se formatean según la configuración regional es-ES.

=== Mapa coroplético

El mapa de `/prices/map` se ha implementado con Leaflet y un renderizador de lienzo sin teselas: el fondo es plano y las fronteras se dibujan en negro. Esta decisión, que difiere de la propuesta de usar Mapbox o teselas de OpenStreetMap, evita enviar datos a terceros, elimina la necesidad de un aviso de consentimiento específico para el mapa y mejora la legibilidad de las clases. La @fig:impl-map muestra la vista de municipios con el valor de venta.

#figure(
  image("/images/beta/map.webp", width: 100%),
  caption: [Mapa coroplético de la versión beta (captura parcial de la página).],
) <fig:impl-map>

El mapa clasifica los valores en cinco intervalos por cuantiles, con una leyenda que indica el rango de cada clase, el número de zonas sin datos y el método de clasificación. Permite alternar entre venta en euros por m², alquiler por m², alquiler mensual e IPV (este último solo regional). La navegación territorial funciona por niveles: al elegir una provincia se carga bajo demanda su fichero de municipios (40 m de tolerancia) y, si falla, se recurre al fichero nacional filtrado. Las islas Canarias se muestran en un recuadro fijo para conservar su posición real. El estado del mapa (indicador, nivel, provincia y zona) se refleja en la URL.

La accesibilidad del mapa se resuelve con una alternativa equivalente: una tabla sincronizada con el mapa, con búsqueda insensible a tildes, selección de zona mediante botones con `aria-pressed` y carga incremental. El panel lateral muestra, para la zona seleccionada, su valor, la variación interanual expresada con palabras, su posición, un gráfico de línea reducido (_sparkline_) y enlaces a la evolución y la comparativa. Dado que el valor tasado de venta solo existe para municipios de más de 25.000 habitantes, al llegar al nivel municipal el mapa selecciona por defecto el alquiler de SERPAVI (unos 2.600 municipios), y la leyenda explica la causa de cada hueco de datos según el indicador.

=== Explorador de municipios

La página `/data/explorer` incorpora un cuadro combinado conforme a WAI-ARIA con búsqueda de municipios por nombre y navegación con flechas, _Intro_ y _Escape_. Al seleccionar un municipio se muestra una ficha con población, superficie, código INE, contexto provincial y tarjetas con el valor de venta y alquiler junto con su evolución, y un mapa de localización. El botón «Usar mi ubicación» solicita el permiso del navegador y localiza el municipio mediante `GET /api/geo/locate`; se informa expresamente de que la ubicación no se almacena y se gestionan los estados de denegación, no encontrado y error.

#figure(
  image("/images/beta/explorer.webp", width: 100%),
  caption: [Explorador de municipios con búsqueda y ficha (captura parcial).],
) <fig:impl-explorer>

=== Portada y movimiento

La portada combina una composición constructivista realizada íntegramente con CSS, sin mapas de bits: una cuña roja que corta la página en diagonal, anillos, barras y planos superpuestos, con el texto sobre una hoja opaca para conservar el contraste. Incluye una única entrada animada de los elementos decorativos, un efecto de paralaje asociado al desplazamiento mediante `animation-timeline: scroll()`, sin JavaScript, y una banda cinética con lemas. Las estadísticas se animan con un único componente cliente que muestra siempre el valor final en el renderizado del servidor, de modo que no hay saltos de diseño y los lectores de pantalla leen el valor definitivo.

Todo el movimiento está dentro de consultas `prefers-reduced-motion: no-preference`, y los efectos asociados al desplazamiento requieren además soporte del navegador (`@supports`). Las personas que solicitan movimiento reducido, o con navegadores sin soporte, ven la composición estática. Las revelaciones usan un recorte (`clip-path`) y no un cambio de opacidad, porque las comprobaciones de contraste detectaban tarjetas a medio desvanecer como incumplimientos.

=== Indicadores analíticos: asequibilidad, renta y zonas tensionadas <sec:impl-indicadores>

Además de los precios, la plataforma incorpora tres indicadores que relacionan el mercado con la capacidad económica de los hogares. Todos se calculan con datos abiertos y se publican con su metodología y sus limitaciones en `/data/methodology`.

*Asequibilidad.* El esfuerzo del alquiler es el porcentaje de la renta anual del hogar que supone el alquiler de un año, y los años de renta para comprar son el tiempo de renta que costaría adquirir 80 m². Se calculan por región y por provincia, y la página `/prices/affordability` los presenta como clasificación con una línea de referencia en el 30 %. Ambos indicadores utilizan como denominador la renta neta media por hogar del ADRH @ine_adrh_53689, lo que condiciona su interpretación, como se expone en las limitaciones metodológicas.

*Alquiler frente a renta.* La misma página muestra, por zona, un índice del alquiler y otro de la renta con base 100 en el primer año con ambos datos (2015), de modo que pueda observarse cuál ha crecido más. Un texto en lenguaje natural resume la diferencia en puntos, indicando honestamente cuál de los dos ha subido más. Por defecto se muestran la Comunitat Valenciana, Madrid y Cataluña, porque SERPAVI no publica un alquiler nacional y España carece por tanto de año base. La @fig:impl-afford recoge la tendencia.

#figure(
  image("/images/beta/afford.webp", width: 100%),
  caption: [Alquiler frente a renta con base 100 en 2015 en la página de asequibilidad (captura parcial).],
) <fig:impl-afford>

*Zonas tensionadas (aproximación).* La Ley 12/2023 por el derecho a la vivienda permite declarar una zona de mercado residencial tensionado cuando se cumple alguno de dos supuestos: que la carga media del coste del alquiler o de la hipoteca, junto con los gastos y suministros básicos, supere el 30 % de la renta media de los hogares, o que el precio haya crecido en los cinco años anteriores más de tres puntos porcentuales por encima del IPC de la comunidad autónoma @ley_vivienda_2023. La plataforma aproxima ambos criterios con datos abiertos: el criterio de precio compara el crecimiento del alquiler por metro cuadrado de SERPAVI con el del IPC del INE en el mismo periodo de cinco años, y el criterio de esfuerzo calcula el cociente entre alquiler y renta media del hogar, solo para regiones y provincias. Cada zona se clasifica como «ambos», «precio», «esfuerzo», «ninguno» o «sin datos», sin imputar valores ausentes. En provincias y municipios se emplea el IPC de la comunidad autónoma, el nivel más desagregado que publica el INE.

El mapa representa esta clasificación como capa categórica (no por cuantiles), con un aviso destacado de que se trata de una aproximación y no de la declaración oficial, una leyenda con el recuento de zonas por categoría y una tabla equivalente ordenada por gravedad. La @fig:impl-tension muestra la capa por provincias.

#figure(
  image("/images/beta/tension.webp", width: 100%),
  caption: [Capa de zonas tensionadas (aproximación) por provincias (captura parcial).],
) <fig:impl-tension>

*Resultados.* Para el periodo 2019–2024, seis de las 19 regiones y 20 de las 52 provincias cumplen el criterio de precio. La Comunitat Valenciana encabeza el exceso regional, con un crecimiento del alquiler del 31,9 % frente al 18,7 % del IPC, es decir, 13,2 puntos porcentuales de diferencia. A escala municipal destacan València ciudad, con un exceso de 21,1 puntos, y, a escala provincial, Málaga, con 12,0. Ninguna zona supera el 30 % de esfuerzo: el esfuerzo del alquiler oscila entre el 14,6 % y el 19,2 % en las regiones, y entre el 12,9 % y el 22,7 % en las provincias.

La comparación entre alquiler y renta desde 2015 (índice 100) arroja una lectura más matizada, resumida en la @tbl:impl-hallazgos. El alquiler ha crecido más que la renta en la Comunitat Valenciana (150,2 frente a 145,3), Madrid (140,4 frente a 139,5) y Cataluña (140,0 frente a 139,1), aunque en estos dos últimos casos con diferencias inferiores a un punto. En cambio, el precio de venta ha superado a la renta de forma muy marcada en Illes Balears (162,9) y Madrid (156,2).

#figure(
  table(
    columns: (1.4fr, auto, auto, 1.6fr),
    align: (left, right, right, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Zona*], [*Alquiler*], [*Renta*], [*Lectura*]),
    [Comunitat Valenciana], [150,2], [145,3], [El alquiler crece 4,9 puntos más que la renta.],
    [Comunidad de Madrid], [140,4], [139,5], [Crecimiento casi idéntico (0,9 puntos).],
    [Cataluña], [140,0], [139,1], [Crecimiento casi idéntico (0,9 puntos).],
  ),
  caption: [Índices de alquiler y de renta de los hogares (2015 = 100, último dato disponible 2024). Fuente: elaboración propia a partir de SERPAVI y de la ADRH del INE.],
) <tbl:impl-hallazgos>

*Limitaciones metodológicas.* Los resultados son una aproximación y deben leerse con cautela por cinco razones. Primera, SERPAVI procede de contratos declarados en las declaraciones tributarias, por lo que retrasa respecto al mercado (el último año es 2024) y excluye los alquileres no declarados. Segunda, la renta media de los hogares incluye a quienes no son inquilinos, como propietarios sin hipoteca, de modo que el esfuerzo de las personas arrendatarias está subestimado; que ninguna zona supere el 30 % no significa que no existan hogares con esfuerzo superior. Tercera, no se incluyen los gastos de suministros, que la ley sí computa. Cuarta, los municipios pequeños presentan un ruido estadístico elevado, y País Vasco y Navarra carecen de alquiler en 2019, por lo que no tienen criterio de precio. Quinta, la clasificación no equivale a una declaración oficial de zona tensionada, que corresponde a las administraciones competentes.

*Limitación del indicador de asequibilidad.* El esfuerzo del alquiler y los años de renta para comprar se calculan con la renta neta media por hogar del ADRH @ine_adrh_53689. La media puede aumentar aunque solo crezcan los ingresos de los hogares situados en la parte alta de la distribución, por lo que no indica si la mejora ha sido generalizada. A ello se suma la inclusión de los hogares no inquilinos, ya señalada en la segunda razón. Por su parte, el alquiler de SERPAVI @mivau_serpavi recoge todos los contratos declarados, también los antiguos y más baratos, de modo que infravalora lo que paga quien alquila hoy. Ambos sesgos hacen que el esfuerzo parezca menor del que soportan los hogares inquilinos con menos ingresos. La plataforma lo advierte mediante un aviso visible junto a la comparativa y en la página de metodología.

=== Consentimiento, analítica y observabilidad

La aplicación incorpora un aviso de consentimiento no bloqueante, con botones «Aceptar» y «Rechazar» de idéntico aspecto, cuya elección se conserva seis meses y puede reabrirse desde el pie de página. La analítica Umami Cloud, que no emplea _cookies_, solo se inyecta tras aceptar. Sentry (región de la Unión Europea) captura los errores de la aplicación y de la API con la información personal desactivada (sin cabeceras, _cookies_ ni cuerpos de petición) y la versión asociada a la revisión del código; solo está activo en producción. La página `/privacy` documenta los tratamientos conforme al RGPD y a la LOPDGDD (@sec:privacidad).

=== Desviaciones respecto al diseño

La @tbl:impl-desviaciones recoge las diferencias entre lo diseñado y lo implementado, junto con su motivo.

#figure(
  table(
    columns: (1fr, 1.2fr, 1.4fr),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Aspecto*], [*Diseño*], [*Implementación y motivo*]),
    [Visualización], [D3, Recharts o Nivo], [Recharts: integración con React y menor mantenimiento],
    [Mapas], [Leaflet o Mapbox con teselas], [Leaflet con lienzo sin teselas: sin terceros ni rastreo, y mejor lectura de las clases],
    [Fuentes], [MIVAU, INE y Catastro], [Catastro no integrado; se añaden IPC e IGN],
    [Alcance], [Reportes y reseñas opcionales], [No implementados, como desarrollos futuros opcionales],
    [Tipografía de títulos], [Propuesta inicial], [Russo One, por la imposibilidad de acreditar la licencia de la inicial],
  ),
  caption: [Desviaciones de la implementación frente al diseño.],
) <tbl:impl-desviaciones>

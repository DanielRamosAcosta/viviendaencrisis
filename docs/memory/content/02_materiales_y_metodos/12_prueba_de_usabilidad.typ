== Prueba de usabilidad <sec:prueba-usabilidad>

=== Añadir interactividad al prototipo

La transición del prototipo estático al prototipo interactivo no constituye un paso accesorio en el proceso de diseño, sino una condición necesaria para poder evaluar los flujos de usuario de forma significativa. Una colección de pantallas diseñadas de forma aislada permite verificar si cada estado de la interfaz es comprensible en sí mismo, pero no permite observar qué ocurre cuando un usuario real intenta completar una tarea que atraviesa varias pantallas en secuencia: qué etiqueta de menú elige en primer lugar, en qué punto duda o regresa, si la pantalla a la que llega corresponde a lo que esperaba encontrar. Estas hesitaciones, errores de navegación y comportamientos espontáneos son precisamente los indicadores de usabilidad más valiosos, y solo son observables en un prototipo navegable.

La construcción del prototipo interactivo, descrita en detalle en @sec:wireframes y @sec:flujo-interactivo, produjo una aplicación web de página única con más de treinta pantallas enlazadas mediante rutas navegables. Cada ruta reproduce el estado de interfaz correspondiente a una pantalla del sitemap v1.2 (@sec:arquitectura-informacion), con interacciones básicas funcionales: navegación entre secciones, apertura y cierre de modales, cambio de pestañas y filtros, y visualizaciones con datos simulados. Esta fidelidad interactiva —no visual ni de datos, sino navegacional— es suficiente para evaluar si la arquitectura de la información resulta comprensible y si los flujos de tarea principales pueden completarse sin asistencia externa.

=== Definición del test de usabilidad

El test de usabilidad se diseñó con el objetivo de verificar que los flujos de navegación de la plataforma son comprensibles para perfiles de usuario heterogéneos, y que los usuarios pueden completar las tareas clave sin necesidad de orientación previa. La definición del protocolo de test siguió las recomendaciones metodológicas habituales para tests moderados de usabilidad con protocolo _think-aloud_: sesiones individuales de aproximadamente treinta minutos en las que cada participante verbaliza en voz alta sus pensamientos mientras interactúa con el prototipo, mientras el moderador observa sin intervenir salvo para formular preguntas de aclaración neutras.

Se definieron tres perfiles de participantes, derivados directamente de las personas usuarias elaboradas en @sec:personas-usuarias, con el fin de garantizar que el test cubra el espectro de competencias digitales y motivaciones de uso que caracterizan al público objetivo de la plataforma:

- *Perfil 1 — Ciudadana afectada (Marina Delgado):* persona de entre 25 y 40 años que vive en régimen de alquiler, con competencia digital media-alta y motivación directa para consultar datos sobre precios de vivienda en su zona. Corresponde al arquetipo principal identificado en el estudio del público objetivo (@sec:publico-objetivo).

- *Perfil 2 — Profesional del sector o activista de datos (Alejandro Ruiz / Elena Marín):* persona con experiencia en el uso de datos públicos en contextos profesionales —periodismo de datos, investigación, administración pública u organizaciones de la sociedad civil—, con competencia digital alta y expectativas de rigor metodológico sobre las fuentes.

- *Perfil 3 — Usuario con baja competencia digital (Antonio García):* persona de mayor edad, con uso ocasional de internet y sin experiencia previa con plataformas de datos abiertos. Este perfil actúa como restricción de accesibilidad en el proceso de diseño, tal como se documenta en @sec:personas-usuarias: cualquier funcionalidad que no resulte comprensible para este perfil sin formación previa requiere una revisión en su forma de presentación.

El guion de tareas del test se articuló en torno a cuatro tareas representativas de los flujos de uso principales de la plataforma:

- *T1:* "Encuentra el precio medio del alquiler en tu municipio."
- *T2:* "Compara la evolución del precio entre dos comunidades autónomas a lo largo del tiempo."
- *T3:* "Descarga en formato CSV los datos de alquiler de tu provincia." — Esta tarea ejercita el flujo de descarga de datos abiertos (Flujo 5, @sec:diagrama-flujo) y permite comprobar la visibilidad de la sección _Datos abiertos_, identificada como riesgo en el _card sorting_ (@sec:arquitectura-informacion).
- *T4:* "Navega el mapa interactivo y localiza tu zona geográfica."

Como instrumento de medida post-test se previó la _System Usability Scale_ (SUS) @brooke_sus_1996, un cuestionario estándar de diez ítems en escala Likert de cinco puntos que produce una puntuación global de usabilidad percibida entre 0 y 100. Se contemplaron también métricas por tarea: tasa de éxito, tiempo de completación, errores y recuperaciones espontáneas. Como se detalla en la sección siguiente, ni el cuestionario SUS ni estas métricas se aplicaron finalmente: la evaluación realizada es cualitativa.

=== Ejecución del test de usabilidad

La validación de usabilidad se desarrolló en dos momentos. El primero tuvo lugar durante el prototipado y el segundo, ya con la plataforma en producción, mediante sesiones moderadas con seis personas. Ninguno de los dos reproduce íntegramente el protocolo definido, por lo que sus resultados se interpretan como evidencia cualitativa y no como una medición formal.

*Validación informal con el prototipo.* Durante la fase de prototipado, dos usuarios reales navegaron libremente por el prototipo interactivo construido en `apps/wireframe/`, tal como se describe en @sec:wireframes. No recibieron instrucciones previas ni siguieron un guion, la sesión no se grabó y no se recogieron métricas. Se trató de una exploración que permitió detectar problemas evidentes de navegación antes de cerrar el diseño del prototipo.

*Sesiones moderadas sobre la versión beta.* Con posterioridad se realizaron sesiones con seis participantes del entorno cercano de la autoría (familiares y amigos). La mayoría eran personas jóvenes y dos tenían entre 50 y 60 años; entre ellas se encontraba una periodista. A diferencia del test previsto, las sesiones se ejecutaron directamente sobre la versión beta de la plataforma desplegada en producción, y no sobre el prototipo, de modo que los participantes utilizaron el sistema que emplearán las personas usuarias finales.

El alcance de las tareas fue más reducido que el del guion. Todos los participantes realizaron la tarea T1, consistente en buscar la evolución de los precios de su propio municipio. La periodista ejecutó además la tarea de descarga de datos en formato CSV (T3). No consta que se llevaran a cabo la comparativa entre zonas (T2) ni la navegación por el mapa (T4), por lo que no se dispone de evidencia sobre ellas.

*Limitaciones metodológicas.* La muestra es de conveniencia y procede del entorno cercano de la autoría, lo que introduce un posible sesgo de cortesía y limita la generalización. Los perfiles no se reclutaron de forma estricta según el protocolo, aunque cubren parcialmente los definidos: las personas jóvenes que viven de alquiler se aproximan al perfil 1, la periodista al perfil 2 y las dos personas de entre 50 y 60 años constituyen una aproximación parcial al perfil 3. No se aplicó el cuestionario SUS, por lo que no existe puntuación de usabilidad percibida, ni se midieron de forma sistemática tiempos, errores o tasas de éxito.

=== Conclusiones del test

La mayoría de los participantes alcanzó el objetivo de la tarea sin mayores problemas. En consecuencia, la navegación y los flujos principales evaluados —la consulta de la evolución de precios de un municipio y, en el caso de la periodista, la descarga de datos en CSV— resultan comprensibles sin orientación previa. Esta observación es coherente con la validación informal del prototipo y con los resultados del _card sorting_ que fundamentó la arquitectura de la información (@sec:arquitectura-informacion).

El hallazgo principal no afecta a la navegación, sino a la comprensión del contenido. Una de las personas participantes se atascó y se confundía con lo que leía, debido a la dificultad para entender los conceptos de asequibilidad, como el esfuerzo del alquiler o los índices utilizados. Se trata, por tanto, de un problema de comprensión de los conceptos y no de usabilidad de la interfaz.

Este hallazgo tiene una implicación de diseño: una plataforma de transparencia dirigida a la ciudadanía no puede presuponer familiaridad con la terminología económica. La plataforma ya incorpora ayudas en este sentido: un glosario (`/about/glossary`), una página de metodología (`/data/methodology`) y, en la página de asequibilidad, un apartado que explica el cálculo del esfuerzo con sus fórmulas y enlaza con la metodología. Sin embargo, estas explicaciones se encuentran fuera del indicador o al final de la página, y la observación sugiere que pueden no resultar suficientes en el momento en que la persona lee el dato.

Como trabajo futuro se propone reforzar la ayuda existente con explicaciones contextuales junto a cada indicador, por ejemplo definiciones breves en el punto de lectura que enlacen al glosario. No se ha implementado ningún cambio como consecuencia de este test. Asimismo, convendría repetir la evaluación con una muestra reclutada según los perfiles definidos, aplicando el cuestionario SUS y cubriendo las tareas T2 y T4, para obtener medidas cuantitativas comparables.

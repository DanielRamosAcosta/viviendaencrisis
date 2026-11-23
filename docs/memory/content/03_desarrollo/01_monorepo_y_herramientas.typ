== Monorepo y herramientas <sec:impl-monorepo>

Esta sección describe la organización del repositorio y las herramientas que sustentan el flujo de trabajo de desarrollo, en continuidad con el diseño de la arquitectura (@sec:arquitectura) y con la metodología descrita en @sec:metodologia_desarrollo.

=== Estructura del repositorio

El código se aloja en un único repositorio gestionado con pnpm (versión 10.30) mediante espacios de trabajo, y se orquesta con Turborepo. La versión de Node.js se fija en el fichero `.tool-versions` (Node 26.14) para que el entorno local sea reproducible, mientras que las imágenes de producción se construyen sobre `node:24-alpine`. Todo el código está escrito en TypeScript con comprobación estricta de tipos.

La @tbl:impl-workspaces resume los espacios de trabajo. La separación entre aplicaciones (`apps/`) y paquetes (`packages/`) permite que `api`, `web` y `etl` compartan únicamente el paquete de contratos, sin depender entre sí.

#figure(
  table(
    columns: (auto, 1fr, auto),
    align: (left, left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Espacio de trabajo*], [*Responsabilidad*], [*Tecnología principal*]),
    [`apps/web`], [Aplicación web: páginas, visualizaciones, mapas, autenticación y panel de administración], [Next.js 16, React 19, Recharts, Leaflet],
    [`apps/api`], [API REST pública y privada, autenticación y acceso a MongoDB], [Hono, Better Auth, Zod],
    [`apps/etl`], [Descarga, normalización y carga de los datos abiertos], [Node.js, mapshaper, Vitest],
    [`packages/shared`], [Contratos de datos: esquemas Zod de zonas, observaciones, respuestas y errores], [Zod 4],
    [`apps/wireframe`], [Prototipo de baja fidelidad de la fase de diseño (@sec:wireframes)], [Vite, React],
  ),
  caption: [Espacios de trabajo del monorepo.],
) <tbl:impl-workspaces>

=== Contratos compartidos como fuente única de verdad

El paquete `packages/shared` define, mediante esquemas Zod, los tipos y las reglas de validación de las entidades del dominio: zonas territoriales (`GeoZone`), observaciones de precios (`PriceObservation`), series, instantáneas, indicadores de asequibilidad y de tensión, usuarios y el sobre de errores de la API. De cada esquema se infiere el tipo TypeScript correspondiente, por lo que tipos y validación en tiempo de ejecución no pueden divergir.

Los tres consumidores utilizan el mismo contrato con un propósito distinto. El proceso ETL valida cada fila antes de escribirla en la base de datos. La API valida las peticiones entrantes y documenta la forma de las respuestas. La aplicación web analiza las respuestas recibidas antes de renderizarlas. Esta decisión evita duplicar definiciones y detecta de inmediato cualquier cambio incompatible, porque una modificación del contrato rompe la compilación de los tres espacios de trabajo.

=== Orquestación de tareas y convenciones de código

Turborepo ejecuta las tareas `build`, `lint`, `check-types` y `test` respetando el grafo de dependencias entre espacios de trabajo (`dependsOn: ["^build"]`) y reutiliza los resultados en caché, tanto en local como en la integración continua. En los _pull requests_ se emplea la opción `--affected`, que limita la ejecución a los paquetes modificados.

Las convenciones se aplican de forma automática mediante las herramientas que se enumeran a continuación. El detalle de su ejecución en la integración continua se describe en la @sec:impl-testing.

- *ESLint* con las reglas estrictas de `typescript-eslint` (`strict-type-checked`), la regla de complejidad cognitiva de SonarJS limitada a 15, y las reglas de accesibilidad de `jsx-a11y` para la aplicación web.
- *Prettier* para el formato y *cspell* para verificar que los identificadores y comentarios del código están escritos en inglés, como establece la decisión de uniformizar el código en ese idioma (@sec:modelo-datos).
- *knip* para detectar exportaciones y dependencias sin uso, y *jscpd* para limitar el código duplicado a un 3 %.
- *Conventional Commits* verificados con commitlint (@conventional_commits_2020), con una longitud máxima de 96 caracteres en la cabecera, tanto en los _commits_ como en el título de cada _pull request_.

Al adoptar las reglas estrictas de ESLint sobre código ya existente se detectaron 73 infracciones, todas ellas en los servicios de autenticación y precios de la API y en el ETL. En lugar de desactivar las reglas, se declaró una lista base que las degrada a advertencias únicamente en esos ficheros, con la pauta de reducirla y no ampliarla; el código nuevo se somete a las reglas completas.

=== Gestión del trabajo

Las tareas, los hitos y la planificación se gestionan con Backlog.md dentro del propio repositorio (directorio `backlog/`), siguiendo el tablero Kanban descrito en la metodología. Cada cambio de código se integra mediante un _pull request_ asociado a una tarea, lo que deja trazabilidad entre la planificación (@sec:planificacion) y el código entregado.

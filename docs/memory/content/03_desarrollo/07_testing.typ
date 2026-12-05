== Pruebas y barreras de calidad <sec:impl-testing>

La estrategia de pruebas definida en la @sec:testing se ha materializado en una pirámide de pruebas complementada con un conjunto de barreras automáticas que se ejecutan en cada _pull request_. Esta sección recoge las herramientas, la cobertura obtenida y los resultados.

=== Pirámide de pruebas

La @tbl:impl-piramide resume los niveles de la pirámide con el número aproximado de casos en la fecha de la entrega. Las pruebas unitarias y de integración se escriben con Vitest @vitest_docs y las pruebas extremo a extremo con Playwright @playwright_docs.

#figure(
  table(
    columns: (auto, 1.3fr, auto, 1.5fr),
    align: (left, left, right, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Nivel*], [*Alcance*], [*Casos*], [*Observaciones*]),
    [Unitarias, contratos], [Esquemas Zod compartidos], [≈ 4], [Validación de los contratos],
    [Unitarias, ETL], [Normalización, adaptadores, IPC], [43], [Normalización de nombres y media anual del IPC],
    [Unitarias, web], [Componentes (Testing Library), cálculo de gráficos y mapas], [114], [Incluye cuantiles, TopoJSON y combo accesible],
    [Integración, API], [Rutas HTTP contra MongoDB real], [> 70], [Contenedor `mongo:8.0` en integración continua],
    [Extremo a extremo], [Navegador real sobre la compilación de producción], [82], [80 superadas y 2 omitidas de autenticación en la ejecución local],
  ),
  caption: [Pirámide de pruebas. Los recuentos de la web y del extremo a extremo proceden de la última ejecución local registrada en el desarrollo.],
) <tbl:impl-piramide>

Las pruebas de integración de la API no usan simulacros de la base de datos: invocan la aplicación contra una instancia real sembrada con datos de prueba, de modo que los índices y las consultas se comprueban tal y como se ejecutan en producción. Las pruebas de componentes se centran en el comportamiento accesible (foco, teclado, mensajes anunciados) más que en la estructura interna.

=== Pruebas extremo a extremo con _Page Object_ y accesibilidad

Las pruebas de Playwright se ejecutan en paralelo (`fullyParallel`) y se organizan con el patrón _Page Object Model_: una página base (`base.page.ts`) encapsula la navegación, el contenido principal, el pie y el encabezado, localizados siempre por rol accesible, y cada pantalla dispone de su propio objeto (inicio, evolución, comparativa, mapa, clasificación, asequibilidad, explorador, inicio de sesión, cuenta, administración y contenidos). Un _fixture_ proporciona la comprobación `expectNoA11yViolations()` basada en axe-core @axe_core_2026 con las reglas de WCAG 2.2 AA, que se ejecuta sobre cada ruta pública.

Se combinan dos tipos de pruebas: las que simulan la API con datos controlados, que son deterministas y rápidas, y las que se ejecutan contra datos reales sembrados, que validan el contrato real de extremo a extremo (por ejemplo, que la capa de zonas tensionadas devuelve cincuenta y dos provincias y un recuento no nulo del criterio de precio). Los errores se tratan con pruebas de regresión: un defecto de producción en el que los paneles del mapa se pintaban sobre el aviso de consentimiento se corrigió con una prueba que muestrea el aviso con `elementFromPoint` en escritorio y móvil, y se comprobó que la prueba falla sin la corrección. Otro defecto, un fallo intermitente por no registrarse la limpieza automática de Testing Library, se resolvió registrando `afterEach(cleanup)`.

=== Barreras de calidad en integración continua <sec:impl-guardrails>

Además de las pruebas, la integración continua ejecuta un flujo de trabajo de GitHub Actions con nueve trabajos sobre `ubuntu-24.04`, que pueden configurarse como comprobaciones obligatorias de la rama principal. La @fig:ci-pipeline muestra las comprobaciones previas a la fusión, la @fig:cd-pipeline el despliegue posterior y la @tbl:impl-ci detalla cada trabajo y su duración medida en una ejecución reciente de la rama principal. En conjunto, el flujo completo tarda entre tres y cuatro minutos gracias a la ejecución en paralelo, a un filtro de rutas que omite los trabajos no afectados y al uso de cachés (almacén de pnpm, Turborepo, ESLint y compilación de Next.js).

#page(flipped: true, header: none, margin: (x: 1.5cm, top: 1.5cm, bottom: 2cm))[
  #figure(
    image("/images/ci-pipeline.png", width: 100%, height: 15.5cm, fit: "contain"),
    caption: [Flujo de integración continua: comprobaciones ejecutadas en cada _pull request_ y condición previa a la fusión en la rama principal.],
  ) <fig:ci-pipeline>
]

#figure(
  image("/images/cd-pipeline.png", width: 28%),
  caption: [Flujo de despliegue continuo tras la fusión en la rama principal.],
) <fig:cd-pipeline>

#figure(
  table(
    columns: (auto, 1.7fr, auto),
    align: (left, left, right),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Trabajo*], [*Comprobación*], [*Duración*]),
    [`changes`], [Filtro de rutas que decide qué trabajos se ejecutan], [≈ 8 s],
    [`quality`], [ESLint estricto, Prettier, cspell, knip, jscpd (3 %) y comprobación de tipos], [≈ 75 s],
    [`test-unit`], [Vitest en todos los espacios de trabajo salvo la API], [≈ 35 s],
    [`test-api-integration`], [Vitest de la API contra un contenedor `mongo:8.0`], [según cambios],
    [`e2e-web`], [Compilación, siembra y Playwright en paralelo con axe-core], [según cambios],
    [`lighthouse`], [Presupuestos de calidad sobre `/`, `/prices/map` y `/prices/evolution`], [≈ 70 s],
    [`design`], [Detector de antipatrones visuales de impeccable (versión 4.13.2)], [≈ 10 s],
    [`security`], [gitleaks @gitleaks_2026 y `pnpm audit` de dependencias de producción], [≈ 10 s],
    [`commits`], [commitlint sobre los _commits_ y el título del _pull request_], [≈ 5 s],
  ),
  caption: [Trabajos de la integración continua y duración aproximada de los más recientes.],
) <tbl:impl-ci>

Lighthouse @lighthouse_ci_2026 aplica presupuestos sobre tres páginas representativas de la compilación de producción: la accesibilidad, las buenas prácticas y el SEO deben alcanzar una puntuación mínima de 0,95, y su incumplimiento bloquea la integración; el rendimiento debe alcanzar 0,9, pero solo genera una advertencia, porque la variabilidad de los ejecutores compartidos lo hace poco fiable como puerta. El detector de _impeccable_ aplica de forma automática las reglas de diseño del sistema visual, y gitleaks analiza el rango de _commits_ del _pull request_ y, en la rama principal, todo el historial, para evitar la fuga de credenciales.

Estas barreras desplazan la garantía de calidad hacia el proceso, en coherencia con la decisión de suprimir el entorno intermedio (_staging_) y con el modelo de integración de pequeños cambios descrito en la @sec:metodologia_desarrollo: un cambio no puede llegar a producción sin superar las mismas comprobaciones, con independencia de quién lo proponga.

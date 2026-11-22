== Recursos de terceros utilizados <anexo:recursos-terceros>

El desarrollo de la plataforma se apoya en software, datos y servicios creados por terceros. Conforme al enunciado de la PEC3, este anexo detalla cada recurso con su nombre, su tipo, su estatus legal (licencia o condiciones de uso) y el lugar donde se obtuvo. Los recursos de autoría propia —código fuente del repositorio, memoria, diagramas, _wireframes_ y diseño— no se incluyen en la tabla y se publican junto con el proyecto.

Los recursos se agrupan en siete categorías: bibliotecas de ejecución, herramientas de desarrollo y calidad, fuentes de datos, servicios de infraestructura, recursos de diseño y prototipado, imágenes y tipografías, y guías para agentes de desarrollo asistido. En las bibliotecas, la licencia indicada es la declarada en el fichero `package.json` de la versión exacta instalada a partir del fichero de bloqueo del repositorio (`pnpm-lock.yaml`), contrastada con el fichero `LICENSE` del paquete cuando la licencia no es de uso común. En las guías para agentes, la licencia es la que GitHub detecta en cada repositorio o, en su defecto, la declarada en su documentación. En los datos y servicios, se remite a las condiciones publicadas por cada organismo o proveedor, consultadas el 5 de diciembre de 2026. El inventario detallado de los conjuntos de datos (URL de descarga, cobertura y transformaciones) se encuentra en el fichero `data/SOURCES.md` del repositorio, y los créditos de imágenes y tipografías en `assets/CREDITS.json`; la tabla resume y unifica ambos.

#figure(
  block(
    width: 100%,
    inset: 1em,
    table(
      columns: (1.3fr, 1fr, 1.2fr, 2fr),
      align: (left, left, left, left),
      stroke: 0.5pt + luma(180),
      fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
      table.header([*Recurso*], [*Tipo*], [*Licencia*], [*Origen / URL*]),

      table.cell(colspan: 4, fill: luma(225))[*Bibliotecas de ejecución (incluidas en la aplicación desplegada)*],
      [Next.js 16.5], [Marco de trabajo (_frontend_)], [MIT], [https://github.com/vercel/next.js],
      [React y React DOM 19.3], [Biblioteca de interfaz], [MIT], [https://github.com/facebook/react],
      [Hono 4 y `@hono/node-server`], [Marco de trabajo (API) y adaptador para Node.js], [MIT], [https://github.com/honojs/hono],
      [`@hono/zod-validator`], [Validación de peticiones], [MIT], [https://github.com/honojs/middleware],
      [Controlador oficial de MongoDB para Node.js (6.x y 7.x)], [Acceso a datos], [Apache-2.0], [https://github.com/mongodb/node-mongodb-native],
      [Zod 4], [Validación de esquemas], [MIT], [https://github.com/colinhacks/zod],
      [Better Auth 1.7], [Autenticación (enlace mágico y sesiones)], [MIT], [https://github.com/better-auth/better-auth],
      [next-intl 4], [Internacionalización], [MIT], [https://github.com/amannn/next-intl],
      [Sentry SDK (`@sentry/nextjs`, `@sentry/node`)], [Registro de errores], [MIT], [https://github.com/getsentry/sentry-javascript],
      [Recharts 3], [Biblioteca de gráficos], [MIT], [https://github.com/recharts/recharts],
      [Leaflet 1.9], [Biblioteca de mapas], [BSD-2-Clause], [https://github.com/Leaflet/Leaflet],
      [react-leaflet 5], [Integración de Leaflet con React], [Hippocratic License 2.1], [https://github.com/PaulLeCam/react-leaflet],
      [d3-scale y d3-scale-chromatic], [Escalas y paletas de color], [ISC], [https://github.com/d3/d3-scale],
      [topojson-client], [Decodificación de geometrías TopoJSON], [ISC], [https://github.com/topojson/topojson-client],

      table.cell(colspan: 4, fill: luma(225))[*Bibliotecas del proceso ETL (no desplegadas)*],
      [SheetJS (`xlsx` 0.18.5)], [Lectura de hojas de cálculo XLS/XLSX], [Apache-2.0], [https://github.com/SheetJS/sheetjs],
      [mapshaper 0.6], [Reproyección y simplificación de geometrías], [MPL-2.0], [https://github.com/mbloch/mapshaper],
      [polygon-clipping], [Reparación de polígonos], [MIT], [https://github.com/mfogel/polygon-clipping],

      table.cell(colspan: 4, fill: luma(225))[*Herramientas de desarrollo, pruebas y calidad*],
      [Node.js 24 (imagen `node:24-alpine`)], [Entorno de ejecución], [MIT], [https://github.com/nodejs/node],
      [TypeScript 5.9], [Lenguaje], [Apache-2.0], [https://github.com/microsoft/TypeScript],
      [pnpm 10], [Gestor de paquetes], [MIT], [https://github.com/pnpm/pnpm],
      [Turborepo 2], [Orquestación del monorepo], [MIT], [https://github.com/vercel/turborepo],
      [tsx y tsup], [Ejecución y empaquetado de TypeScript], [MIT], [https://github.com/privatenumber/tsx; https://github.com/egoist/tsup],
      [Vite 8 y `@vitejs/plugin-react`], [Servidor de desarrollo y empaquetador (prototipo)], [MIT], [https://github.com/vitejs/vite],
      [Vitest 4], [Pruebas unitarias y de integración], [MIT], [https://github.com/vitest-dev/vitest],
      [Testing Library (`react`, `jest-dom`) y jsdom], [Utilidades de pruebas de componentes], [MIT], [https://github.com/testing-library; https://github.com/jsdom/jsdom],
      [mongodb-memory-server], [Base de datos en memoria para pruebas], [MIT], [https://github.com/typegoose/mongodb-memory-server],
      [Playwright], [Pruebas extremo a extremo], [Apache-2.0], [https://github.com/microsoft/playwright],
      [`@axe-core/playwright`], [Pruebas automáticas de accesibilidad], [MPL-2.0], [https://github.com/dequelabs/axe-core-npm],
      [Lighthouse CI (`@lhci/cli`)], [Auditoría de rendimiento y accesibilidad], [Apache-2.0], [https://github.com/GoogleChrome/lighthouse-ci],
      [ESLint, typescript-eslint, eslint-config-next y complementos de React], [Análisis estático], [MIT], [https://github.com/eslint/eslint; https://github.com/typescript-eslint/typescript-eslint],
      [eslint-plugin-sonarjs], [Reglas de calidad de código], [LGPL-3.0-only], [https://github.com/SonarSource/SonarJS],
      [Prettier], [Formateador de código], [MIT], [https://github.com/prettier/prettier],
      [knip], [Detección de código y dependencias sin uso], [ISC], [https://github.com/webpro-nl/knip],
      [jscpd], [Detección de código duplicado], [MIT], [https://github.com/kucherenko/jscpd],
      [CSpell], [Corrector ortográfico], [MIT], [https://github.com/streetsidesoftware/cspell],
      [commitlint y cz-conventional-changelog], [Validación de mensajes de _commit_], [MIT], [https://github.com/conventional-changelog/commitlint],
      [sharp], [Procesado de imágenes en compilación], [Apache-2.0], [https://github.com/lovell/sharp],
      [Typst], [Composición tipográfica de la memoria], [Apache-2.0], [https://github.com/typst/typst],
      [Mermaid CLI (`mmdc`)], [Generación de diagramas], [MIT], [https://github.com/mermaid-js/mermaid-cli],

      table.cell(colspan: 4, fill: luma(225))[*Fuentes de datos*],
      [MIVAU: valor tasado medio de vivienda libre (provincias, comunidades y municipios de más de 25 000 habitantes)], [Datos abiertos (precio de compraventa, €/m²)], [Reutilización de la información del sector público (Ley 37/2007 y RD 1495/2011); atribución «Fuente: Ministerio de Vivienda y Agenda Urbana»#super[a]], [https://boletinestadistico.transportes.gob.es],
      [MIVAU: SERPAVI 2011–2024], [Datos abiertos (precio del alquiler)], [Ley 37/2007 y RD 1495/2011; atribución «Fuente: Ministerio de Vivienda y Agenda Urbana, SERPAVI»#super[a]], [https://www.mivau.gob.es/vivienda/alquila-bien-es-tu-derecho/serpavi],
      [INE: IPV (tabla 25171), ADRH (tabla 53689), IPC (tabla 50913) y padrón municipal (tabla 29005)], [Datos abiertos (índices de precios, renta y población)], [CC BY 4.0 según el aviso legal del INE; cita «Elaboración propia con datos extraídos del sitio web del INE» y fecha de actualización], [https://servicios.ine.es/wstempus; aviso legal: https://www.ine.es/dyngs/AYU/index.htm?cid=125],
      [IGN/CNIG: líneas límite municipales (EGRN, edición 21-10-2020)], [Datos geoespaciales], [Orden FOM/2807/2015, licencia compatible con CC BY 4.0; atribución «© Instituto Geográfico Nacional de España»], [Copia redistribuida por el MIVAU: https://cdn.mivau.gob.es/portal-web-mivau/vivienda/serpavi/EGRN_Municipios_WM_20201021.zip; política de datos: https://www.ign.es/web/politica-datos],
      [es-atlas (geometrías del prototipo)], [Datos geoespaciales empaquetados], [Código MIT; geometrías del IGN bajo CC BY 4.0], [https://github.com/martgnz/es-atlas],

      table.cell(colspan: 4, fill: luma(225))[*Servicios de infraestructura*],
      [Scaleway (Serverless Containers y Container Registry, región de París)], [Alojamiento de contenedores], [Condiciones de servicio del proveedor], [https://www.scaleway.com],
      [Scaleway Transactional Email], [Envío de correo transaccional], [Condiciones de servicio del proveedor], [https://www.scaleway.com/en/transactional-email-tem/],
      [MongoDB Atlas (clúster M0)], [Base de datos como servicio], [Condiciones de servicio del proveedor], [https://www.mongodb.com/atlas],
      [GitHub, GitHub Actions y GitHub Pages], [Repositorio, integración continua y publicación del prototipo], [Condiciones de servicio del proveedor; acciones de terceros bajo licencia MIT], [https://docs.github.com/en/site-policy/github-terms/github-terms-of-service],
      [Cloudflare DNS], [Servicio de nombres de dominio], [Condiciones de servicio del proveedor], [https://www.cloudflare.com/website-terms/],
      [Sentry (región UE)], [Servicio de registro de errores], [Condiciones de servicio del proveedor], [https://sentry.io/terms/],
      [Umami Cloud], [Analítica web sin _cookies_], [Condiciones de servicio del proveedor; el software Umami es MIT], [https://umami.is/terms],

      table.cell(colspan: 4, fill: luma(225))[*Diseño y prototipado*],
      [wired-elements], [Componentes de interfaz de estilo dibujado a mano], [MIT], [https://github.com/rough-stuff/wired-elements],
      [Rough.js], [Renderizado de trazo manual], [MIT], [https://github.com/rough-stuff/rough],
      [roughViz], [Gráficos de estilo dibujado a mano], [MIT], [https://github.com/jwilber/roughViz],
      [d3-geo], [Proyecciones cartográficas], [ISC], [https://github.com/d3/d3-geo],
      [React Router 7], [Enrutado del prototipo], [MIT], [https://github.com/remix-run/react-router],
      [Figma y FigJam], [Herramienta de diseño], [Propietaria; condiciones del servicio], [https://www.figma.com/legal/tos/],

      table.cell(colspan: 4, fill: luma(225))[*Imágenes y tipografías*],
      [Russo One (Jovanny Lemonad)], [Tipografía de titulares], [SIL Open Font License 1.1], [https://fonts.google.com/specimen/Russo+One],
      [Oswald, Montserrat, Inter y JetBrains Mono], [Tipografías de texto y datos], [SIL Open Font License 1.1], [https://fonts.google.com],
      [El Lissitzky, _Proposal for a PROUN street celebration_], [Obra gráfica], [Dominio público (autor fallecido en 1941, más de 80 años)], [https://commons.wikimedia.org/wiki/File:El_Lissitzky_-_Proposal_for_a_PROUN_street_celebration_-_Google_Art_Project.jpg],
      [Ilustración de portada y cartel para redes sociales], [Imágenes generadas por IA (Google Gemini)], [Obra original sin derechos de terceros; Google no reclama la propiedad del contenido generado; se declaran como generadas por IA y se publican con la licencia del proyecto], [Condiciones: https://ai.google.dev/gemini-api/terms],

      table.cell(colspan: 4, fill: luma(225))[*Guías para agentes de desarrollo asistido*],
      [impeccable], [Guía de diseño de interfaces y detector de patrones], [Apache-2.0], [https://github.com/pbakaus/impeccable],
      [web-quality-skills (Addy Osmani)], [Guías de accesibilidad, rendimiento, SEO y buenas prácticas], [MIT], [https://github.com/addyosmani/web-quality-skills],
      [agent-skills (Vercel)], [Guías de buenas prácticas de React y Next.js y de diseño web], [MIT (declarada en el README y en las guías)], [https://github.com/vercel-labs/agent-skills],
      [ponytail], [Guía de desarrollo con cambios mínimos y revisión], [MIT], [https://github.com/DietrichGebert/ponytail],
      [skills (Matt Pocock): tdd], [Guía de desarrollo guiado por pruebas], [MIT], [https://github.com/mattpocock/skills],
    ),
  ),
  caption: [Inventario de recursos de terceros: tipo, licencia y origen.],
) <tabla:recursos-terceros>

#super[a] No ha sido posible consultar el aviso legal del sitio web del MIVAU en la fecha de redacción (el portal no respondió a las peticiones). Se indica, por ello, la base jurídica general de la reutilización de la información del sector público: la Ley 37/2007, de 16 de noviembre, y el Real Decreto 1495/2011, de 24 de octubre, cuyas condiciones generales obligan a citar la fuente, no desnaturalizar los datos e indicar la fecha de su última actualización.

Ninguna de las licencias de código abierto relacionadas impide su uso en el marco de este trabajo. Las licencias permisivas (MIT, ISC, BSD-2-Clause y Apache-2.0) solo exigen conservar los avisos de autoría. Merecen mención tres casos. La licencia MPL-2.0 de mapshaper y de `@axe-core/playwright` solo afecta a las modificaciones de sus propios ficheros, que no se han realizado, y ninguna de las dos se distribuye con la aplicación. La licencia LGPL-3.0 de eslint-plugin-sonarjs tampoco tiene efecto sobre el código del proyecto, puesto que se emplea únicamente como herramienta de análisis durante el desarrollo. Por último, react-leaflet se distribuye bajo la _Hippocratic License_ 2.1, que permite el uso, la modificación y la redistribución con atribución, pero condiciona el uso al respeto de los derechos humanos; no es una licencia de código abierto reconocida por la _Open Source Initiative_, y su uso en un observatorio público sin ánimo de lucro es compatible con sus condiciones.

Los datos de organismos públicos se reutilizan citando la fuente, tal como se hace en cada visualización y en la página de metodología de la plataforma. El mapa coroplético se dibuja sin capas de teselas, a partir de las geometrías del IGN, cuya atribución se muestra en el propio mapa; por este motivo no se emplean teselas de OpenStreetMap ni de otros proveedores cartográficos.

En cuanto a las imágenes, solo se emplean obras de Wikimedia Commons que se encuentren en dominio público. Conforme a la legislación española, las obras de autores fallecidos antes de 1987 pasan a dominio público 80 años después de su muerte; por este motivo se excluyen las obras de Alexander Rodchenko y Varvara Stepánova, cuyos derechos no han expirado. No se utilizan fotografías de bancos de imágenes. Las imágenes generadas con inteligencia artificial se declaran expresamente como tales en `assets/CREDITS.json`, junto con la instrucción empleada. Las tipografías se sirven desde el propio dominio, incrustadas en tiempo de compilación, lo que permite la licencia SIL Open Font License. El código fuente de la plataforma se distribuye bajo licencia MIT y la memoria bajo licencia CC BY-NC-ND 4.0.

Los servicios de infraestructura y las herramientas de diseño se emplean bajo las condiciones comerciales de sus proveedores, sin redistribución de sus componentes. Los ficheros originales de los datos descargados y el código fuente de las bibliotecas se encuentran disponibles en los repositorios indicados. Siguiendo la indicación del enunciado, cuando no ha sido posible verificar el estatus legal de un recurso, como ocurre con las condiciones específicas del sitio web del MIVAU, se asume que está protegido por derechos de autor y se aplica la base jurídica general de reutilización.

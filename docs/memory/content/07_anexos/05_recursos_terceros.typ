== Recursos de terceros utilizados <anexo:recursos-terceros>

El desarrollo de la plataforma se apoya en software, datos y servicios creados por terceros. Conforme al enunciado de la PEC3, este anexo detalla cada recurso con su nombre, su tipo, su estatus legal (licencia o condiciones de uso) y el lugar donde se obtuvo. Los recursos de autoría propia —código fuente del repositorio, memoria, diagramas, _wireframes_ y diseño— no se incluyen en la tabla y se publican junto con el proyecto.

Se han agrupado los recursos en cuatro categorías: bibliotecas y herramientas del conjunto tecnológico, fuentes de datos, servicios de infraestructura y recursos de diseño y prototipado. En las bibliotecas, la licencia indicada es la declarada por cada proyecto en su repositorio o en el registro de paquetes. Las licencias que no se han podido contrastar con la documentación oficial en la fecha de redacción se marcan para su revisión posterior.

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

      table.cell(colspan: 4, fill: luma(225))[*Bibliotecas y herramientas del conjunto tecnológico*],
      [Next.js], [Marco de trabajo (frontend)], [MIT], [https://github.com/vercel/next.js],
      [React], [Biblioteca de interfaz], [MIT], [https://github.com/facebook/react],
      [Hono], [Marco de trabajo (API)], [MIT], [https://github.com/honojs/hono],
      [Controlador oficial de MongoDB para Node.js], [Biblioteca de acceso a datos], [Apache-2.0], [https://github.com/mongodb/node-mongodb-native],
      [Zod], [Validación de esquemas], [MIT], [https://github.com/colinhacks/zod],
      [Better Auth], [Autenticación (enlace mágico y sesiones)], [MIT], [https://github.com/better-auth/better-auth], // VERIFICAR
      [next-intl], [Internacionalización], [MIT], [https://github.com/amannn/next-intl], // VERIFICAR
      [Sentry (SDK)], [Registro de errores], [MIT (SDK); servicio sujeto a condiciones del proveedor], [https://github.com/getsentry], // VERIFICAR
      [Recharts], [Biblioteca de gráficos], [MIT], [https://github.com/recharts/recharts],
      [Leaflet], [Biblioteca de mapas], [BSD-2-Clause], [https://github.com/Leaflet/Leaflet],
      [react-leaflet], [Integración de Leaflet con React], [Hippocratic License 2.1], [https://github.com/PaulLeCam/react-leaflet], // VERIFICAR: licencia de la versión instalada
      [Teselas de OpenStreetMap], [Datos cartográficos], [ODbL 1.0; atribución obligatoria «© colaboradores de OpenStreetMap»], [https://www.openstreetmap.org/copyright], // VERIFICAR: política de uso de teselas
      [TopoJSON (topojson-client)], [Biblioteca de geometrías], [ISC], [https://github.com/topojson/topojson-client],
      [Turborepo], [Orquestación del monorepo], [MIT], [https://github.com/vercel/turborepo],
      [pnpm], [Gestor de paquetes], [MIT], [https://github.com/pnpm/pnpm],
      [TypeScript], [Lenguaje], [Apache-2.0], [https://github.com/microsoft/TypeScript],
      [Vitest], [Pruebas unitarias y de integración], [MIT], [https://github.com/vitest-dev/vitest],
      [Playwright], [Pruebas extremo a extremo], [Apache-2.0], [https://github.com/microsoft/playwright],
      [ESLint], [Análisis estático], [MIT], [https://github.com/eslint/eslint],
      [Prettier], [Formateador de código], [MIT], [https://github.com/prettier/prettier],

      table.cell(colspan: 4, fill: luma(225))[*Fuentes de datos*],
      [MIVAU: valor tasado y SERPAVI], [Datos abiertos (precios de vivienda y alquiler)], [Reutilización de la información del sector público (Ley 37/2007); cita de la fuente], [https://www.mivau.gob.es], // VERIFICAR: condiciones de reutilización concretas por conjunto de datos
      [INE: IPV, ADRH y padrón], [Datos abiertos (precios, renta y población)], [Reutilización de la información del sector público; cita de la fuente], [https://www.ine.es], // VERIFICAR
      [Catastro], [Datos abiertos (uso y superficie)], [Reutilización de la información del sector público; cita de la fuente], [https://www.catastro.hacienda.gob.es], // VERIFICAR
      [IGN/CNIG: geometrías administrativas], [Datos geoespaciales], [CC BY 4.0 (a confirmar por conjunto de datos)], [https://www.ign.es], // VERIFICAR: licencia exacta del conjunto empleado

      table.cell(colspan: 4, fill: luma(225))[*Servicios de infraestructura*],
      [Scaleway (Serverless Containers, Container Registry, Secrets Manager)], [Servicio de alojamiento], [Condiciones de servicio del proveedor], [https://www.scaleway.com],
      [MongoDB Atlas (clúster M0)], [Base de datos como servicio], [Condiciones de servicio del proveedor], [https://www.mongodb.com/atlas],
      [GitHub y GitHub Actions], [Repositorio e integración continua], [Condiciones de servicio del proveedor], [https://github.com],
      [Cloudflare DNS], [Servicio de nombres de dominio], [Condiciones de servicio del proveedor], [https://www.cloudflare.com],
      [Scaleway Transactional Email], [Envío de correo transaccional], [Condiciones de servicio del proveedor], [https://www.scaleway.com/en/transactional-email-tem/],
      [Sentry (región UE)], [Servicio de registro de errores], [Condiciones de servicio del proveedor], [https://sentry.io],
      [Umami Cloud], [Analítica web sin _cookies_], [Condiciones de servicio del proveedor (el software es MIT)], [https://umami.is], // VERIFICAR

      table.cell(colspan: 4, fill: luma(225))[*Diseño y prototipado*],
      [wired-elements], [Componentes de interfaz de estilo dibujado a mano], [MIT], [https://github.com/rough-stuff/wired-elements],
      [rough.js], [Renderizado de trazo manual], [MIT], [https://github.com/rough-stuff/rough],
      [rough-viz], [Gráficos de estilo dibujado a mano], [MIT], [https://github.com/jwilber/roughViz],
      [d3-geo], [Proyecciones cartográficas], [ISC], [https://github.com/d3/d3-geo],
      [Figma y FigJam], [Herramienta de diseño], [Propietaria; condiciones del servicio], [https://www.figma.com],
      [Tipografías de la guía de estilo (p. ej. Inter, JetBrains Mono)], [Fuentes tipográficas], [SIL Open Font License 1.1], [https://rsms.me/inter; https://www.jetbrains.com/lp/mono/], // VERIFICAR: tipografías definitivas y licencia

      table.cell(colspan: 4, fill: luma(225))[*Imágenes y contenidos gráficos*],
      [Fotografías de Unsplash], [Imágenes], [Licencia Unsplash], [https://unsplash.com/license], // VERIFICAR: relación de fotografías y autores en assets/CREDITS.json
      [Obras de Wikimedia Commons], [Imágenes], [Dominio público (solo obras en dominio público)], [https://commons.wikimedia.org], // VERIFICAR: relación de obras en assets/CREDITS.json
      [Imágenes generadas con Gemini], [Imágenes generadas por IA], [Condiciones de uso del servicio; se declaran como generadas por IA], [https://gemini.google.com], // VERIFICAR

      table.cell(colspan: 4, fill: luma(225))[*Herramientas de desarrollo asistido (guías y habilidades para agentes)*],
      [impeccable], [Guía de diseño y detector de patrones], [Apache-2.0], [https://github.com/pbakaus/impeccable], // VERIFICAR
      [web-quality-skills (Addy Osmani)], [Guías de calidad web], [MIT], [https://github.com/addyosmani/web-quality-skills], // VERIFICAR
      [agent-skills (Vercel)], [Guías de buenas prácticas de React y Next.js], [MIT], [https://github.com/vercel-labs/agent-skills], // VERIFICAR
      [ponytail], [Guía de desarrollo con cambios mínimos], [Por verificar], [Por verificar], // VERIFICAR
      [tdd], [Guía de desarrollo guiado por pruebas], [Por verificar], [Por verificar], // VERIFICAR
    ),
  ),
  caption: [Inventario de recursos de terceros: tipo, licencia y origen.],
) <tabla:recursos-terceros>

// TODO-ORQ: completar con data/SOURCES.md (inventario detallado de conjuntos de datos, URL de descarga, fecha de acceso y licencia) y con assets/CREDITS.json (créditos de imágenes), y fusionar ambos en esta tabla al final.

Ninguna de las licencias de código abierto relacionadas impide su uso en el marco de este trabajo, y todas permiten la redistribución con la debida atribución. En el caso de las teselas de OpenStreetMap, la atribución es visible en el propio mapa de la plataforma. Los datos de organismos públicos se reutilizan citando la fuente, tal como se hace en cada visualización.

En cuanto a las imágenes, solo se emplean obras de Wikimedia Commons que se encuentren en dominio público. Conforme a la legislación española, las obras de autores fallecidos antes de 1987 pasan a dominio público 80 años después de su muerte; por este motivo se excluyen las obras de Alexander Rodchenko y Varvara Stepánova, cuyos derechos no han expirado. Las imágenes generadas con inteligencia artificial se declaran expresamente como tales. El código fuente de la plataforma se distribuye bajo licencia MIT y la memoria bajo licencia CC BY-NC-ND 4.0.

Los servicios de infraestructura y las herramientas de diseño se emplean bajo las condiciones comerciales de sus proveedores, sin redistribución de sus componentes. Los ficheros originales de los datos descargados y el código fuente de las bibliotecas se encuentran disponibles en los repositorios indicados. Siguiendo la indicación del enunciado, cuando no ha sido posible verificar el estatus legal de un recurso se asume que está protegido por copyright y se revisará antes de la entrega final.

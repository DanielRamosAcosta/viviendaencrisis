== Glosario de términos y acrónimos

/ ADRH: Atlas de Distribución de Renta de los Hogares, estadística del INE que publica la renta media de los hogares por territorio.
/ API: Interfaz de programación de aplicaciones. En este trabajo, la API REST que expone los datos de la plataforma.
/ Better Auth: Biblioteca de autenticación para TypeScript montada en Hono.
/ CCEG: Competencia de compromiso ético y global de la UOC.
/ CI/CD: Integración y entrega continuas, automatizadas mediante GitHub Actions.
/ Coroplético (mapa): Mapa temático en el que cada zona se colorea según el valor de un indicador.
/ DCU: Diseño centrado en el usuario, enfoque metodológico de la fase de diseño.
/ Enlace mágico (_magic link_): Enlace de un solo uso enviado por correo electrónico que permite acceder sin contraseña.
/ Esfuerzo del alquiler: Porcentaje de la renta anual de un hogar que supone el alquiler de un año (renta mensual por doce, dividida por la renta anual).
/ ETL: Proceso de extracción, transformación y carga de datos desde las fuentes oficiales hasta la base de datos.
/ Hono: Marco de trabajo web ligero para Node.js con el que se implementa la API.
/ IGN: Instituto Geográfico Nacional, fuente de las líneas límite municipales.
/ INE: Instituto Nacional de Estadística.
/ IPC (_CPI_): Índice de Precios de Consumo del INE. Se emplea como referencia de inflación en el criterio de precio de las zonas tensionadas.
/ IPV: Índice de Precios de Vivienda del INE (base 2015).
/ JWT: _JSON Web Token_. Se empleaba en el diseño de la PEC2; sustituido por sesiones en el servidor.
/ Ley 12/2023: Ley por el derecho a la vivienda, que regula la declaración de zonas de mercado residencial tensionado.
/ MIVAU: Ministerio de Vivienda y Agenda Urbana.
/ MongoDB Atlas: Servicio gestionado de MongoDB. Se emplea su clúster gratuito M0, con 512 MB de almacenamiento.
/ MVP: Producto mínimo viable; núcleo funcional comprometido para el curso.
/ Nivel de detalle (_LoD_): Versión simplificada de una geometría adaptada a la escala de visualización. La plataforma utiliza dos: nacional (≈ 200 m) y provincial (≈ 40 m).
/ _Page Object_: Patrón de prueba que encapsula en una clase la interacción con una pantalla.
/ PEC: Prueba de Evaluación Continua.
/ PPR: Prerenderizado parcial; una página combina una envoltura estática y zonas dinámicas transmitidas bajo demanda.
/ Renta de los hogares: Renta neta media anual por hogar publicada por el INE; denominador de los indicadores de asequibilidad.
/ RGPD: Reglamento General de Protección de Datos.
/ Serverless Container: Contenedor Docker que el proveedor ejecuta bajo demanda y escala, incluso a cero instancias.
/ SERPAVI: Sistema Estatal de Referencia del Precio del Alquiler de Vivienda, del MIVAU, elaborado a partir de contratos de alquiler declarados en la declaración de la renta.
/ SPF, DKIM y DMARC: Mecanismos de autenticación del correo electrónico basados en registros DNS que permiten verificar el origen de los mensajes.
/ TopoJSON: Formato de geometrías topológico, más compacto que GeoJSON, utilizado para servir las fronteras al navegador.
/ Zod: Biblioteca de TypeScript para definir esquemas y validar datos; fuente única de los contratos del proyecto.
/ Zona tensionada: Zona de mercado residencial tensionado en el sentido de la Ley 12/2023. La plataforma ofrece solo una aproximación con datos abiertos, no la declaración oficial.

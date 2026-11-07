== CI/CD y despliegue en Scaleway y MongoDB Atlas <sec:impl-despliegue>

Esta sección describe la pipeline de integración y entrega continuas y el despliegue efectivo de la beta en Scaleway (frontend y API) y MongoDB Atlas (base de datos), con el dominio `viviendaencrisis.com` (web y `api.viviendaencrisis.com`) gestionado en Cloudflare DNS, con la comprobación de salud y los mapas de código fuente en Sentry posteriores a cada despliegue en producción. Las decisiones de infraestructura se justifican en @sec:decisiones-infra.

// TODO-ORQ: workflows de GitHub Actions, construcción y publicación de imágenes, configuración de contenedores (escala, recursos), gestión de secretos, configuración de Atlas y del dominio.

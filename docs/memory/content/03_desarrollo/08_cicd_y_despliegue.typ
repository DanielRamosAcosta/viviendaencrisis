== CI/CD y despliegue <sec:impl-deploy>

El despliegue de la versión beta sigue la arquitectura descrita en la @sec:despliegue, con las revisiones de infraestructura recogidas en la @sec:decisiones-infra. Esta sección documenta cómo se ha construido, configurado y automatizado en la práctica. Toda la infraestructura es reproducible mediante _scripts_ idempotentes del directorio `infra/`, y ninguna credencial se almacena en el repositorio.

=== Contenedores e imágenes

Cada servicio se empaqueta en una imagen Docker de varias etapas, ejecutada con un usuario sin privilegios. La API se empaqueta con tsup y se instala solo con dependencias de producción sobre `node:24-alpine`, escucha en el puerto 8080, arranca con soporte de mapas de código y declara una comprobación de salud sobre `/api/health`. La aplicación web emplea la salida autónoma (_standalone_) de Next.js y escucha en el puerto 3000; las variables públicas, como la URL de la API, el DSN de Sentry y el identificador de Umami, se inyectan en la construcción y un secreto de construcción opcional permite subir los mapas de código a Sentry.

=== Flujo de despliegue continuo

El flujo `deploy.yml` se ejecuta al integrar en la rama principal cambios en las aplicaciones, el paquete compartido o el fichero de dependencias, y puede lanzarse manualmente. Sus pasos son los siguientes:

+ Construir las imágenes con `buildx`, reutilizando la caché de GitHub Actions.
+ Publicarlas en el Scaleway Container Registry (espacio de nombres privado) con las etiquetas `:<sha>` del _commit_ y `:latest`.
+ Actualizar los dos contenedores mediante la API de Scaleway y esperar a que alcancen el estado `ready`, con un tiempo máximo de siete minutos y medio.
+ Comprobar mediante peticiones de humo (_smoke tests_) que los dominios propios responden, con recurso a las direcciones `*.functions.fnc.fr-par.scw.cloud` si el dominio no resuelve.
+ Registrar la versión en Sentry y subir los mapas de código de la API.

La primera ejecución real puso de manifiesto un comportamiento transitorio: Scaleway notificó un estado de error un minuto después de la actualización y, tras un reintento interno, el mismo contenedor alcanzó `ready`. El bucle de espera se modificó para registrar los estados de error sin abortar y fallar solo si el contenedor no está listo al agotarse el tiempo máximo. El despliegue completo dura entre siete y nueve minutos.

=== Infraestructura en producción

La @tbl:impl-infra resume los recursos desplegados. Los contenedores usan escala a cero (mínimo 0 y máximo 2 instancias), lo que reduce el coste y el consumo energético en reposo a cambio de un arranque en frío de la primera petición. La base de datos es un clúster MongoDB Atlas M0 en AWS, región de París (eu-west-3), accesible con TLS desde cualquier dirección porque las instancias serverless carecen de IP fija; la protección recae en un usuario con el rol mínimo `readWrite` y una contraseña de 40 caracteres.

#figure(
  table(
    columns: (auto, 1fr),
    align: (left, left),
    stroke: 0.5pt + luma(180),
    fill: (x, y) => if y == 0 { rgb("#2c3e50").lighten(80%) } else if calc.odd(y) { luma(245) } else { white },
    table.header([*Recurso*], [*Configuración*]),
    [Contenedor `web`], [Scaleway Serverless Container, 512 MB, 0–2 instancias, comprobación de salud en `/`; dominios `viviendaencrisis.com` y `www`],
    [Contenedor `api`], [Scaleway Serverless Container, 512 MB, 0–2 instancias, comprobación de salud en `/api/health`; dominio `api.viviendaencrisis.com`],
    [Registro de imágenes], [Scaleway Container Registry, espacio de nombres privado en París],
    [Base de datos], [MongoDB Atlas M0, AWS eu-west-3, TLS, usuario `readWrite`],
    [DNS], [Cloudflare, registros CNAME solo DNS (el apex se aplana) hacia los puntos finales de los contenedores],
    [Certificados], [Let's Encrypt, emitidos y renovados por Scaleway al enlazar cada dominio personalizado],
    [Correo], [Scaleway Transactional Email, con SPF, DKIM y DMARC],
    [Observabilidad], [Sentry (región UE) y Umami Cloud con consentimiento],
  ),
  caption: [Recursos de la infraestructura de producción.],
) <tbl:impl-infra>

=== Secretos y configuración

La gestión de secretos separa tres ámbitos. Las credenciales de despliegue (`SCW_ACCESS_KEY`, `SCW_SECRET_KEY`, identificadores del proyecto y `SENTRY_AUTH_TOKEN`) se guardan como secretos de GitHub Actions, y la identidad de despliegue es una aplicación IAM con una política limitada al proyecto y a los recursos de registro y contenedores. Las credenciales de ejecución (cadena de conexión a MongoDB, secreto de Better Auth y credencial de correo) se definen como variables secretas del propio contenedor. Los secretos locales residen en ficheros fuera del repositorio con permisos restrictivos, y gitleaks analiza el historial para evitar su fuga accidental (@sec:impl-guardrails).

El proceso de aprovisionamiento está automatizado en `infra/scaleway/setup.sh` (registro, contenedores, variables y dominios), `infra/scaleway/ci-identity.sh` (identidad de despliegue) e `infra/cloudflare/dns.sh` (registros DNS), todos idempotentes. Esto reduce el riesgo de configuración manual no documentada y permite reconstruir el entorno desde cero.

=== Dominio y certificados

El dominio `viviendaencrisis.com` se gestiona en Cloudflare con registros CNAME en modo solo DNS, de modo que el tráfico llega directamente a Scaleway. Cada dominio personalizado (el raíz, `www` y `api`) se enlazó al contenedor correspondiente en Scaleway, que emite el certificado de Let's Encrypt y lo renueva automáticamente. Se comprobó que los tres responden con 200 sobre HTTPS desde nodos externos. La API se publica en un subdominio distinto del de la aplicación web, y por ello la cookie de sesión se emite para el dominio raíz (@sec:impl-auth).

=== Verificación y observabilidad

La API expone `GET /api/health`, que comprueba la conexión a la base de datos con un `ping` y devuelve `{"status":"ok","db":"ok"}`, utilizado por Scaleway como sonda de salud y por el flujo de despliegue como comprobación posterior. Sentry recibe los errores inesperados de la API y de la aplicación web, con versión igual al _commit_ y mapas de código para legibilizar las trazas, lo que permite relacionar cada incidencia con el código desplegado.

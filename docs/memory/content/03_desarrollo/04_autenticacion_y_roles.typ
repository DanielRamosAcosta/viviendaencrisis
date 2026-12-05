== Autenticación y roles <sec:impl-auth>

La autenticación se ha implementado sin contraseñas, mediante enlaces mágicos enviados por correo electrónico, con la biblioteca Better Auth @better_auth_magic_link_2026 montada sobre Hono. Esta sección documenta lo efectivamente construido; el diseño y su justificación de seguridad se recogen en la @sec:seguridad.

=== Flujo de acceso con enlace mágico

La persona usuaria introduce su correo en la página `/login`, validado en el cliente con el esquema compartido `MagicLinkRequest`. La API genera un _token_ de un solo uso, que se almacena con _hash_ y caduca a los diez minutos, y lo envía por correo. Al pulsar el enlace, la API lo verifica, crea la sesión y redirige a la página de destino. No existe un paso de registro independiente: la primera verificación de un correo crea la cuenta con el rol de usuario.

La interfaz refuerza el flujo con un estado de confirmación («Revisa tu correo») que informa de la caducidad, un tiempo de espera de 60 segundos para reenviar el enlace y mensajes específicos para los enlaces caducados o inválidos. La @fig:impl-login muestra la pantalla de confirmación. El parámetro de destino `?next=` solo acepta rutas internas (función `safeNextPath`), y la API rechaza con un 403 cualquier URL de retorno cuyo origen no esté en la lista de orígenes de confianza, lo que impide las redirecciones abiertas.

#figure(
  image("/images/beta/login.webp", width: 100%),
  caption: [Pantalla de confirmación del acceso con enlace mágico en la versión beta.],
) <fig:impl-login>

=== Envío de correo con Scaleway Transactional Email

El correo se envía a través de Scaleway Transactional Email @scaleway_tem_2026, en la oferta _essential_. El dominio `viviendaencrisis.com` se verificó en la región de París mediante registros DNS gestionados en Cloudflare: SPF, DKIM y DMARC (con política `p=none`, adecuada para la fase inicial de monitorización). Estos registros permiten que los proveedores de correo validen el origen de los mensajes y reducen la probabilidad de que los enlaces acaben en la carpeta de correo no deseado.

El envío se realiza con una aplicación IAM dedicada (`viviendaencrisis-api-email`) cuya política se limita a enviar correo en el proyecto, sin permisos para gestionar dominios. Su credencial no se almacena en el repositorio y se inyecta como secreto del contenedor. Se verificó el sistema con un envío real que la plataforma de Scaleway registró con estado `sent`.

=== Sesiones y cookies

Las sesiones se almacenan en la colección `session` de MongoDB, con una duración de siete días renovada de forma deslizante cada día. La cookie de sesión es `HttpOnly` y `SameSite=Lax`, de modo que el código JavaScript del navegador no puede leerla. En producción se marca además como `Secure`, con prefijo `__Secure-` y con el atributo `Domain=viviendaencrisis.com`, para que la compartan la aplicación web y la API, alojadas en subdominios distintos. Este comportamiento está cubierto por una prueba específica.

Los _tokens_ de acceso no se guardan en el almacenamiento del navegador. Las llamadas desde el cliente emplean `credentials: "include"` y Better Auth comprueba el origen de cada petición con la lista de orígenes de confianza. Los puntos de entrada del enlace mágico están limitados a cinco peticiones por minuto, y el limitador global de Better Auth se activa en producción.

=== Roles y salvaguardas

El rol (`user` o `admin`) se almacena en el documento del usuario y se modifica desde el panel de administración (@sec:impl-admin). Los campos `role` y `banned` se declaran como campos adicionales con `input: false`, de manera que ningún cliente puede fijarlos, ni siquiera a través de las rutas de actualización del propio Better Auth; esta propiedad se verifica con pruebas. Se optó por los campos adicionales en lugar del complemento `admin` de la biblioteca, porque este expone rutas propias que eludirían las reglas de negocio de la plataforma.

Esas reglas son dos salvaguardas. La primera impide que un cambio deje la plataforma sin administradores activos (error 409 `last_admin`), y se aplica al degradar, bloquear o eliminar al último administrador, incluida la baja de la propia cuenta. La segunda impide que un administrador se degrade, bloquee o elimine a sí mismo cuando existe otro administrador (error 409 `self_demotion`). Bloquear a una persona elimina sus sesiones, y un _hook_ de base de datos impide crear otras nuevas.

=== Primer administrador y comprobación en tres capas

Dado que el rol se concede desde el panel, el primer administrador debe existir de antemano. Un _script_ idempotente (`seed:admin`) crea o promueve una cuenta a partir de un correo electrónico, de modo que puede ejecutarse varias veces sin efectos adversos y se utiliza tanto para el administrador inicial como para conceder acceso al tribunal.

El control de acceso se aplica en tres capas redundantes. Un _proxy_ de Next.js (`proxy.ts`) redirige con un 307 a `/login` cuando no existe cookie de sesión en las rutas `/account` y `/admin`, como filtro optimista que no contacta con la base de datos. Después, cada página consulta `GET /api/me` en el servidor, reenviando la cookie, y muestra una vista 403 a quien no es administrador. Por último, la API vuelve a comprobar el rol en cada ruta, por lo que una interfaz manipulada no concede privilegios. Las pruebas de integración cubren el flujo del enlace mágico, las cookies de producción, el perfil, las rutas de administración y el _script_ de siembra.

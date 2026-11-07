== Seguridad y autenticación <sec:seguridad>

=== Modelo de roles y autenticación sin contraseña

La plataforma define dos roles de usuario: usuario registrado y administrador. Los datos de visualización pública —precios, mapas, comparativas— son accesibles sin registro para cualquier visitante, en coherencia con el principio de apertura de datos que orienta el proyecto. El registro aporta funcionalidades adicionales, como la gestión de la cuenta y, en las ampliaciones futuras opcionales, la gestión de reportes ciudadanos propios. El rol de administrador habilita el acceso al panel de gestión de usuarios y a la administración de la plataforma.

El mecanismo de autenticación se basa en enlaces mágicos (_magic link_) sin contraseña. La persona usuaria introduce su correo electrónico, la plataforma le envía un enlace de un solo uso y, al abrirlo, se crea la sesión. La implementación se apoya en Better Auth, una biblioteca de autenticación para TypeScript montada en Hono bajo la ruta `/api/auth/*`. El envío de los correos se realiza con Scaleway Transactional Email, y los registros SPF, DKIM y DMARC del dominio se configuran en Cloudflare para garantizar la entregabilidad y evitar la suplantación del remitente.

Esta decisión sustituye al diseño de la PEC2, basado en credenciales de correo y contraseña con _tokens_ JWT sin estado. Se eligió un modelo sin contraseña por tres motivos. En primer lugar, la plataforma no almacena contraseñas, de modo que una filtración de la base de datos no expone credenciales reutilizables. En segundo lugar, desaparecen los flujos de recuperación y cambio de contraseña, que son una fuente habitual de errores y de ataques. En tercer lugar, se reduce la superficie de ataque asociada a la fuerza bruta y al relleno de credenciales.

Las sesiones se almacenan en el servidor, en la base de datos MongoDB, y el navegador recibe una _cookie_ con los atributos `HttpOnly`, `Secure` y `SameSite=Lax`, compartida entre los subdominios de la plataforma (`viviendaencrisis.com` y `api.viviendaencrisis.com`). La ventaja frente a los JWT sin estado es la revocación inmediata: al bloquear a una persona usuaria o cerrar una sesión, basta con eliminar el registro de sesión para que el acceso deje de ser válido. Con JWT de corta duración, el acceso persistiría hasta la expiración del _token_. La ejecución de la API en contenedores, que mantienen conexiones con la base de datos, hace viable este modelo (sección @sec:decisiones-infra).

=== Roles dinámicos y protección de endpoints

El primer administrador se crea mediante un _script_ de inicialización (_seed_). A partir de ese momento, los administradores conceden o revocan el rol desde el panel de administración, sin necesidad de intervenir en la base de datos. Se aplican dos salvaguardas: ningún administrador puede retirarse el rol a sí mismo y no es posible eliminar al último administrador. Estas reglas evitan que la plataforma quede sin gestión. El tribunal accede con su propio correo electrónico, al que se concede el rol de administrador.

La capa de autorización se implementa como _middleware_ en Hono. Cada petición a un endpoint protegido pasa por el middleware de autenticación, que resuelve la sesión a partir de la _cookie_ y comprueba su vigencia. Si no existe sesión válida, el middleware responde con un código 401 (no autorizado) sin procesar el cuerpo de la petición. Para los endpoints que requieren el rol de administrador, un segundo middleware comprueba el rol almacenado en el usuario y responde con 403 (prohibido) si no corresponde.

Los endpoints de lectura pública no pasan por el middleware de autenticación, lo que reduce la latencia y evita que errores en el flujo de autenticación afecten a la funcionalidad principal para usuarios no registrados. Esta decisión implica que los datos expuestos por estos endpoints no deben contener información personal, requisito que se satisface por diseño dado que las fuentes de datos son todas de carácter público.

=== Consideraciones OWASP Top 10

El diseño de la seguridad de la plataforma toma como referencia el OWASP Top 10 @owasp_top10_2021, la lista de las diez vulnerabilidades web más críticas publicada por el _Open Web Application Security Project_ (edición 2021). A continuación se describen las medidas previstas para las categorías de mayor relevancia en el contexto de este proyecto.

*Inyección (A03).* Los datos proporcionados por el usuario —filtros de búsqueda, identificadores, parámetros de paginación— nunca se interpolan directamente en consultas a MongoDB. Se utilizan exclusivamente las APIs de consulta del cliente oficial de MongoDB para Node.js, que parametrizan las consultas y previenen la inyección de operadores BSON maliciosos. Los esquemas de validación de entrada con Zod rechazan valores que no coincidan con el tipo, el formato y el rango esperados antes de que alcancen la capa de persistencia.

*Fallos de identificación y autenticación (A07).* Al no existir contraseñas, se eliminan los riesgos asociados a su almacenamiento, reutilización y fuerza bruta. Los enlaces mágicos son de un solo uso y de corta vigencia, y su emisión se limita en frecuencia por dirección de correo y por IP para evitar el envío masivo de mensajes. Las sesiones son revocables en el servidor y la _cookie_ no es accesible desde JavaScript.

*Exposición de datos sensibles (A02).* Las respuestas de la API no incluyen campos internos de los documentos MongoDB (identificadores de sesión, _tokens_ de verificación) que no son necesarios para el cliente. Los esquemas de respuesta se definen explícitamente y excluyen cualquier campo no declarado, evitando la filtración accidental de campos añadidos en el futuro.

*Falsificación de petición en sitios cruzados — CSRF (A01 parcial).* Dado que la autenticación se basa en una _cookie_ de sesión, se aplican tres defensas: el atributo `SameSite=Lax`, que impide el envío de la _cookie_ en peticiones mutantes originadas en otros sitios, la verificación del origen (`Origin`) de las peticiones por parte de Better Auth y una lista explícita de orígenes de confianza limitada a los dominios de la plataforma.

*Scripting en sitios cruzados — XSS (A03 parcial).* Next.js escapa automáticamente el contenido dinámico renderizado mediante JSX, lo que previene la inyección de HTML por defecto. Los datos provenientes de la API que se muestran en el cliente no se insertan mediante `dangerouslySetInnerHTML`. La política de seguridad de contenido (Content Security Policy, CSP) se configura como encabezado de respuesta HTTP para restringir las fuentes de scripts, estilos e imágenes a los dominios autorizados.

*Componentes vulnerables (A06) y fallos de integridad (A08).* La pipeline de integración continua ejecuta `pnpm audit` para detectar dependencias con vulnerabilidades conocidas y `gitleaks` para detectar secretos incorporados por error al repositorio (sección @sec:calidad-ci).

=== Gestión de secretos y configuración de entornos

Ningún secreto —clave de firma de Better Auth, credenciales de la base de datos, credenciales del servicio de correo— se almacena en el repositorio de código, que es público. La gestión de secretos se realiza mediante variables de entorno, inyectadas en tiempo de ejecución por la plataforma de despliegue (Scaleway Secrets Manager) o, en el entorno de desarrollo local, mediante un fichero `.env.local` excluido del control de versiones a través de `.gitignore`. El repositorio incluye un fichero `.env.example` que documenta las variables necesarias sin revelar valores reales.

La comunicación entre el cliente y la API, y entre la API y la base de datos, se realiza exclusivamente mediante HTTPS y TLS. En el entorno de producción, los certificados TLS son gestionados por Scaleway (Let's Encrypt) y la conexión con MongoDB Atlas exige TLS. En el entorno de desarrollo local se trabaja sobre HTTP dentro de la red del equipo del desarrollador.

La base de datos en MongoDB Atlas introduce una consideración adicional de seguridad. Dado que los contenedores de Scaleway carecen de IP de salida fija, la lista de acceso de Atlas admite cualquier origen (`0.0.0.0/0`), de modo que la protección descansa en el cifrado TLS, en un usuario de base de datos con permiso `readWrite` solo sobre la base `viviendaencrisis` y en una contraseña aleatoria de 40 caracteres guardada en los gestores de secretos. Este riesgo aceptado se justifica en la sección @sec:decisiones-infra y se revisará en la auditoría de seguridad de P4.

=== Protección de datos personales y observabilidad <sec:privacidad>

Al almacenarse correos electrónicos, la plataforma trata datos personales y queda sujeta al RGPD. Se publica una página `/privacy` con la política de privacidad, y la recogida se limita al correo electrónico necesario para la autenticación. No se emplea ningún otro mecanismo de seguimiento.

La observabilidad se limita a dos servicios. Sentry, en su región de la Unión Europea, registra los errores del frontend y de la API. Umami Cloud, un servicio de analítica web que no utiliza _cookies_, mide el uso de la plataforma y solo se activa tras la aceptación de un aviso de consentimiento.

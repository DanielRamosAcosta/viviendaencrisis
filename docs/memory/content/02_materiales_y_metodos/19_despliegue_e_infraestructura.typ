== Despliegue e infraestructura <sec:despliegue>

=== Arquitectura de despliegue: Scaleway y MongoDB Atlas

La plataforma se despliega sobre dos proveedores de infraestructura con centros de datos en Europa. El cómputo —frontend y API— se aloja en Scaleway, proveedor del grupo iliad. La elección de Scaleway frente a proveedores de mayor tamaño como AWS o Google Cloud responde a dos criterios: su compromiso documentado con el uso de energía renovable en sus instalaciones @scaleway_environment_2025, coherente con los objetivos de sostenibilidad descritos en la sección 1.3 del trabajo, y su modelo de precios ajustado a proyectos de escala reducida. La persistencia se aloja en MongoDB Atlas, el servicio gestionado de MongoDB, en su clúster gratuito M0 desplegado en la región AWS eu-west-3 (París).

La arquitectura separa los tres componentes del sistema en servicios independientes. El frontend —aplicación Next.js— y el backend —API Hono sobre Node.js— se despliegan como _Serverless Containers_ de Scaleway: contenedores Docker que la plataforma ejecuta bajo demanda, escala en función del tráfico y detiene cuando no hay peticiones activas. La base de datos se consume como servicio gestionado en MongoDB Atlas, que delega en el proveedor la actualización y la disponibilidad del servidor. El dominio `viviendaencrisis.com` se gestiona en Cloudflare DNS: la web se sirve en `viviendaencrisis.com` y `www`, y la API en `api.viviendaencrisis.com`. Cada nombre apunta mediante un registro CNAME sin proxy (_DNS-only_) al contenedor correspondiente de Scaleway, y el certificado TLS lo emite Let's Encrypt a través de Scaleway. La @fig:infrastructure ilustra las relaciones entre estos componentes y la pipeline de CI/CD que los despliega.

#figure(
  image("/images/infrastructure.png", width: 100%),
  caption: [Diagrama de infraestructura de despliegue: integración continua, DNS, contenedores en Scaleway y base de datos en MongoDB Atlas.],
) <fig:infrastructure>

=== Decisiones de infraestructura revisadas respecto a la PEC2 <sec:decisiones-infra>

Durante la fase de desarrollo se revisaron dos decisiones de la entrega anterior: el servicio de base de datos y el modelo de ejecución de la API. Ambas se documentan aquí con su justificación, dado que alteran el diseño descrito en la PEC2.

*Base de datos: MongoDB Atlas M0 en lugar de Scaleway Managed Database for MongoDB.* El motivo es económico. El nodo de MongoDB más económico de Scaleway (PLAY2-NANO, 2 vCPU y 4 GB de memoria) cuesta 0,1077 €/h en la región fr-par, resultado de sumar 0,04 €/h por el nodo y 0,0677 €/h por la gestión del servicio @scaleway_pricing_2026. Esto equivale a unos 2,58 €/día y 78 €/mes, y a unos 124 € hasta la defensa prevista a finales de enero de 2027, sin contar el almacenamiento. El clúster M0 de Atlas no tiene coste. Sus límites documentados son 512 MB de almacenamiento incluyendo índices, 100 operaciones por segundo y 500 conexiones simultáneas @mongodb_atlas_free_limits_2026, y se consideran suficientes para el volumen esperado, siempre que las geometrías se simplifiquen. La región de París mantiene el argumento de residencia de los datos en la Unión Europea frente al RGPD.

Esta decisión implica un riesgo aceptado. Los _Serverless Containers_ de Scaleway no tienen una dirección IP de salida fija, por lo que la lista de acceso por IP de Atlas debe admitir cualquier origen (`0.0.0.0/0`). Se compensa con cuatro medidas: conexión con TLS obligatorio, un usuario de base de datos con permiso `readWrite` únicamente sobre la base `viviendaencrisis`, una contraseña aleatoria de 40 caracteres y su almacenamiento exclusivo en gestores de secretos, nunca en el repositorio público.

*Backend: _Serverless Container_ en lugar de _Serverless Function_.* Hono no dispone de un adaptador oficial para Scaleway Functions; sus adaptadores oficiales abarcan, entre otros, Node.js, AWS Lambda, Vercel, Cloudflare, Deno y Bun @hono_adapters_2026. Desplegar la API como función habría exigido escribir un adaptador propio y empaquetar el código en un fichero zip. Además, cada arranque en frío reabriría la conexión con MongoDB. Un contenedor ejecuta Hono con su adaptador oficial de Node.js, comparte el mismo _Dockerfile_ entre desarrollo local y producción y reutiliza las conexiones abiertas. Además, el modelo de sesiones en servidor descrito en la sección @sec:seguridad se beneficia de esa reutilización de conexiones.

El impacto económico de este cambio es despreciable. Los _Serverless Containers_ se facturan a 0,00001 €/vCPU·s y 0,000002 €/GB·s, y las _Serverless Functions_ a 0,000017 €/GB·s y 0,15 € por millón de peticiones @scaleway_pricing_2026. Durante el desarrollo se mantiene la escala a cero. Durante la semana de defensa se fija un mínimo de una instancia, lo que, con 0,25 vCPU y 512 MB, supone unos 9 €/mes.

=== Contenerización con Docker

El frontend Next.js y el backend Hono se empacan como imágenes Docker antes de su despliegue. La contenerización garantiza la reproducibilidad del entorno de ejecución: la imagen construida en la pipeline de CI es exactamente la misma que se despliega en producción, eliminando las discrepancias entre entornos debidas a diferencias en versiones de dependencias o configuración del sistema operativo.

Las imágenes Docker siguen el patrón de _multistage build_ para minimizar el tamaño del artefacto final. En una primera etapa (_build stage_), se instalan todas las dependencias de desarrollo y se compila la aplicación TypeScript. En una segunda etapa (_runtime stage_), partiendo de una imagen base mínima de Node.js Alpine, se copian únicamente los artefactos compilados y las dependencias de producción, descartando el código fuente, los módulos de desarrollo y las herramientas de compilación. Este enfoque reduce el tamaño de la imagen de producción y la superficie de ataque potencial.

Las imágenes se construyen con etiquetas que incluyen el SHA del _commit_ de Git que las originó, lo que garantiza la trazabilidad entre cualquier versión desplegada y el código fuente exacto que la generó. El registro de imágenes utilizado es el _Container Registry_ de Scaleway, privado y dentro de la misma red de la infraestructura de despliegue.

=== Pipeline de CI/CD con GitHub Actions

La pipeline de integración continua y entrega continua (CI/CD) se implementa con GitHub Actions. Su funcionamiento se integra con el flujo de trabajo descrito en @sec:metodologia_desarrollo. En cada _pull request_ se ejecuta el conjunto de barreras de calidad descrito en la sección @sec:calidad-ci. La rama `main` está protegida y solo admite cambios cuyos _checks_ hayan finalizado correctamente.

El despliegue es continuo. Cada integración en `main` lanza el _workflow_ de despliegue, que construye las imágenes Docker del frontend y de la API, las publica en el registro de Scaleway y actualiza los contenedores _serverless_ para que utilicen la nueva imagen. El _workflow_ sube además los mapas de código fuente (_sourcemaps_) a Sentry, para poder interpretar los errores de producción, y finaliza con una comprobación de salud (_health check_) del servicio desplegado. Scaleway gestiona el cambio de versión sin interrupción mediante la sustitución progresiva de instancias.

Las variables de entorno y los secretos necesarios para la compilación y el despliegue —credenciales del registro, secreto de Better Auth, URI de conexión a MongoDB Atlas, credenciales del correo transaccional— se almacenan en el almacén de secretos de GitHub Actions y en Scaleway Secrets Manager, sin que queden registrados en el repositorio ni en los _logs_ de la pipeline.

=== Entornos: desarrollo y producción

Se definen dos entornos de ejecución. En esta fase no se mantiene un entorno de preproducción (_staging_): la calidad se garantiza mediante la integración continua en cada _pull request_, que incluye pruebas de integración contra una base de datos real y pruebas extremo a extremo, y mediante la comprobación de salud posterior a cada despliegue.

*Desarrollo* (`dev`) es el entorno local de cada sesión de trabajo. El frontend se ejecuta con el servidor de desarrollo de Next.js, que ofrece recarga en caliente (_hot reload_) y mensajes de error detallados. El backend Hono se ejecuta con el modo de observación (`--watch`) de Node.js. La base de datos puede ser una instancia local de MongoDB o una base de datos de desarrollo en el clúster de MongoDB Atlas. Las variables de entorno se gestionan mediante ficheros `.env.local` excluidos del repositorio.

*Producción* (`prod`) es el entorno accesible públicamente: la web en `viviendaencrisis.com` (y `www`) y la API en `api.viviendaencrisis.com`. Utiliza la misma imagen Docker que se ha verificado en integración continua y apunta a la base de datos de producción de MongoDB Atlas y a los secretos de producción. Los despliegues en producción solo se realizan desde la rama `main`.

=== Observabilidad y analítica

La observabilidad se limita a los servicios estrictamente necesarios. Sentry, en su región de la Unión Europea, recoge los errores del frontend y de la API. Umami Cloud proporciona analítica web sin _cookies_ y se activa únicamente tras el consentimiento de la persona usuaria mediante un aviso específico. La página `/privacy` informa del tratamiento de datos personales conforme al RGPD (sección @sec:privacidad). No se emplea ningún otro mecanismo de seguimiento.

=== Sostenibilidad energética del despliegue

Respecto al cómputo, Scaleway opera sus centros de datos con un coeficiente de efectividad energética (PUE, _Power Usage Effectiveness_) inferior a 1,5, por debajo de la media del sector, y se abastece de energía procedente de fuentes renovables certificadas @scaleway_environment_2025. Esta característica es coherente con el análisis del impacto en sostenibilidad realizado en la sección 1.3 del trabajo, donde se documenta que la elección de infraestructura con compromiso de energía renovable reduce la huella de carbono operativa de la plataforma.

El modelo _serverless_ contribuye adicionalmente a la eficiencia energética: los recursos de cómputo se asignan únicamente durante la ejecución de las peticiones y se liberan inmediatamente después, en contraste con el modelo de servidor permanente que consume energía incluso en ausencia de tráfico @akour_serverless_2025. Para una plataforma de datos públicos con patrones de uso discontinuos —concentrados en horario diurno laboral y con picos en momentos de difusión mediática—, el modelo _serverless_ ofrece tanto ventajas económicas como ventajas medioambientales respecto a la provisión de capacidad estática.

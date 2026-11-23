== Panel de administración <sec:impl-admin>

El panel de administración, previsto inicialmente para la fase siguiente, se adelantó a esta entrega por formar parte del MVP. Se compone de dos páginas, `/admin` y `/admin/users`, accesibles únicamente a las personas con el rol de administrador, y de un conjunto de rutas de la API bajo `/api/admin` que aplican de nuevo el control de acceso en el servidor (@sec:impl-auth).

=== Indicadores del panel

La página `/admin` presenta, mediante tarjetas de estadística, el número de cuentas (totales, administradoras, bloqueadas y creadas en los últimos siete días) y el volumen de datos cargados (territorios y observaciones). La API calcula estas cifras en `GET /api/admin/stats`. El campo de la última carga de datos devuelve valor nulo, porque el proceso ETL todavía no registra sus ejecuciones, una carencia que se anota entre las limitaciones de la beta (@sec:impl-beta).

=== Gestión de usuarios y roles

La página `/admin/users` ofrece una tabla paginada con búsqueda por correo o nombre y filtro por rol, implementados como un formulario GET que funciona sin JavaScript. Para cada cuenta, el administrador puede conceder o revocar el rol de administrador, bloquear o desbloquear, y eliminar. Cada acción exige una confirmación en un diálogo nativo accesible, la interfaz se actualiza en cuanto la API confirma el cambio, se recargan los datos del servidor y el resultado se anuncia mediante una región `aria-live`. La fila de la propia cuenta no muestra acciones.

Las salvaguardas descritas en la @sec:impl-auth se reflejan en mensajes específicos cuando la API responde 409 (`last_admin` y `self_demotion`), de modo que la interfaz explica el motivo del rechazo y no muestra un error genérico. La @fig:impl-admin recoge la tabla de usuarios.

#figure(
  image("/images/beta/admin.webp", width: 100%),
  caption: [Gestión de usuarios del panel de administración (captura parcial).],
) <fig:impl-admin>

=== Control de acceso y pruebas

El acceso se protege en tres capas: el _proxy_ de Next.js, la comprobación de la sesión y del rol en el servidor al renderizar cada página, y la verificación en cada ruta de la API. Quien no es administrador recibe una vista de acceso denegado (403). La página de cuenta (`/account`) permite, además, editar el nombre, consultar los datos de la sesión, cerrar sesión y eliminar la cuenta tras una confirmación, en cumplimiento del derecho de supresión.

Las pruebas unitarias cubren la tabla de usuarios (estado vacío, ausencia de acciones en la fila propia, concesión con confirmación, cancelación, error `last_admin` y eliminación). Las pruebas extremo a extremo, organizadas con el patrón _Page Object_ (`admin-users.page.ts`), verifican los flujos de gestión de usuarios y la comprobación de accesibilidad automática de las páginas (@sec:impl-testing).

# Guion — vídeo de demostración P3 (máx. 5 min)

**Formato:** MP4 H.264, 1080p, grabación de pantalla con voz en off. Nombre del fichero: `PAC3_video_Ramos_Acosta_Daniel.mp4`.
**URL:** https://viviendaencrisis.com (alternativa: https://viviendaencrisis0af3b1f1-web.functions.fnc.fr-par.scw.cloud).
**Preparación:** ventana de navegador limpia, 1440×900, zoom 100 %, sesión iniciada como admin en otra pestaña, banner de cookies aún sin responder.

| Tiempo | Pantalla | Voz en off (orientativa) |
|---|---|---|
| 0:00–0:25 | Landing, hero animado | «Vivienda en Crisis es un observatorio público de datos abiertos sobre el mercado de la vivienda en España. Esta es la beta de la PEC3, desplegada en producción.» |
| 0:25–0:55 | Selector «¿Dónde vives?» → elegir Comunitat Valenciana | «La portada está pensada para el público general: elijo mi comunidad y la web me cuenta, con datos oficiales, cuánto ha subido el alquiler frente a la renta, cuánto se come de mis ingresos y si mi zona cumple los criterios de tensión de la Ley de Vivienda.» |
| 0:55–1:10 | Banner de cookies → Rechazar / Aceptar; pie → Privacidad | «Solo se mide la visita si el usuario lo acepta; la cookie de sesión es la única imprescindible.» |
| 1:10–1:50 | /prices/map: compraventa por provincias → clic en Madrid → municipios → panel lateral | «El mapa coroplético muestra el precio por metro cuadrado por comunidad, provincia y municipio. Al entrar en una provincia se cargan sus municipios con más detalle. Junto al mapa hay una tabla equivalente accesible con teclado.» |
| 1:50–2:15 | Indicador «Zonas tensionadas (aprox.)» | «Esta capa aproxima los criterios de la Ley 12/2023: en seis comunidades el alquiler ha subido más de tres puntos por encima del IPC en cinco años. Es una aproximación con datos abiertos, no la declaración oficial.» |
| 2:15–2:50 | /prices/affordability: alquiler vs renta base 100 | «Aquí se ve la brecha: desde 2015, en la Comunitat Valenciana el alquiler ha subido casi cinco puntos más que la renta. La nota metodológica explica las limitaciones de los datos.» |
| 2:50–3:15 | /prices/evolution y /prices/compare (cambiar zonas; mostrar la URL) | «Las herramientas para periodistas permiten comparar zonas y periodos; la selección queda en la URL para compartirla y cada gráfico incluye su tabla de datos.» |
| 3:15–3:30 | /data/download → descargar CSV; /data/methodology | «Los datos se pueden descargar en CSV, con sus fuentes y licencias documentadas.» |
| 3:30–4:05 | /login → email → correo recibido → enlace → /account | «El acceso es sin contraseña, con un enlace mágico que llega por correo. El usuario gestiona su perfil desde su cuenta.» |
| 4:05–4:40 | /admin y /admin/users: estadísticas, buscar, conceder admin; intentar quitarse el rol a sí mismo → aviso | «El panel de administración muestra estadísticas y permite gestionar usuarios y administradores, con salvaguardas: no se puede eliminar al último administrador ni retirarse el rol a uno mismo.» |
| 4:40–5:00 | GitHub: PR con checks en verde → Actions deploy (o diapositiva final) | «Cada cambio pasa por integración continua —tests, accesibilidad, Lighthouse y seguridad— y se despliega automáticamente en Scaleway. Gracias.» |

**Consejos:** ensayar una vez sin grabar; tener el correo del enlace mágico ya abierto en otra pestaña para no esperar; si algo tarda en cargar (arranque en frío del contenedor), hacer una visita previa a la web justo antes de grabar.

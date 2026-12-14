# VB-94 — Recorrido real del cliente con acceso contextual

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`; HEAD comprobado `0295c6b`.

## Alcance y resultado

Se consultó Jira VB-94: QA-006 Pruebas end-to-end del cliente, prioridad Highest/P0, Lizbeth, Por hacer. Dependencias VB-52, VB-21 y VB-54 en Listo. El ticket pide explorar, login/registro contextual, reservar y consultar propias, sin mezclar las reservas personales de un owner con las de sus clientes.

Se verificó el recorrido anónimo → directorio/negocio/servicio → rechazo de reserva sin sesión → login contextual → reserva con cliente existente → Mis citas → descarga real .ics → separación entre cliente y owner. No se detectó un fallo funcional que requiriera cambiar código fuente. Se añade evidencia; no se declara completo todo VB-94 ni se cambia Jira.

## Entorno

- Aplicación real Next dev/Webpack en `http://localhost:3150`, PostgreSQL local aislado `vb12_1797030208839_ui_test`, reutilizando únicamente fixtures sintéticos del ensayo anterior.
- Navegador integrado limpio, cuentas seed existentes owner9001/client9002. No se crearon cuentas, cambiaron credenciales ni enviaron mensajes externos.
- Resend/remitente vacíos en el servidor QA; ningún correo enviado. No se cambió `.env`, base de desarrollo o Neon. Servidor temporal detenido al terminar.
- Única escritura funcional nueva: reserva QA **9410** del cliente9002, servicio9304, negocio9103. Se conserva como evidencia; no se borraron datos ni reservas anteriores.
- Sin mocks, VoiceOver, push, commit, cambios de PR#11/Jira, merge o despliegue.

## Recorrido y evidencia

| Paso | Resultado observado |
| --- | --- |
| Cerrar sesión owner y abrir Explorar | Navegación anónima; auth/me401 y directorio200, con dos páginas por la cantidad de fixtures |
| Buscar `integracion`, provincia/cantón San José | Una coincidencia QA VB12 Integración, ubicación correcta |
| Abrir negocio y Ver horarios | Navegación real `/businesses/9103` → `/services/9304`, sin sesión |
| Lista,28dic09:00 y doble confirmación anónima | Un POST appointment401; acceso contextual `/login?next=/services/9304`, sin apartar el cupo |
| Login → Crear cuenta → Iniciar sesión | Formulario de registro mostró servicio seleccionado y retorno a9304; ambos enlaces conservaron next/intent. No se envió alta |
| Contraseña incorrecta de cuenta QA existente | Login401, error específico enfocado, correo/contexto conservados |
| Login correcto cliente | Login200 y retorno al servicio9304; sin navegación al negocio del owner |
| Volver a elegir28dic09:00–09:30 y nota QA | Resumen mostró servicio/negocio/lugar, duración y hora de Costa Rica |
| Doble clic Confirmar cita | Un POST201, confirmación enfocada, reserva9410; informó envío no configurado sin confundirlo con reserva fallida |
| Ver mis citas → Lista → detalle | Cliente vio sus seis reservas del periodo, incluida9410, estados e historial. Detalle sin participantes/contactos de terceros ni controles del owner; su propia nota sí es visible |
| Descargar cita(.ics) | Descarga real completada por el navegador: `virtual-buddy-cita-9410.ics` en Descargas |
| Escape desde la descarga/detalle | Cerró diálogo y devolvió foco a su fila |
| Panel con cliente sin negocios | Solo onboarding propio y opción de reservar/crear su negocio; no mostró negocios de9001 |
| Cerrar sesión cliente y entrar owner con intent business | Retorno a Panel autorizado |
| Mis citas del owner | Tres reservas personales, ninguna fila de9410/28dic; consultas `mine=true&business=true` |
| Agenda owner, negocio9103, Lista/detalle |9410 aparece como Ana Cliente; detalle autorizado muestra cliente/contacto/nota y acción owner. Ninguna cancelación ejecutada |

El login conserva el servicio, no garantiza conservar un horario seleccionado ni una nota durante la navegación de autenticación. Se volvió a seleccionar un cupo vigente después del acceso y la nota sintética se añadió entonces. No se amplió el contrato de contexto de VB-21.

## Comprobación independiente

Script temporal de solo lectura con guard de host/sufijo de base y comprobación `current_database()`:

- 9410 tiene `userId=9002`, `serviceId=9304`, estado `confirmed`, inicio `2026-12-28T15:00:00.000Z` (09:00 Costa Rica).
- Exactamente una reserva contiene la marca QA de este recorrido; no hubo duplicación por doble clic.
- El grupo previo slot5 mantiene sus tres plazas activas.
- El archivo descargado se leyó desde disco y se analizó con el parser independiente instalado `ical.js`: inicio15:00Z, fin15:30Z, estado confirmado.
- Sin nota privada, correos QA, teléfono, ATTENDEE, ORGANIZER ni token/query de sesión en el archivo.

La primera ejecución del script temporal usó incorrectamente la exportación CommonJS del parser; se corrigió únicamente en `/private/tmp` y la comprobación final pasó. No fue un error de la aplicación ni se modificaron sus dependencias.

Resultados sanitizados en `VB-94_CLIENTE_CONTEXTUAL_2026-12-11.json`. El archivo real permanece en Descargas; no se importó a Apple/Google Calendar ni se simuló sincronización.

## Pruebas y límites

- La última implementación del mismo código funcional ya había pasado268/268FE, buildWebpack/TypeScript39 y lint0errores/1advertencia previa. Esta tarea no los repitió: no hubo cambios funcionales que lo justificaran. Tampoco se ejecutó suite destructiva.
- El log QA confirma401/200 de login,401/201 de reserva y consultas mine/owner separadas; no se observaron500. Consulta final de consola del navegador limpio: sin errores.
- Fast Refresh efectuó una recarga completa durante la navegación inicial del servidor dev. Se volvió a leer el estado y se aplicaron filtros después de esa recarga. Esto no se presenta como prueba de una recarga en producción ni como defecto corregido.
- No se repitió matriz responsive completa en esta ejecución; los informes anteriores conservan su evidencia local. Sin certificación WCAG, VoiceOver o pruebas físicas.
- **Pendientes reales:** registro completo de una cuenta nueva desde navegador, entrega real de correo y Preview/CI del lote local; revisión humana y resto de criterios de release. La navegación al registro no equivale a completar el alta, y aceptación local de reserva no demuestra entrega de correo.

## Borrador Jira, no publicado

Se verificó con navegador/API/PostgreSQL QA reales el recorrido anónimo→servicio→login contextual→reserva9410→Mis citas, además de error de login, rechazo401 sin sesión y doble envío. Cliente/owner conservan consultas y datos personales separados; owner autorizado ve la nueva cita en su agenda. Descarga .ics real leída con parser independiente, sin notas/contactos/tokens. Sin cambios de código funcional. Pendientes alta completa, correo real, Preview y revisión humana. No hay PR nuevo; PR#11 y los15commits locales permanecen intactos.

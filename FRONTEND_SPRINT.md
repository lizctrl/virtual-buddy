# Sprint frontend — Virtual Buddy

Referencia: 30 noviembre 2026. Se consultaron AUDITORIA_APP.md, ROADMAP_IMPLEMENTACION.md, API_CONTRACTS.md y la implementación. El árbol inicial contiene el sprint backend sin commit: estos cambios se conservan. Este sprint no modifica rutas API, modelos, esquema, contratos ni motor de reservas.

## Diagnóstico previo a cambios

| Tarea | Existe | Falta |
| --- | --- | --- |
| FE-01 | DatedEditor GROUP escribe fecha única, hora, duración, capacidad y lugar; planner muestra reservas y plazas | Diferenciar capacidad de disponibles, resumen de horario/fin, validación y avisos claros |
| FE-02 | AppointmentCalendar/AgendaDay compartidos, detalle modal y contacto del dueño; API incluye flexibleSlotId; planner privado devuelve capacidad y slots | Agrupar participantes en un solo evento; incluir grupos sin reservas; mostrar participantes y cupos en detalle sin columnas individuales |
| FE-03 | Una cuenta sirve como dueño y cliente; login acepta next de servicio; onboarding crea negocios | Conservar next en registro y enlaces cruzados; distinguir intención sin nuevos roles; evitar forzar creación de negocio al cliente |
| FE-04 | Paleta indigo/lavanda, componentes reutilizables y mensajes API compartidos | Inglés en acceso/landing/resumen/carga, consistencia de foco/errores y logout |
| FE-05 | Layout adaptable, botones de calendario, diálogo nativo y retorno al mes | Verificar móvil/escritorio/teclado, vincular errores de campos, skip link y foco de formularios |

## Contratos y límites iniciales

La agenda del dueño puede consultar business-schedule dentro del rango mensual y unir sus slots con citas paginadas por flexibleSlotId. La agenda personal no puede consultar ese endpoint privado y los slots públicos omiten grupos llenos: no es posible garantizar capacidad/ocupación total personal con la API actual. Se documentará solicitud técnica; no se simularán números. No se incorporará cancelación autónoma, lista de espera, nuevos roles ni cancelación masiva de una sesión.

Los resultados de implementación y verificación se detallan a continuación.

## Implementación incremental y aceptación

### FE-01 — Formulario grupal

**Estado:** implementado y verificado localmente.

**Archivos:** app/components/dashboard/schedule-editors.tsx, AvailabilityPlanner.tsx, schedule-controls.tsx; app/services/[id]/page.tsx.

Se reutilizó DatedEditor, HoursFields, VenuePicker y el contrato GROUP de business-schedule. Capacidad máxima queda identificada como personas; duración y capacidad exigen enteros dentro del contrato existente. El resumen muestra fecha, inicio/fin, duración, ocupación y cupos al publicar en Costa Rica. Impide guardar duraciones que terminan fuera del día y distingue ocupación de capacidad editable. Con reservas existentes informa de la restricción del servidor, sin cambiar sus reglas. El flujo de edición/guardado/cancelación vuelve el foco al botón que abrió el editor. Los slots públicos muestran cupos disponibles respecto a capacidad.

**Aceptación:** crear una sesión de fecha única, 45 minutos y tres plazas; guardarla con la API real; comprobar su horario 11:00–11:45 y 0/3 participantes, tres cupos disponibles. Cumplido en navegador móvil, fecha sintética 22 diciembre 2026. Las fechas/horas de ejemplos de prueba no se introducen como datos de producto.

### FE-02 — Un evento por sesión

**Estado:** agenda del dueño implementada y verificada; enriquecimiento del calendario personal e historial retirado depende de coordinación backend.

**Archivos:** app/components/dashboard/agenda-events.ts, AppointmentCalendar.tsx, AgendaDay.tsx; tests/frontend-ui.test.ts.

La agenda privada consulta business-schedule para el rango visible y combina los slots GROUP con sus citas paginadas por flexibleSlotId. Los participantes permanecen reservas independientes; se crea una proyección de presentación con identidad negativa estable para evitar enviarla como ID de reserva. No se alteró el algoritmo de ubicación de eventos ni el motor de disponibilidad. La misma proyección alimenta mes, día y lista lateral: un grupo ocupa un evento, incluso vacío. El detalle reutiliza el diálogo existente y muestra duración real, lugar, capacidad, ocupación y participantes con estados, contacto y notas autorizados. Las acciones corresponden a reservas individuales, nunca a una cancelación masiva implícita. Cancelled/rejected no consumen plazas.

**Aceptación:** un grupo lleno con dos reservas muestra un artículo en timeline, un elemento en lista, 2/2 plazas ocupadas y cero libres; un grupo vacío muestra un evento 0/3 con lista vacía explícita; el diálogo funciona con botón y doble clic, Escape y contención de foco. Cumplido. No se incorporan columnas por participante.

Mis citas conserva exclusivamente los datos del cliente. No se consultan horarios privados para suplir metadatos faltantes. Un slot histórico sin configuración solo se agrupa cuando varias reservas activas evidencian el grupo; capacidad no disponible se rotula expresamente. Un EXACT con cancelación y nueva reserva no se convierte en grupo. La solicitud aditiva para identificar y describir todos los grupos personales/históricos está en SOLICITUD_BACKEND_FE_GRUPOS.md, sin implementación de backend en este sprint.

### FE-03 — Intención y retorno al servicio

**Estado:** implementado y verificado localmente.

**Archivos:** app/lib/auth-navigation.ts, app/login/page.tsx, app/register/page.tsx, formularios LoginForm/RegisterForm, app/page.tsx, app/dashboard/page.tsx.

La intención de entrada es reservar o crear negocio; no constituye un rol ni modifica permisos. Registro ofrece ambas opciones. Sin servicio de origen, reservar dirige a Explorar y negocio al Panel. Login ofrece alternar intención. Cuando next contiene una ruta de servicio válida se conserva al cambiar entre login/registro y prevalece sobre la intención empresarial. Las rutas externas, arrays, query anidada y destinos arbitrarios se rechazan. No se guarda contraseña ni datos personales en localStorage.

El Panel sin negocios ofrece dos acciones claras antes del formulario; una cuenta cliente puede crear después su negocio. Se conserva BusinessOnboarding y su gestión de foco. La landing diferencia Reservar una cita, Crear mi negocio e Iniciar sesión.

**Aceptación:** una cuenta creada desde registro con next=/services/12 vuelve al servicio real, completa reserva y ve Mis citas. Esa misma cuenta entra después al Panel, crea un negocio y recibe foco en su título. Cumplido con datos sintéticos. Se verificaron además enlaces cruzados con next conservado y rechazo de redirecciones externas en pruebas. No se preserva ni garantiza el turno exacto durante la autenticación: al volver se consulta disponibilidad vigente, sin reservas provisionales nuevas.

### FE-04 — Español y componentes

**Estado:** implementado en los recorridos y componentes revisados.

**Archivos:** landing, login/registro, dashboard, AppLayout; ui/Input.tsx, Select.tsx, Button.tsx; table/Datatable.tsx, Pagination.tsx; app/lib/api/client.ts (solo textos de error de transporte).

Se traducen acceso, registro, resumen, cargas, navegación y textos por defecto de tabla/paginación. Se mantiene indigo/lavanda y la estructura existente. Los botones primarios compartidos usan indigo, campos con foco visible y estados deshabilitados. Formularios conservan campos ante errores y bloquean envíos duplicados; registro valida coincidencia de contraseña antes de llamar a la API. Logout respeta errores del servidor en vez de simular cierre exitoso. AppLayout distingue 401 de fallo de conexión/servidor y permite reintentar comprobar sesión. El resumen llama a su muestra “Reservas consultadas”, evitando afirmar un total global que el endpoint paginado no proporciona.

No se traduce contenido que los negocios/clientes escriben ni nombres sintéticos de fixtures. Los mensajes semánticos heredados en inglés que todavía envíen endpoints no usados en estos recorridos no se modifican en backend; la API conserva su message como fuente de información.

### FE-05 — Responsive y accesibilidad

**Estado:** mejoras implementadas y muestras verificadas; no equivale a certificación WCAG.

**Archivos:** componentes compartidos anteriores, AvailabilityPlanner, AgendaDay, app/dashboard/page.tsx y layouts de metadatos de dashboard/my-appointments/notifications/profile.

Input y Select generan IDs estables si faltan; vinculan label, error y aria-describedby, conservando descripciones externas y aria-invalid. Contraseña de confirmación vincula el error conocido; errores globales de acceso reciben foco sin robarlo en cada tecla. Se añaden autocomplete y límites de contrato. Los botones comunes alcanzan 44 px, el menú tiene foco visible y se incorpora Saltar al contenido. Los títulos de páginas privadas pasan a ser específicos en español para el anunciador de rutas. El enlace de salto final se comprobó con Tab/Enter: aparece fijo en x=8/y=8, mide 48 px de alto, no desplaza el contenido y lleva foco al main. Los campos revisados usan borde slate-500 para mejorar contraste, conservando la paleta.

**Aceptación observada:** sin desbordamiento horizontal en las muestras a 390 px y escritorio 1440 px; diálogo móvil entre x=12 y x=378, ancho 366 en viewport 390; foco inicial en cerrar; Shift+Tab contenido en diálogo; Escape vuelve al control disparador; Enter en el día abre timeline y enfoca Volver al calendario; crear negocio enfoca su título; abrir editor enfoca Servicio y guardar restaura foco. No se ejecutó lector de pantalla real, axe ni matriz de navegadores/dispositivos físicos, por lo que esa cobertura permanece pendiente.

Contraste medido de muestras del registro final, convirtiendo los colores computados OKLCH de Tailwind v4 a sRGB en canvas: botón principal blanco/indigo-700 8,09:1; texto secundario sobre blanco 4,84:1; borde de campo sobre blanco 4,76:1. Son muestras concretas, no medición exhaustiva de todas las variantes, imágenes o estados.

## Pruebas y resultados

| Comprobación | Resultado |
| --- | --- |
| Suite ampliada en PostgreSQL nuevo aislado | 42/42, cuatro archivos: 34 previas y ocho de navegación/agrupación |
| Pruebas nuevas | retorno a servicio, intención sin roles, redirecciones inseguras, grupo único, grupos vacíos/distintos, EXACT con cancelación, privacidad personal, capacidad histórica desconocida y liberación de plazas |
| TypeScript | Pasa, incluido por el build |
| ESLint | Cero errores; una advertencia heredada de commitlint.config.mjs |
| next build --webpack | Pasa también en Node 24.23.0; compilación de producción usada para revisar UI |
| next build predeterminado | No verificado con éxito en este entorno: Turbopack falla al crear proceso/abrir puerto interno (Operation not permitted), también tras escalación y Node 24; no se cambió la configuración del proyecto para ocultarlo |
| Registro móvil → servicio → reserva → Mis citas | Completado con API/base reales aisladas, correo externo desactivado |
| Cliente → crear negocio en la misma cuenta | Completado; foco al título del negocio |
| Formulario grupal → publicar sesión | Completado: fecha única, 11:00–11:45, capacidad tres y cupos disponibles |
| Agenda de grupo lleno y vacío | Un evento por sesión; detalle y participantes correctos; contador 2/2 y 0/3 |
| Móvil/escritorio/teclado | Muestras 390×844 y 1440×1000, Enter, Shift+Tab, Escape y restauración de foco comprobados |
| Consola del recorrido de dueño | Sin errores/advertencias en la muestra consultada |
| HTTP de regresión previo al navegador | 41/42 expectativas del escenario existente; la única futura pendiente es cancelación autónoma del cliente (404), fuera del sprint |

Las pruebas nuevas de proyección usan fixtures en memoria únicamente como tests unitarios: no se añaden mocks ni personas ficticias a la aplicación publicada. Los ensayos de navegador utilizan cuentas y negocios sintéticos guardados en una base exclusiva vb_audit_20261130_1796090536768_test, con APIs y transacciones reales. La suite final usa otra base nueva, vb_audit_20261130_1796091557801_test, con Node 24 para no truncar esos fixtures de navegador. Ninguna base de desarrollo o producción fue truncada; no hubo despliegue, cambio de esquema de aplicación ni modificación de contratos.

La automatización del navegador no pudo guardar capturas en disco por restricciones de su herramienta. Se inspeccionaron las capturas mostradas por la herramienta y el árbol de accesibilidad; no se enlazan archivos inexistentes ni se presenta una captura como prueba de conformidad total. El llenado automatizado del control nativo time no mantuvo el valor: para verificar el resumen se utilizó su setter nativo con eventos input/change. La interacción completa con ese selector en dispositivos físicos queda por comprobar.

## Hallazgo para backend/infraestructura durante la prueba

En la instancia de revisión, un POST desde el navegador abierto en http://127.0.0.1:3107 recibió 403 “Origen de solicitud no permitido”; el mismo flujo en http://localhost:3107 funcionó. Se mantuvo la protección de origen y se probaron los recorridos con localhost. Revisar con backend la normalización de hostname/origin y el proxy en staging; no usar un bypass de Origin ni ampliar permisos desde frontend. Esto es un resultado observado, no un diagnóstico confirmado de su causa interna.

## Pendientes delimitados

- Coordinar los metadatos personales/históricos de grupos: SOLICITUD_BACKEND_FE_GRUPOS.md.
- Validar Turbopack y el dominio/proxy real en CI/staging; el build Webpack local no acredita un despliegue de proveedor.
- Completar lector de pantalla, automatización axe, zoom y matriz de navegadores/dispositivos reales.
- Cancelación autónoma, recuperación de cuenta, lista de espera, roles y cancelación masiva no se incorporan al sprint.
- Revisar y separar los cambios frontend del sprint backend previo al preparar commits; el árbol inicial ya contenía ese backend sin commit y se conservó.

# PR #2 — Pruebas manuales en Preview

Fecha: 2026-12-09, Costa Rica. Rama: `codex/frontend-sprint-1`, head revisado `53ee307`. [PR #2](https://github.com/lizctrl/virtual-buddy/pull/2).

## Entorno y alcance

- [Preview probado](https://virtual-buddy-git-codex-frontend-sprint-1-virtual-buddy.vercel.app/), enlazado por el bot de Vercel en el PR. Su enlace Ready apunta al despliegue `BwJ4ExSVwymdj6Rzn3thLm2szzts`.
- Chrome real por interfaz de usuario. Escritorio: 1492 × 689 CSS px. Vista móvil emulada: 390 × 844 CSS px; no dispositivo físico. Se restauró la ventana al terminar.
- `/api/health` respondió `{"status":"success","message":"Database connection successful"}`. Esto verifica conectividad; no certifica aislamiento entre bases Preview/Production, backups ni migraciones.
- El directorio inicialmente estaba vacío y las credenciales del seed documentado fueron rechazadas. La propietaria autorizó expresamente crear datos QA en Preview. No se ejecutó seed, SQL ni cambios de esquema.
- Se probaron frontend y API desplegados mediante sus formularios reales; no mocks. Los códigos 401/409 identifican los caminos de recuperación del contrato; la evidencia de esta sesión es el resultado visible, sin captura de tráfico HTTP/HAR.

## Datos creados y estado final

- Cuenta owner/cliente: `qa.pr2.20261209@virtualbuddy.test`, nombre QA PR2 Preview.
- Cuenta cliente independiente: `qa.pr2.client.20261209@virtualbuddy.test`, nombre QA Cliente PR2 Preview.
- Contraseñas aleatorias temporales, no incluidas en este informe ni guardadas deliberadamente en el navegador. La sesión final queda abierta como owner QA para inspección; no se cambian credenciales de cuentas existentes.
- Negocio público `/businesses/1`: **QA PR2 — No reservar — 2026-12-09**, descripción explícita de datos sintéticos, San José / Montes de Oca.
- Catálogo QA reservas PR2; servicio `/services/1`: QA sesión individual y grupal, duración base 30 minutos. Lugar QA lugar sintético.
- Horario habitual lunes a viernes, 09:00–17:00. Grupo del 10 de diciembre, 15:00–16:00, capacidad 2. Apertura individual del sábado 12, 09:00–10:00, dos turnos de 30 minutos.
- Bloqueo de días completos del 14 al 15 de diciembre, ambos inclusive.
- Reserva #1: owner como cliente del grupo, confirmada; nota QA visible en detalle owner.
- Reserva #2: cita individual del owner como cliente, 10 de diciembre 09:00–09:30, confirmada.
- Reserva #3: cliente independiente en el grupo, primero confirmada y luego cancelada por el owner. Grupo final: 1/2 plazas ocupadas y una libre.
- Los datos QA permanecen identificados en Preview; no se borraron cuentas, negocios ni reservas. No se modificaron datos previos de otras cuentas.

## Matriz de resultados observados

| Recorrido | Resultado | Evidencia visible |
|---|---|---|
| Inicio y directorio vacío | Correcto | Página inicial y filtros renderizan; estado vacío sin error genérico. |
| Login inválido | Correcto | Credenciales del seed rechazadas con “Correo o contraseña incorrectos”; foco en aviso. |
| Registro con servicio seleccionado | Correcto | Login → registro conserva `next=/services/1`; cliente nuevo vuelve al servicio real tras registrarse. También se comprobó el retorno a un servicio inexistente y su error recuperable. |
| Onboarding owner y cliente | Correcto | Cuenta sin negocio ve opciones para reservar o crear negocio. Crear negocio enfoca su título; cliente independiente no ve el negocio ajeno en Panel. |
| Catálogo, servicio y lugar | Correcto | Guardados desde formularios; servicio aparece en directorio y página pública. |
| Filtros provincia/cantón | Correcto | Alajuela muestra cero coincidencias; San José / Montes de Oca recupera el negocio. Cambio a Servicios muestra el servicio filtrado. |
| Grupo y validación | Correcto | Capacidad 0 invalida resumen y deshabilita Guardar. Capacidad 2 y duración 60 publican grupo con 0/2 participantes. |
| Horario habitual | Correcto | Guardado 09:00–17:00, visible al volver. Intervalo 09:00–08:00 seleccionado con controles de hora muestra validación y no se guarda. |
| Apertura por fecha | Correcto | Sábado 12, 09:00–10:00: resumen prevé dos turnos; tras guardar aparecen 09:00 y 09:30 en reserva pública. |
| Bloqueo inclusivo | Correcto | Guardado 14–15: ambos días sin horarios públicos, 16 conserva 16 turnos. No se capturó el payload para certificar su conversión UTC exacta. |
| Reserva individual | Correcto | Reserva #2 confirmada automáticamente a las 09:00–09:30. El turno deja de ofrecerse en la siguiente carga. |
| Reserva grupal | Correcto | Reservas #1 y #3 confirmadas a las 15:00–16:00; ocupación progresa 0/2 → 1/2 → 2/2. |
| Último cupo / vista desactualizada | Correcto | Dos pestañas seleccionan el último cupo. La primera confirma #3; la segunda muestra “Ese horario ya no está disponible. Elige otro.”, limpia selección, elimina grupo agotado de los horarios y deshabilita Confirmar. Es una prueba secuencial de conflicto, no carga concurrente. |
| Sesión cerrada antes de reservar | Correcto | Selección hecha en una pestaña; logout en otra; confirmar muestra “Inicia sesión para confirmar tu cita. El horario todavía no está reservado.”, enfoca el aviso y ofrece `/login?next=/services/1`. |
| Calendario personal | Correcto | Owner como cliente ve #1 y #2 con servicio/negocio. Próxima cita lleva al día correspondiente. Cliente independiente ve únicamente #3. |
| Privacidad visual del cliente | Correcto en recorrido probado | Detalle personal no muestra participantes/contactos ajenos ni controles owner. No sustituye pruebas de autorización de API. |
| Agenda owner | Correcto | Grupo vacío y con participantes es un único evento. Con dos reservas grupales y una individual aparecen dos eventos, no tres columnas por participante. Detalle lista participantes, estados, contacto y nota. |
| Cancelar participante como owner | Correcto | Confirmación nativa “¿Cancelar la cita y liberar su horario?”; #3 queda Cancelada, ocupación vuelve a 1/2 y el cupo reaparece públicamente. |
| Mes, semana, día y retorno | Correcto | Seleccionar día abre línea de tiempo; volver al calendario mantiene fecha y foco en el día. Semana owner y reserva pública renderizan. |
| Diálogo y teclado | Correcto en controles probados | Botón y doble clic abren detalle. Escape cierra y devuelve foco. Tab desde última acción vuelve a Cerrar; Shift+Tab desde Cerrar vuelve a última acción. Radio horario funciona con Space. |
| Móvil | Correcto en muestra | Menú abre y se cierra al navegar; reserva, Mis citas, agenda y diálogo utilizables. Ancho documento 375 frente a viewport 390, sin desbordamiento global; diálogo x=12, ancho=351, límite derecho=363. Semana mantiene cuadrícula con desplazamiento interno. |
| Notificaciones internas | Correcto | Dos avisos de reservas #1/#2, con negocio, servicio, lugar, hora CR y duración 60/30 respectivamente. |
| Copiar enlace | Parcialmente verificado | UI informa “Enlace copiado” y mantiene foco. Lectura del portapapeles por herramienta devolvió vacío: contenido copiado no certificado. WhatsApp contiene ruta pública; no se envió ningún mensaje externo. |
| Correos | Fallo observado | Las tres confirmaciones indican “Tu reserva quedó guardada. El correo de confirmación no pudo enviarse.” La reserva permanece guardada. No se comprobó recepción en buzones reales. |

## Observaciones y acciones propuestas

### Correo no enviado — pendiente para lanzamiento

Reproducible en reservas #1, #2 y #3. El manejo frontend es correcto: comunica el fallo y no confunde el correo con el estado confirmado. No se atribuye una causa concreta sin logs del servidor: revisar con backend configuración de Resend/remitente, restricciones de destinatario y resultado de envío. Las cuentas `.test` no permiten validar entrega real. Repetir con buzones QA autorizados de cliente y owner antes del lanzamiento. No se cambiaron variables de entorno.

### Duración del encabezado — mejora UX

El encabezado público mantiene “30 min · Hora de Costa Rica” mientras una sesión grupal de ese mismo servicio dura 60. Tarjeta, resumen, confirmación y detalle usan el horario de 60 correctamente. Referencias locales: `app/(app)/services/[id]/page.tsx:138` muestra duración base; el resumen en la línea 169 usa la del slot. Propuesta: etiquetar duración base o mostrar la duración elegida, evitando ambigüedad. No bloqueó la reserva y no se modificó código.

### Singular/plural — corrección de textos

Detalle grupal con una plaza dice “1 plazas ocupadas” y “1 cupos libres”. Referencias: `app/components/dashboard/AgendaDay.tsx:142`, `:143`, y `agenda-events.ts:75`. Ajustar singular/plural en una tarea de consistencia. Sin impacto en el conteo observado.

## Límites y decisión

- No se reprodujeron fallos bloqueantes del flujo principal del calendario/reserva en la muestra. La prueba no constituye certificación de todo el PR ni aprobación automática de merge.
- Correo requiere diagnóstico y prueba con destinatarios reales antes de lanzar. La ausencia de metadatos grupales personales/históricos sigue bajo VB-124/VB-25; no se inventó capacidad ni se declara completado VB-20/VB-125.
- No se probaron carga concurrente real, accesibilidad con lector de pantalla, contraste automatizado, dispositivos físicos, Safari/Firefox, historial con fechas pasadas, todas las variantes de horarios, doble envío simultáneo ni aislamiento remoto de infraestructura. CI y pruebas anteriores permanecen evidencias separadas.
- Los bloqueos temporales de la automatización al interactuar con el diálogo nativo se resolvieron desde la UI de Chrome; la cancelación se verificó después. Un intento de emular tamaño no afectó la pestaña inicial; la prueba móvil solo se declara desde que `innerWidth=390` fue comprobado en la pestaña correcta.
- No se ejecutaron suites destructivas contra Preview. No se modificó código fuente, se hizo merge, commit, push, despliegue ni actualización GitHub/Jira. El informe queda local para revisión.

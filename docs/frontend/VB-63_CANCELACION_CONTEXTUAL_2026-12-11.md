# VB-63 — Confirmación accesible de cancelación en la agenda

2026-12-11. Rama `codex/frontend-sprint-1`, sobre `95b9334`. Evidencia de implementación local; el incremento permanece sin push y no modifica el PR #11.

## Alcance y diagnóstico

Jira consultado en vivo: VB-63, «HU-044 — Navegar mediante una interfaz accesible», P1, En curso, Lizbeth Montero. Exige teclado, foco, nombres y recuperación de errores en recorridos críticos; depende transversalmente de VB-62. Este incremento usa el detalle y las APIs existentes y no espera un contrato nuevo. No declara completa la auditoría WCAG ni todo VB-63. VB-41 y VB-46 ya figuran Listo; no se reabren ni cambian sus criterios.

La cancelación del owner usaba `window.confirm` con una pregunta genérica. No identificaba la reserva, cliente ni horario y trataba de la misma manera una cita individual y el cupo de un grupo. Los errores de acciones del detalle tampoco recibían foco.

## Implementación

- `app/components/dashboard/AgendaDay.tsx`: conserva `AppointmentDetail` y su único diálogo modal. La confirmación contextual incluye cliente, servicio, número de reserva y horario en Costa Rica. En grupos explica que solo se libera ese participante; en individuales explica la liberación de la cita.
- Enfoca primero «Conservar reserva». Escape, cierre y fondo descartan primero la confirmación; conservar devuelve foco al botón original. Tab/Shift+Tab mantienen el foco en el diálogo existente. Durante el envío se bloquean otras acciones y el cierre.
- Guard sincrónico local y guard existente del calendario evitan doble envío. Un error conserva contexto y enfoca su alerta. El éxito anuncia la reserva cancelada y enfoca el título del detalle; se refrescan los agregados mediante la carga autorizada ya existente.
- `app/components/dashboard/AppointmentCalendar.tsx`: elimina la confirmación nativa; el callback interno devuelve éxito/fallo para que el diálogo resuelva la confirmación. Rechaza IDs visuales negativos antes de mutar. Conserva `PUT /api/v1/appointment/{id}` con `{status:"cancelled"}`.
- El cambio se comparte desde Día, Semana y Lista porque todas usan el mismo detalle; no hay un componente duplicado. Las comprobaciones de backend y la agenda personal no cambian.

## Verificación automatizada

- 278/278 pruebas frontend, 24 archivos, con Node 24 y `/private/tmp/vb40-weekdays-vitest.mts`. Configuración aislada de las cuatro suites que preparan/truncan bases. No se añadieron tests que solo reproduzcan el JSX.
- `npm run build -- --webpack`: compilación y TypeScript correctos, 39 páginas generadas.
- `npm run lint`: 0 errores, una advertencia previa en `commitlint.config.mjs` (`import/no-anonymous-default-export`).
- `git diff --check` sin errores. La suite completa de backend no se repitió.

## Navegador y API reales, datos exclusivamente QA

Servidor `http://localhost:3150`, base desechable local `vb12_1797030208839_ui_test`, correos deshabilitados. Owner QA 9001, negocio QA 9103, servicio 9304. No se simularon respuestas de red.

1. Grupo previo del 22 de diciembre: abrir cancelación de Ana muestra reserva 9406 y su horario. Foco en «Conservar reserva». Escape conserva el detalle, cierra la confirmación y devuelve foco a «Cancelar reserva de Ana Cliente». No se canceló esa reserva.
2. Fixtures nuevos: configuración y turno grupal 9500, reservas 9500/9501, 24 de diciembre 15:00–16:00, capacidad 3. Doble clic en confirmar Ana envía un único `PUT /api/v1/appointment/9500`, respuesta 200. La ocupación pasa 2/3 → 1/3, Ana queda Cancelada, Beto sigue Confirmada; la sesión y el otro participante permanecen. Estado de éxito anunciado y foco en H4.
3. Reserva individual nueva 9502, 26 de diciembre 09:00–09:30: confirmación identifica la cita y la consecuencia. Tras desactivar temporalmente solo esta fixture, confirmar obtiene 404 real «Cita no encontrada». Alerta enfocada, confirmación y contexto conservados, sin éxito falso. Conservar vuelve al botón original.
4. Restaurada la fixture 9502, doble clic en confirmar produce un único PUT 200 adicional; queda Cancelada, aparece mensaje de éxito y foco en H4. Los registros del servidor muestran, en orden: 9500→200; 9502→404; 9502→200.
5. Tab desde el último botón vuelve a «Cerrar detalle»; Shift+Tab vuelve al último botón. Espacio en Conservar vuelve al disparador. Un segundo Escape cierra el detalle.
6. Confirmación grupal medida en 320/390/768/1440 px: documento sin desbordamiento horizontal, diálogo dentro del viewport y scrollWidth igual a clientWidth. Usa desplazamiento vertical para contenido largo. Se restableció el viewport al terminar.
7. Mis citas de la misma cuenta owner conserva tres reservas personales. Detalle de 9409 muestra negocio, capacidad y descarga .ics; no muestra participantes ajenos ni botones de cancelación del owner. Su petición sigue usando `mine=true&business=true`.

## Limpieza y límites

Las tres reservas sintéticas 9500–9502, el turno 9500 y su configuración 9500 se desactivaron al terminar, sin borrado físico. Las reservas previas 9406, 9407, 9409, 9410 y 9411 siguen confirmadas/activas. Servidor QA detenido. No se modificaron `.env`, Neon, esquema, APIs, dependencias o datos de desarrollo ni se enviaron correos.

Navegador verificado: IAB; no VoiceOver, certificación WCAG, zoom real, otros navegadores o Preview. La ejecución de acciones se probó desde Lista; Día y Semana comparten componente pero no se recorrieron otra vez. No se probaron en navegador otros estados HTTP ni el rechazo/confirmación de pendientes. Requiere revisión humana antes de publicación.

## Borrador para Jira (no publicado)

VB-63: cancelación contextual y accesible del owner integrada en AppointmentDetail, sin cambio de contrato. Ver archivos y evidencia anteriores. Cumplidos en este incremento: identificación de la acción, teclado/foco, recuperación 404, protección ante doble envío, cancelación individual de participante sin borrar la sesión y separación de agenda personal. 278 FE, build/TS y lint correctos salvo advertencia previa. Pendiente revisión humana, Preview y validaciones de accesibilidad no realizadas. Sin PR para este incremento todavía; no está incluido en PR #11. No se cambia el estado Jira.

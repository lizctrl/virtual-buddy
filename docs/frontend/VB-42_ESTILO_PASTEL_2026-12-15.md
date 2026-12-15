# VB-42 — Calendario blanco y pastel (2026-12-15)

Cambio visual solicitado por PO, misma rama codex/frontend-sprint-1. Ticket VB-42 consultado en vivo: Listo/Lizbeth/High, contexto de calendarios compartidos y dependencia VB-40. No transición ni comentario Jira. La nueva petición autoriza este ajuste visual sin reabrirlo automáticamente.

## Cambios

- Base blanca en agenda owner/personal; separadores neutros claros y sombra ligera.
- Controles de vista seleccionada en violeta; títulos de período con jerarquía más clara y controles de navegación ligeros.
- Citas confirmadas menta, pendientes rosa suave, canceladas/rechazadas gris y bloqueos crema; tonos centralizados con bordes finos. Leyenda/etiquetas siguen describiendo estados reales.
- Línea de tiempo con bordes finos en lugar de franjas gruesas, más espacio interno y medias horas discretas. Se conservan alturas calculadas, lanes, acciones y detalle.
- Reserva pública usa los mismos controles y tarjetas lavanda, con selección/foco distinguibles. Lista y panel lateral mantienen coherencia.
- Sin cambios de handlers, consultas, motor, fechas, permisos, datos, agrupación ni contratos. Se reutilizan componentes, no se crea otro calendario.

Archivos: AppointmentCalendar.tsx, AgendaDay.tsx, agenda-events.ts; CalendarToolbar.tsx, TimeGrid.tsx, TimeSlotPicker.tsx, WeekView.tsx, BookingCalendar.tsx y AppointmentList.tsx.

## Validación

- Build Webpack/TypeScript correcto, 39 páginas. ESLint de los nueve archivos sin errores.
- Primera ejecución con Node 25.8.1: 391/392; fallo de entorno en frontend-dashboard-preservation, localStorage.clear no existe. Reejecutada la suite sin cambiar código/tests con Node 24.23.0 del proyecto: 392/392, 37 archivos.
- Fixture local http://localhost:3157 con componentes reales y CSS de build; API/datos simulados expresamente, sin base de datos ni confirmaciones reales.
- 36 mediciones: owner, personal y reserva pública × Mes/Semana/Día/Lista × 320/768/1440. En todas document.scrollWidth = document.clientWidth. Anchos efectivos 305/753/1425 al existir scroll vertical; reserva sin scroll vertical 768/1440. El botón de vista activa coincide en las 36 mediciones.
- Detalle de Manicura abre; Escape restaura foco al botón de detalles real. Volver al calendario enfoca 2026-12-15. Grupo sintético conserva texto 2/6 plazas.
- Horas CR 09:00–10:00 y 10:30–12:00, alturas 84 y 126 px conservadas (60/90 minutos). Colores computados confirmados rgb(237,247,242)/rgb(36,84,65) y pendientes rgb(251,239,237)/rgb(123,62,69), bordes claros correspondientes.
- A 320 px, región semanal 251 px y contenido interno desplazable sin overflow global. Selección de horario público 09:00 comprobada checked y texto Horario seleccionado. El locator cambió de nombre al seleccionarse; la herramienta informó timeout de comprobación, pero snapshot posterior verificó selección efectiva. No se envió reserva.
- Viewport restaurado, pestaña QA cerrada y servidor detenido. Sin VoiceOver. No certifica API real, Preview, accesibilidad global ni todos los navegadores.

## Regla adicional permanente

PO exige menú y navbar siempre visibles en tablet y PC. Se crea CONSTITUTION.md y se enlaza desde FRONTEND_GUIDELINES.md, DESIGN_SYSTEM.md y AGENTS.md. AppLayout ya usa md:h-dvh/md:overflow-hidden, sidebar md:flex y navbar fuera de main, main con md:overflow-y-auto. Esta tarea ratifica y documenta tablet >=768px; no cambia código del shell ni repite pruebas previas de scroll real por cambios exclusivamente documentales. La matriz visual anterior contiene calendarios aislados, no acredita scroll del shell.

## Entrega

Cambios locales, sin commit, push, merge, despliegue ni modificación de PR #15. Índice preexistente ajeno preservado (SHA256 de git diff --cached: de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952). Selector compacto VB-30 local permanece separado funcionalmente.

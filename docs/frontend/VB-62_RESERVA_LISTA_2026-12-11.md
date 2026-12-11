# VB-62 — Horarios de reserva en lista

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, posterior a `78b55e2`. Sin commit, push, merge, despliegue ni actualización del PR #11.

## Ticket y alcance

Consultados VB-62 y VB-94. VB-62 está En curso, asignado a Lizbeth, P1; VB-52 y VB-53 están Listo. Se avanza el acceso móvil a las acciones de reserva con los componentes y contratos actuales. VB-94 aporta contexto de regresión de cliente; no se declara cumplido su recorrido integrado.

El calendario personal/del negocio ya tenía una lista de citas. Esta entrega lleva la alternativa **Lista** al calendario público de **horarios para reservar**, usando TimeSlotPicker y el flujo de confirmación existente. Son datos distintos: turnos públicos seleccionables frente a reservas autorizadas del calendario personal. No se duplican controles de selección ni se mezclan agendas privadas.

## Cambios

- `app/components/calendar/BookingCalendar.tsx`: cuarta vista Lista; navegar meses y Hoy mantiene esa presentación. Cambiar vista no envía solicitudes nuevas ni confirma reservas. La vista inicial sigue siendo Mes; fecha manual, Día y Semana conservan su comportamiento.
- `app/components/calendar/BookingSlotList.tsx`: agrupa solo los turnos recibidos del mes seleccionado, ordena los días y reutiliza TimeSlotPicker. Conserva duración, lugar/información pública, capacidad y cupos. No genera horarios, rellena huecos ni infiere disponibilidad.
- La selección devuelve el mismo objeto BookingSlot al callback actual. La página de servicio actualiza día, turno y resumen, y el POST conserva sus timestamps/slotId/venueId. No se cambia la página ni el motor de reservas.
- Las sesiones completas siguen deshabilitadas y el fieldset completo se bloquea durante el envío. Seleccionar no aparta cupos: se mantiene el botón Confirmar cita y la comprobación del servidor.
- `tests/calendar-components.test.ts`: tres pruebas nuevas de presentación/orden/mes, ubicación/capacidad/selección, sesiones completas y campo deshabilitado, vacío y aviso de confirmación explícita.

No se cambian APIs, permisos, esquema, dependencias, mensajes de correo ni política de cancelación.

## Pruebas

- Frontend: **261/261 pruebas**, 22 archivos, sin base de datos.
- Lint: **0 errores**, una advertencia preexistente en commitlint.config.mjs.
- `npm run build -- --webpack`: compilación y TypeScript correctos, 39 páginas estáticas.
- Banco temporal de navegador con la **página de servicio real y componentes reales**, Next Link/navigation adaptados y HTTP/datos explícitamente simulados. No se crearon reservas reales ni se enviaron correos.
- Lista muestra tres turnos de diciembre y excluye el turno de enero hasta navegar de mes. Capacidad 8, cupos 3 y lugar del fixture visibles; sesión completa deshabilitada.
- Space en turno del día 16 actualiza resumen a 11:00–12:30 en Costa Rica, duración 90 min, capacidad/lugar correctos. Clic en el texto visible de un turno del día 15 también selecciona correctamente. Cero POST y una lectura al seleccionar/cambiar de vista o mes.
- Enero muestra su turno; febrero vacío informa que no hay horarios publicados y permite volver con Hoy. No se fabrican turnos fuera del rango recibido.
- 320/390/768/1440 px: sin desbordamiento horizontal global; Lista de 44 px y Confirmar cita de 48 px de alto en el fixture.
- Selección del turno 42 y doble clic en Confirmar: un POST con serviceId=22, dueDate exacto `2026-12-16T17:00:00Z`, slotId=42 y venueId=1. Todos los radios deshabilitados durante el envío.
- Respuesta 409 simulada: error visible, una recarga GET, selección limpia y nota conservada; sin segundo POST automático. Se vuelve a elegir manualmente y la respuesta 200 simulada muestra Cita confirmada y enfoca su título.

## Límites y pendientes

La confirmación anterior es una prueba de interfaz con transporte simulado, no evidencia de una reserva persistida ni del control concurrente del backend. Falta recorrido autenticado en Preview, reserva y correo reales, revisión de German y matriz de navegadores/zoom. Sin VoiceOver ni certificación WCAG.

El período visible se limita a los turnos que devuelve la API; la vista Lista no amplía el horizonte de publicación. Mantiene el comportamiento previo tras un 409 o Actualizar horarios: al desmontarse y recargarse el calendario, vuelve a Mes y requiere seleccionar de nuevo. No se implementa persistencia de vista/borrador entre rutas ni almacenamiento de notas.

## Borrador de comentario Jira — no publicado

VB-62: alternativa Lista para elegir horarios públicos del mes en móvil, reutilizando TimeSlotPicker, cupos/lugares y confirmación existente. Archivos y evidencia arriba; 261 pruebas frontend, lint y compilación correctos. Regresión sintética de selección, confirmación, 409 y cuatro anchos. Pendientes: revisión humana e integración autenticada en Preview. Sin PR nuevo ni transición de Jira en esta tarea; once commits anteriores y PR #11 se mantienen sin publicar/cambiar.

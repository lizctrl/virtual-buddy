# Arquitectura compartida de navegación y calendarios

2026-12-01 · Rama `codex/VB-42-unified-calendar-layout`, basada en el commit local VB-21 `59084db`. Reglas transversales aprobadas por la propietaria. No se modifica backend, Prisma, contratos, dependencias ni despliegue.

## Diagnóstico del árbol inicial

Cada página montaba AppLayout dentro de su render, aunque algunas tenían múltiples retornos de carga/error. La navegación cambiaba esa instancia al salir de la página. Servicios/reserva no montaba AppLayout y desaparecía el sidebar. Ya existían dos archivos Sidebar/Header sin consumidores; no se reutilizaron porque duplicaban la navegación que realmente usa AppLayout. No se borraron.

Agenda owner y personal compartían AppointmentCalendar y AgendaDay, con mes/día y diálogo. AvailabilityPlanner tenía una segunda geometría mensual. La reserva seleccionaba fecha con select, mientras bloqueos y aperturas utilizaban date/datetime-local aislados. Los horarios administrativos eran únicamente entradas time. No existía vista semanal.

## Arquitectura aplicada

`app/(app)/layout.tsx` monta una única instancia de AppLayout para siete áreas de rutas. Las páginas y sus layouts de metadata se mueven a `(app)`; las URLs permanecen iguales. Se eliminan los wrappers locales. RootLayout sigue siendo el único layout raíz, por lo que este grupo no introduce recargas completas entre áreas. API, proxy y autenticación del servidor no se mueven.

AppLayout mantiene sidebar de escritorio y contenido con scroll independiente; tablet compacto, móvil con menú expandible. Anónimos ven Explorar y login, cuentas autenticadas conservan Panel/Mis citas/perfil. Detalles de negocio y servicio resaltan Explorar. Se conserva el selector de negocio en Panel. El contexto de cuenta sincroniza el nombre después de un PUT de perfil real. En cambios de ruta, foco al contenido principal.

MonthGrid y CalendarToolbar se reutilizan en agendas, disponibilidad y DatePicker. TimeGrid se extrae de AgendaDay y se usa también en WeekView; conserva carriles para eventos distintos, calcula posiciones solo para presentación y respeta la duración real. WeekView ofrece siete columnas, desplazamiento local y lista alternativa. AppointmentDetail se reutiliza para el detalle semanal. CurrentTimeLine utiliza snapshot de servidor vacío y reloj cliente por minuto en Costa Rica.

La reserva utiliza DatePicker y TimeSlotPicker, resumen y guard sincrónico contra doble envío. DateRangePicker/DateTimePicker conservan los mismos campos enviados por ScheduleBlocks. TimePicker conserva la entrada de precisión y añade elección de hora/minutos; se utiliza en HoursFields y aperturas legacy. DatedEditor/WeeklyEditor se conservan. No se calculan cupos definitivos en estos controles.

## Inventario de pantallas

La clasificación posterior corresponde a las reglas aplicables, no a una certificación de toda la funcionalidad del producto. «Parcial» identifica evidencia o contratos pendientes. Todas las páginas frontend existentes y las secciones de Panel se revisaron en código; el recorrido real comprobado se precisa más abajo.

| Pantalla | Antes | Después | Evidencia o pendiente |
| --- | --- | --- | --- |
| `/` marketing | Cumple excepción pública | Cumple | Fuera del shell por decisión; no incorpora agenda |
| `/login`, `/register` | Cumple parcialmente | Cumple parcialmente | Fuera del shell; foreground explícito sobre tarjeta blanca. Falta auditoría de lector/zoom completa |
| `/dashboard` Agenda | Cumple parcialmente | Cumple parcialmente | Shell único; día/semana/mes, foco y grupo único. Revisión humana y pruebas ampliadas pendientes |
| `/dashboard` Resumen | Cumple parcialmente | Cumple | Usa shell persistente; no se agregó calendario a estadísticas sin selección de fechas |
| `/dashboard` Catálogos y servicios | Cumple parcialmente | Cumple | Mismo shell y negocio seleccionado; no cambia contratos |
| `/dashboard` Disponibilidad habitual | Cumple parcialmente | Cumple parcialmente | Calendario existente y controles visuales compartidos de horas. Guardado real de domingo09:00–10:00 verificado |
| `/dashboard` Fechas/sesiones grupales | Cumple parcialmente | Cumple parcialmente | MonthGrid/toolbar/TimePicker; grupo real guardado. Metadata histórica depende de VB-124 |
| `/dashboard` Bloqueos/vacaciones | Requiere modificación | Cumple parcialmente | Calendarios de rango y fecha/hora; rango inclusivo real guardado. Guardado horario29dic13:00–14:00 verificado |
| `/dashboard` Aperturas anteriores | Requiere modificación | Cumple parcialmente | DatePicker/TimePicker migrados; contrato legacy intacto; apertura28dic09:00–10:00 guardada |
| `/dashboard` Ubicación/Moderación | Cumple parcialmente | Cumple | Shell y controles existentes conservados; no son selectores de fechas |
| `/explore` | Cumple parcialmente | Cumple | Shell único; directorio público conserva navegación anónima |
| `/businesses/[id]` | Cumple parcialmente | Cumple | Shell persistente y sección Explorar activa |
| `/services/[id]` reserva | Requiere modificación | Cumple parcialmente | Sidebar + calendario + turnos + resumen y confirmación reales. API omite sesiones llenas y motivos de indisponibilidad |
| `/my-appointments` | Cumple parcialmente | Cumple parcialmente | Día/semana/mes compartidos y solo citas propias. VB-125/124 pendiente para grupos históricos/personales |
| `/notifications` | Cumple parcialmente | Cumple | Shell; fecha de notificación informativa no necesita selector de calendario |
| `/profile` | Cumple parcialmente | Cumple | Shell y nombre sincronizado con guardado real; sin cambios de credenciales |
| Reservas manuales, reprogramación, recurrencia | Requiere implementación futura | Requiere implementación futura | No existen pantallas/API completas autorizadas para migrar; adoptar estándares cuando se implementen |

No se crearon menús paralelos ni una librería nueva de calendario. Los archivos originales aparecen como movimientos de Git; no se eliminaron páginas funcionales.

## Pruebas verificadas

| Comprobación | Resultado |
| --- | --- |
| Build Webpack | Compila y conserva las 38 rutas de la salida previa; tipos generados resuelven las nuevas rutas físicas |
| TypeScript | Pasa después de regenerar tipos en el build; el primer tsc encontró referencias antiguas bajo .next/types, corregidas por el build normal |
| ESLint | 0 errores; solo advertencia anterior en commitlint.config.mjs |
| Vitest frontend | 18/18, cuatro archivos sin DB; reproducible con `npx vitest run --config vitest.frontend.config.mjs`. Cuatro pruebas nuevas: fechas disponibles, zona horaria, sesión llena deshabilitada y un evento grupal con duración proporcional. Primera ejecución detectó tolerancia flotante de CSS en el test, corregida con comparación numérica aproximada |
| Reserva grupal real | Calendario → 16dic → 15:00–16:30 → resumen → doble clic en confirmar → reserva #25. Lectura API confirma exactamente una reserva de ese cliente en ese turno |
| Reserva individual real | Turno EXACT sintético creado por API existente para23dic09:00. Primer intento sin sesión devuelve401 con login contextual; tras login vuelve al servicio y confirma reserva #26 |
| Agenda personal | Reserva #25 visible en16dic, #24 previa en19dic; día→semana conserva16dic; detalle de semana muestra servicio/negocio/90min; Escape devuelve foco al disparador |
| Agenda owner |19dic se representa con un evento aunque existen dos reservas. Semana muestra2/2; diálogo real muestra ambos participantes y0cupos. No se consultan estos contactos desde Mis citas |
| Configuración visual | Nuevo grupo22dic12:30–14:00,90min,capacidad3, guardado con botones de hora y minutos. API confirma18:30Z–20:00Z y3cupos |
| Rango de bloqueo | Seleccionar24dic y26dic → guardado. API confirma24dic06:00Z hasta27dic06:00Z; calendario marca24/25/26. Envío sin fechas abre alternativa manual y enfoca campo requerido, sin enviar basura |
| Otros guardados reales | Horario habitual domingo09:00–10:00, bloqueo por horas29dic13:00–14:00 y apertura puntual legacy28dic09:00–10:00: confirmados por mensajes y listas del servidor en UI |
| Teclado | Flecha derecha en fecha24dic lleva foco a25dic sin cambiar selección; Escape del detalle devuelve foco. Menú móvil se abre y cierra al navegar |
| Perfil | Guardado sintético del nombre mediante API actual actualiza también nombre del sidebar |
| Scroll/layout | Escritorio: documento720px, sidebar720px y main720px con scroll interno1019px; un sidebar. Navegación servicio→Mis citas→Panel→perfil conserva navegación y evita wrappers anidados |
| Responsive semana |320/390/768/1440: documento305/375/768/1440px y mismo scrollWidth, sin overflow global; sidebar compacto208px en768 y256px en1440 |
| Responsive formulario grupal | Mismos tamaños, sin overflow; formulario247/317/455/1063px. Inspección visual del calendario de reserva y semana en escritorio |
| HTTP aislado |8comprobaciones: grupo/hora/capacidad, rango inclusivo, doble envío, mine owner solo propio, cliente sin calendario privado404, fixture EXACT, cupos3 del servidor y omisión pública del grupo lleno |
| Consola | Sin errores/advertencias capturados en los recorridos revisados |

Base sintética local previamente autorizada `vb_fe_vb19_20261201_1796144156713_test`, puerto3119, sin correo externo. Sin truncar ni borrar datos ni crear otra base. Las reservas25/26 son evidencia sintética, no reservas comerciales. El correo desactivado se informa en la confirmación.

No se reejecutó la suite completa destructiva sobre esta base con evidencia; los45casos del bloque previo no se presentan como ejecutados sobre estos cambios. No se verificaron CI remoto, Node24 (local25.8.1), Safari/Firefox, lector real, zoom200/400%, dispositivos físicos ni entrega de email. No se certifica WCAG completa.

## Revisión y correcciones

Se detectó en navegador que abrir el modal con el primer clic del artículo hacía que un doble clic pudiera cerrarlo con su segundo clic. Se conserva el patrón anterior: doble clic en el bloque o un clic en su botón de detalles/lista. Día y semana utilizan la misma implementación. El build final se recargó en navegador: doble clic abre el diálogo grupal, Escape lo cierra y «Volver al calendario» enfoca de nuevo el 19 de diciembre. Consola sin errores/advertencias en esa comprobación final.

## Jira y coordinación

Se consultaron las épicas VB-4 Disponibilidad y agenda, VB-5 Sesiones grupales, VB-6 Experiencia del cliente y VB-8 UX/UI y Design System, además de VB-3 para contexto. Las historias relacionadas ya existen. No crear seis duplicados con los nombres conceptuales del encargo:

| Requisito transversal | Trazabilidad existente | Situación |
| --- | --- | --- |
| Layout/sidebar permanente | VB-62, VB-63 | Criterios complementarios y evidencia del shell; no cambiar sprint/prioridad |
| Calendario unificado | VB-42, VB-54 | Día/semana/mes compartidos; no declarar completado VB-54 sin su validación propia |
| Fechas/horas visuales | VB-53, VB-40, VB-41 | Implementación de reserva, fechas y bloqueos; límites de pruebas anteriores |
| Grupo único | VB-20, VB-125, VB-19 | Vista semanal reutiliza proyección; VB-125 no desbloqueado |
| Migración de pantallas | VB-62 con este inventario | Se migran las pantallas existentes; las futuras conservan backlog propio |
| Responsive/accesibilidad | VB-62, VB-63, VB-24 | Evidencia parcial; lector y matriz completa pendientes |

Propuesta de organización: si se requiere una historia exclusiva de layout o de migración, separar el alcance de VB-62 mediante decisión de PO, conservando vínculos y sin duplicar aceptación. No se crea automáticamente ni se compromete capacidad adicional del sprint.

Coordinar con German mediante VB-25: rutas físicas cambian a `(app)`, URLs/API no cambian; documentación frontend no debe modificar reglas del servidor. `FRONTEND_GUIDELINES.md` y `DESIGN_SYSTEM.md` son estándares aprobados por PO, no un supuesto acuerdo técnico ya revisado por Backend Lead.

## Brechas contractuales que no deben ocultarse

1. VB-125 depende de VB-124: metadata de sesiones personales/históricas según `SOLICITUD_BACKEND_FE_GRUPOS.md`.
2. `/service/[id]/slots` devuelve turnos reservables. No permite distinguir públicamente una sesión llena de un día sin horarios, ni el motivo de indisponibilidad. TimeSlotPicker soporta visualmente un slot lleno si se recibe, pero el test SSR no prueba que la API lo publique.

Solicitud para discutir en VB-25, sin implementarla: si producto necesita mostrar sesiones llenas, acordar una proyección pública opcional y compatible de sesiones (id, inicio/fin, modalidad, capacidad/restantes, estado reservable/completa), sin contactos/notas de participantes ni motivos privados de bloqueo. Verificar no filtrar negocios/servicios inactivos, zona CR, permisos y paginación. Backend debe definir el contrato; frontend no debe acceder al calendario privado para suplirlo. Los motivos privados pueden seguir representándose simplemente como «sin horarios disponibles».

Revisión humana pendiente. No merge, push ni despliegue. Code Review no existe actualmente en el workflow; no sustituirlo por Listo/Done. El estado de la evidencia local y el estado de Jira deben registrarse por separado.

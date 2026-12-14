# VB-62 — Agenda mensual en lista

Fecha: 2026-12-11. Rama: `codex/frontend-sprint-1`, después de `b83edef`. Entrega local sin commit ni push; PR #11 sin actualizar.

## Jira y alcance

Consultado VB-62: En curso, responsable Lizbeth, P1; dependencias VB-52 y VB-53 Listo. El ticket exige acceso a las acciones entre 320 y 1440 px, navegación equivalente y alternativa de lista para la semana. Esta entrega añade una presentación mensual en lista, útil para leer servicios/negocios y abrir detalles en móvil sin recorrer las filas horarias, y reutiliza esa presentación en la lista semanal existente.

No se amplían permisos, contratos ni funcionalidades de reserva. No cambia la vista inicial (Mes), no se declara VB-62 completo ni se modifica Jira. Las dependencias de backend pendientes de otros tickets no se sustituyen con mocks.

## Comportamiento

- Botón **Lista** junto a Día/Semana/Mes, tanto en Mis citas como en Agenda del negocio.
- Lista únicamente el mes seleccionado, agrupada por fecha en Costa Rica y ordenada por inicio, con nombre completo de servicio, negocio en modo personal, hora y estado escrito. No es búsqueda global ni incluye los días adyacentes de la cuadrícula mensual.
- Mes anterior/siguiente y Hoy conservan la vista Lista. Volver al calendario conserva la fecha seleccionada y restaura foco en la cuadrícula.
- Mis citas mantiene los filtros de texto/estado al alternar vistas. Su contador usa las mismas fechas que la lista. No consulta agenda privada ni participantes del owner.
- Agenda del negocio reutiliza la proyección grupal existente: una fila por sesión, ocupación/capacidad y detalle con participantes. Conserva sesiones configuradas sin reservas y bloqueos, con horas recortadas al día mostrado. No utiliza IDs sintéticos para escrituras.
- Cada fila abre el diálogo existente de detalle: conserva Escape y retorno de foco, descarga .ics personal y acciones del owner según el contrato actual. No añade cancelación personal ni cancelación masiva de grupo.
- Carga/error siguen impidiendo mostrar datos incompletos como una lista válida. Se distinguen vacío real y ausencia de coincidencias por filtros.

## Archivos

- `app/components/calendar/AppointmentList.tsx`: lista compartida, grupos por día, orden sin mutar datos, bloqueos solo del negocio y reutilización de AppointmentDetail.
- `app/components/calendar/WeekView.tsx`: reemplaza el marcado de lista semanal por AppointmentList; conserva la cuadrícula y sus detalles.
- `app/components/dashboard/AppointmentCalendar.tsx`: añade modo Lista y sus límites mensuales/foco; reutiliza las lecturas paginadas y filtros actuales.
- `tests/calendar-components.test.ts`: cuatro casos nuevos para nombres/estado sin notas o contactos personales, exclusión de fechas ajenas, orden sin mutación, bloqueo completo y ausencia de bloqueos en modo personal.
- `tests/personal-calendar-filters.test.ts`: actualiza el mensaje de vacío filtrado semanal al texto del componente compartido; conserva la distinción semántica.

No se modifican endpoints, esquema, permisos, dependencias ni motor. Cambiar Mes/Lista o escribir un filtro no dispara peticiones adicionales; cambiar el mes usa la lectura existente. No se envían datos a servicios externos.

## Pruebas

- Suite frontend final: **255/255**, 22 archivos, sin base de datos.
- ESLint completo: **0 errores**, una advertencia preexistente en commitlint.config.mjs.
- `npm run build -- --webpack`: compilación y TypeScript correctos; 39 páginas estáticas.
- Banco temporal localhost con **AppointmentCalendar y sus componentes reales**, adaptador de Next Link y HTTP/datos explícitamente ficticios. No hay reservas, correos ni cambios en base real.
- Carga personal de dos páginas: 103 registros recibidos, de ellos 102 del mes y uno adyacente. Lista muestra 102 filas y contador 102/102. Alternar Mes/Lista y filtrar conserva dos lecturas, cero escrituras.
- Buscar Brisa + Canceladas deja una cita de Masaje. Enter abre detalle personal con negocio/estado y .ics; Escape devuelve foco a esa fila. La lista no imprime notas privadas; el detalle conserva su comportamiento autorizado previo.
- Siguiente mes conserva Lista y muestra vacío. No se muestran citas del mes anterior.
- Owner: bloqueo 00:00–24:00, sesión con 2/8 ocupadas en una sola fila y sesión vacía 0/8. Ambos detalles muestran capacidad y participantes correctos del fixture. Lista semanal compartida abre también el detalle del grupo.
- Respuesta 503 en página 2: se muestra error, no se renderiza lista parcial y el contador no anuncia cero. Vacío exitoso muestra mensaje de agenda vacía.
- 320/390/768/1440 px: sin desbordamiento horizontal; control Lista de 44 px y filas de al menos 44 px, 86 px en el fixture observado.
- La ordenación y protección adicional que ignora bloques en modo personal se incorporaron tras el recorrido de navegador y se verificaron con pruebas unitarias y compilación finales.

## Pendientes y límites

Sin VoiceOver, zoom real, impresión ni certificación WCAG completa. No se verificó Preview autenticado ni se reejecutaron pruebas de permisos de backend. La prueba de navegador no accionó escrituras de confirmación/cancelación: se reutilizan callbacks y diálogo existentes, con sus controles por reserva. Requieren regresión integrada al publicar.

La lista utiliza toda la paginación que ya carga el calendario; no es un endpoint de agregación ni una lista virtualizada para historiales ilimitados. El período sigue siendo un mes y el servidor sigue siendo la autoridad sobre acceso y capacidad. No se alteran los nueve commits locales previos ni los archivos ajenos preparados en el índice.

## Borrador para Jira — no publicado

VB-62: añadido modo Lista mensual en calendario personal y del negocio, con presentación compartida con la lista semanal. Reutiliza filtros, detalle, sesiones y lecturas existentes. 255 pruebas frontend correctas, lint y build correctos; QA sintética de paginación, filtros, grupos/bloqueos, errores y cuatro anchos documentada arriba. Pendientes: revisión humana y regresión autenticada de Preview. Sin PR nuevo, publicación ni transición de Jira en esta fase.

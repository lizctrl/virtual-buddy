# Calendarios web inspirados en Apple Calendar

2026-12-04. Cambio solicitado expresamente por la propietaria durante prueba manual, con cuatro referencias visuales. Rama `codex/frontend-sprint-1`; amplía la presentación autorizada de calendario/reserva, no la capacidad ni composición del Sprint1 en Jira. Consultados criterios de VB-42/53/62/63; no se actualizaron tickets fuera del alcance de escritura del sprint.

## Resultado implementado

- Reserva utiliza todo el ancho útil, con calendario y panel de detalles separado en escritorio. En móvil se apilan sin perder el formulario, notas o confirmación. Header conserva servicio/negocio, compartir y zona de Costa Rica.
- Nuevo `BookingCalendar` orquesta Mes/Semana/Día reutilizando MonthGrid, CalendarToolbar, DatePicker y TimeSlotPicker. Seleccionar día abre su línea de tiempo; regresar al mes restaura foco a ese día. Cambiar vista conserva fecha y slot elegido; navegar a otra fecha limpia selección mediante callback del formulario.
- Mes tiene cuadrícula continua, día actual, fecha elegida, conteo de horarios publicados y primera hora. No se colorean como ocupados/bloqueados días cuya causa la API no informa. Días sin oferta pueden inspeccionarse con estado vacío explícito.
- Semana presenta días en columnas, cabeceras fijas y horas en filas con scroll interno etiquetado. El encabezado de cada día abre su vista detallada. Anterior/siguiente/Hoy y fecha concreta funcionan mediante los controles comunes.
- TimeSlotPicker conserva radios/selección reales y añade línea de tiempo proporcional. Grupo tiene un bloque por slot y cupos reales, no columnas por participante. Detalle completo permanece en resumen y lista alternativa de horarios/cupos, útil en eventos cortos o pantallas estrechas. Radios de lista y timeline tienen grupos distintos para evitar que una representación oculta desmarque la visible.
- `timelineLayout` extrae el algoritmo de carriles de TimeGrid y se reutiliza para slots. No muta entrada, respeta límites contiguos y duración. El código de reserva y participantes permanece independiente de esta proyección visual.
- Agenda del dueño/Mis citas reciben cuadrícula mensual continua, superficies y selección más sobrias; toolbar compartida mejora jerarquía y controles. Doble clic/detalle, acciones autorizadas, foco y zona horaria se conservan.

## Archivos

- `app/(app)/services/[id]/page.tsx`: composición y resumen; BookingCalendar sustituye la selección separada anterior. POST y tratamiento de401/409/confirmación se conservan.
- `app/components/calendar/BookingCalendar.tsx`: nueva orquestación pública, sin fetch propio ni permisos nuevos.
- `app/components/calendar/TimeSlotPicker.tsx`: lista existente y timeline, selección y cupos originales.
- `app/components/calendar/timeline-layout.ts`, `TimeGrid.tsx`: distribución compartida de solapamientos.
- `CalendarToolbar.tsx`, `app/components/dashboard/AppointmentCalendar.tsx`: ajustes visuales comunes.
- `tests/calendar-components.test.ts`: cinco casos nuevos de fecha CR, sesión completa/no seleccionable, un bloque/cupos reales y carriles/contigüidad/no mutación.
- Este informe, AGENTS.md y memoria local actualizados; nota operativa local previa de AGENTS conservada, incluido bloque que next dev mantiene automáticamente.

## Pruebas finales

| Verificación | Resultado |
| --- | --- |
| Frontend antes de corrección responsive |72/72 en11 archivos; tras la corrección quedaron incluidos en la suite final siguiente |
| Suite completa final |**106/106 en14 archivos**, incluye72 frontend; no sumarlos. Integración/aislamiento/concurrencia existentes, handlers con sesión mockeada; no E2E completo de navegador |
| Base de hooks destructivos |`vb_s1_review_20261204_1796399488050_test`, localhost NUEVA y comprobada antes de npm test. DB push/constraints/truncado solo allí |
| Build final |Webpack producción y TypeScript correctos,38 páginas |
| Lint final |0errores,1 advertencia heredada en commitlint.config.mjs |
| Mes/Día responsive |375/768/1280/1440: clientWidth=scrollWidth para los cuatro tamaños |
| Semana responsive final |375/768/1280/1440: documento sin overflow. Cuadrícula interna896px y contenedores341/510/634/794px, desplazamiento solo interno |
| Personal responsive |375/768/1440: documento sin overflow |
| Teclado |ArrowRight mueve foco15→16 sin cambiar selección; elegir día enfoca su encabezado. Volver al mes restaura foco15dic. Detalle owner por doble clic abre; Escape cierra y devuelve foco al botón real; retorno owner al mes enfoca15dic |
| Cupos/confirmación reales |Grupo15dic15–16:30CR mostraba1/2cupos. Doble clic nativo en Confirmar produjo reserva35confirmed para owner36 en slot16. Prisma verificó exactamente1reserva activa de esa cuenta/slot y1notificación. No prueba por sí sola cantidad de peticionesHTTP, backend también protege duplicados |
| Agenda owner real |Un evento del grupo lleno15dic con2/2participantes; detalle muestra ambas reservas, capacidad2 y0libres, sin una columna por participante |
| Consola |Sin errores/advertencias capturados en recorridos finales |

La primera matriz semanal mostró overflow375→785 y768→1001. Se identificaron legends sr-only absolutos sin containing block en los fieldsets de columnas; se añadieron contenedores relativos, se compiló y se repitió la matriz. No se ocultó overflow global para disimularlo. Textos singulares corregidos a1horario. Una primera aplicación de patch falló sin escribir; corregida antes de compilar. No son fallos pendientes.

Navegador/HTTP reales en servidor producción temporal localhost3119, base sintética existente `vb_fe_vb19_20261201_1796144156713_test`, diferente de la base destructiva. Único dato de negocio añadido por este recorrido: reserva35 y su notificación, llenando grupo16; no se cancelaron citas existentes ni se cambiaron configuraciones. Correo externo desactivado: confirmación informa correctamente que la reserva está guardada aunque no se envió correo. Bases conservadas. No se enviaron correos reales ni se tocaron datos manuales del puerto3000.

## Límites y revisión

No se añadieron APIs, modelos, migraciones, librerías o reglas de reserva; no se reconstruye motor ni se simulan cupos. Personal no consulta horario privado del dueño. VB-124/125 siguen pendientes para metadatos históricos/personales; este cambio visual no los resuelve.

Se adapta navegación/presentación de Apple a reserva web; no se implementaron sincronización Apple/iCloud, drag and drop de citas, creación manual para otro cliente, recordatorios, año o búsquedas nuevas. No se muestran acciones cuya API no existe. No se certifica WCAG por pruebas de helpers/SSR: lector real, zoom completo, dispositivos físicos y matriz de navegadores pendientes. Recorridos de401/409 y caída de red tienen evidencia previa de VB-53; no se indujeron de nuevo con este diseño. No se modificó el esquema ni se ejecutaron pruebas destructivas sobre la base local de uso manual.

Servidor de desarrollo del usuario permanece en localhost3000 y carga estos archivos mediante HMR. Sin commit automático, push, merge, despliegue, nuevos tickets o cambios de sprint. Pendiente revisión visual de la propietaria y code review humano antes de integrar.

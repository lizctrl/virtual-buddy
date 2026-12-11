# VB-40 — Disponibilidad individual por rango de fechas

## Selección y plan

Jira consultado el 2026-12-11: VB-40 (HU-016), Por hacer, Lizbeth, P1. Cubre aperturas por fecha, precedencia frente a semanal y protección de configuraciones con reservas. Su dependencia VB-39 figura Listo. El backend ya admite hasta62fechas explícitas; este avance añade una forma de seleccionarlas en frontend y reutiliza ese contrato.

Plan ejecutado: reutilizar DateRangePicker, expandir rango inclusive a fechas explícitas con límites, integrar solo al alta/duplicación individual, conservar resumen y guardado existentes, verificar errores y límite en navegador y documentar. Base a4eaa13 en codex/frontend-sprint-1. Sin commit, push, actualización del PR #11, cambios Jira, merge o despliegue.

## Funcionalidad

Agregar fechas permite elegir **Fechas sueltas** o **Rango de fechas**. En el rango se eligen Desde y Hasta inclusive. Se aplica el mismo servicio, lugar y horario a cada día consecutivo, incluidos sábados y domingos, indicado junto al control. Admite un día y hasta62días. La selección suelta y el rango conservan borradores independientes mientras el editor está montado; al cambiar de modo se usa solo la selección del modo activo.

El resumen muestra todas las fechas efectivas, el número de días y turnos previstos y la regla de agregar/reemplazar habitual. El rango se convierte en dates:[YYYY-MM-DD,…] ordenadas, sin duplicados y con ambos extremos incluidos. Se mantiene un único POST con el contrato existente; no se envían nuevos campos de rango o recurrencia.

La selección de62días es el límite de configuración actual, no modifica el horizonte de consulta pública ni garantiza publicación sin conflictos. El guardado, permisos, reservas y conflictos siguen validados por backend, bajo sus locks existentes.

Rangos incompletos, inválidos, invertidos, pasados o de más de62días producen error de vista previa y no habilitan guardar. Se conservan los límites existentes de duración, solapamiento y5000turnos. Los cálculos usan días UTC para recorrer fechas y hoy en Costa Rica para el límite temporal, sin depender de la zona del navegador.

Solo se ofrece al crear o duplicar disponibilidad individual INTERVALS/EXACT. GROUP y edición de una configuración existente continúan eligiendo una sola fecha; no implementa sesiones recurrentes ni edición masiva de reservas. Las fechas del rango se muestran como etiquetas; no permiten quitar un día aislado que rompa la continuidad. Para fechas discontinuas se usa Fechas sueltas.

## Reutilización y archivos

- app/components/calendar/DateRangePicker.tsx: acepta namePrefix opcional para reutilizar las entradas como availabilityStart/End. Conserva blockStart/End por defecto, required, selección inclusiva y los mismos calendarios.
- app/components/dashboard/dated-schedule-form.ts: datedRangeSelection valida y genera como máximo62fechas, que consume la vista previa existente.
- app/components/dashboard/schedule-editors.tsx: modo de selección, DateRangePicker, resumen y envío de dates; conserva guard/ref/finally, ocupado y contratos existentes.
- tests/dated-schedule-form.test.ts: ocho casos nuevos de límites, zona, fechas y alcance del control.
- AGENTS.md / MEMORY.md: continuidad local de la tarea.

Sin nuevas librerías, APIs, esquema, modelo de recurrencia, reglas de negocio o componentes de calendario duplicados.

## Criterios de esta entrega y pruebas

| Caso | Evidencia |
| --- | --- |
| Rango12–14dic2026 | Tres fechas12/13/14, incluido fin de semana; resumen48turnos con09–17 y duración30 |
| Alternar modo | Fechas sueltas conserva19dic previamente elegido; volver a Rango conserva12–14dic, sin mezclar ambos |
| Guardar rango y recibir503 | Un POST con dates12/13/14, INTERVALS, servicio/lugar/horas actuales; alerta enfocada, guardados0, rango retenido |
| Rango invertido16–14dic | Error específico en resumen, cero fechas efectivas y Guardar deshabilitado |
| Más de62días |14dic2026→14feb2027 produce error del límite, Guardar deshabilitado |
| Exactamente62días |14dic2026→13feb2027 muestra62fechas/992turnos y permite guardar |
| Reemplazar habitual | Selección existente conserva mensaje de alcance para todo el negocio y POSTreplacesWeekly=true |
| Doble clic y respuesta retenida | Una única petición adicional con62fechas y extremos correctos, formaria-busy; callback solo después de200simulado |
| Horas exactas21–22dic | Dos fechas/dos turnos; POSTmodeEXACT y dates21/22 |
| Conflicto409 | Mensaje de reservas vigentes enfocado, rango21/22 conservado, ningún nuevo callback de éxito |
| Grupo/edición | No aparece Rango de fechas; edición mantiene16dic como fecha única |
| Responsive/teclado | Editor con rango62fechas a320/390/768/1440px sin desbordamiento horizontal; cambio de modo/fechas/guardado con Enter y foco visible a390 |
| Casos automatizados | Día único, extremos inclusivos, fines de semana, cambio de año,29feb,62/63días, entradas inválidas/pasadas, CRfrente aTokio/Honolulu, contrato dates y prefijo de bloqueos conservado |

Banco local /private/tmp/vb40-date-range, localhost:3140. DatedEditor, DateRangePicker, DatePicker y cliente API reales; servicios, lugares y respuestas ficticios. Los POST se interceptan: no se publicaron fechas reales ni se alteró una reserva. El409es una respuesta simulada del contrato, no evidencia nueva de integridad de servidor. El calendario para fechas sueltas lo aporta un adaptador de prueba con DatePicker real; no sustituye la auditoría integrada de AvailabilityPlanner.

## Validación y pendientes

- npx vitest run --config vitest.frontend.config.mjs:22archivos,247/247pruebas correctas; ocho nuevas.
- npm run lint:cero errores, una advertencia preexistente en commitlint.config.mjs.
- npm run build -- --webpack:compilación y TypeScript correctos,39páginas estáticas.
- git diff --check:correcto; índice ajeno preservado byte a byte.

Servidor detenido, pestaña cerrada y viewport restaurado al terminar. Sin VoiceOver, escrituras reales de base de datos, suite destructiva ni certificación WCAG. Quedan revisión humana, QA integrada con datos autorizados y demás criterios de VB-40; no se pasó el ticket a Listo. Los seis commits locales anteriores permanecen sin publicar y el PR #11 sigue intacto.

## Commit autorizado

El 2026-12-11 la propietaria autorizó un commit local de esta entrega en la misma rama, sin push mientras German revisa el PR #11. Incluye DateRangePicker, dated-schedule-form, schedule-editors, las pruebas y este informe. No hubo cambios funcionales posteriores a las pruebas documentadas; los archivos ajenos y su índice se conservan.

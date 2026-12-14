# VB-40 — Elegir días de la semana dentro de un rango

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, base `5962d2f`.

## Ticket y decisión

Se consultó Jira VB-40 (HU-016, Lizbeth, Por hacer), su descripción, criterios y relaciones. La dependencia VB-39 está Listo. Las funciones nuevas con subtareas FE bloqueadas por BE permanecen fuera de alcance. VB-40 ya contaba con editor por fechas, duplicación, edición, rangos inclusivos, validaciones y protección de reservas activas; esta entrega mejora la selección de fechas, no reconstruye esos módulos ni declara completa toda la historia.

Antes, un rango publicaba todos los días, incluidos fines de semana. Ahora el dueño puede elegir lunes a viernes o cualquier combinación de días dentro de ese rango, viendo las fechas y turnos resultantes antes de guardar.

## Implementación

- Se reutiliza `DatedEditor`, `DateRangePicker`, la vista previa y `datedRangeSelection`.
- Por defecto siguen seleccionados los siete días. Atajos “Todos los días” y “Lunes a viernes”, más siete checkboxes con etiquetas y control por teclado.
- El filtro se aplica a fechas civiles mediante UTC, conservando la interpretación de Costa Rica existente. Funciona también al cruzar mes/año.
- Se rechaza la selección vacía o un rango sin coincidencias. El resumen informa el motivo y Guardar permanece deshabilitado.
- Se conserva el límite de 62 días entre extremos incluso si el filtro selecciona menos fechas. La validación de 5000 turnos continúa vigente.
- La vista previa y el POST usan el mismo array de fechas concretas. No se envían campos nuevos, reglas semanales ni una recurrencia. No se repite fuera del rango.
- Solo se ofrece al crear disponibilidad individual INTERVALS/EXACT. No se ofrece al editar una configuración ni al crear sesiones grupales. Fechas sueltas mantiene su selección independiente.
- Los días excluidos no se eliminan ni bloquean: sus horarios existentes se conservan. Si se elige reemplazar semanal, se aplica únicamente a las fechas efectivamente enviadas, según el contrato previo.
- Continúan los controles de envío único, errores con borrador y autoridad del servidor sobre conflictos, propiedad y reservas. No se cambió API, esquema, autenticación o permisos.

## Archivos

- `app/components/dashboard/dated-schedule-form.ts`: expansión limitada y filtrado por días.
- `app/components/dashboard/schedule-editors.tsx`: selección accesible y mensajes dentro del editor existente.
- `tests/dated-schedule-form.test.ts`: cinco escenarios nuevos de selección/contrato/límites/zona horaria.
- Este informe, AGENTS.md y MEMORY.md: evidencia y continuidad.

## Verificación

### Automatizada

- Node 24.23.0, 266/266 pruebas frontend en 22 archivos, con configuración temporal que excluye las cuatro suites de base de datos. No ejecutó preparación destructiva ni accedió a base compartida.
- Build Webpack y TypeScript correctos, 39 páginas estáticas.
- ESLint: cero errores y una advertencia previa de exportación en `commitlint.config.mjs`.
- Casos nuevos: exclusión de fines de semana/contrato existente, fines de semana y cambio de año, selección vacía/inválida/sin coincidencias, límite de rango anterior al filtro, independencia de zona horaria.
- La suite backend completa 300/300 del informe de validación anterior corresponde a la base anterior a esta entrega; no se afirma haberla repetido aquí.

### Navegador y API/base reales

Se utilizó la base QA local aislada `vb12_1797030208839_ui_test` del ensayo anterior y el servidor temporal `localhost:3150`, detenido al terminar. Sin mocks, cambios en `.env`, base de desarrollo/Neon, correos o publicación.

1. Negocio QA 9103, servicio 9304, lugar 1. Rango 12–13 de diciembre con lunes a viernes: cero fechas, mensaje sin coincidencias y Guardar deshabilitado.
2. Rango 28 de diciembre de 2026–3 de enero de 2027, 09:00–17:00, servicio de 30 min: Todos los días muestra siete fechas/112 turnos; lunes a viernes cinco fechas/80 turnos.
3. Desmarcar los siete checkboxes: mensaje de selección requerida y Guardar deshabilitado. Marcar Domingo con Espacio añade una fecha y actualiza a seis fechas/96 turnos; el atajo lunes a viernes restaura cinco/80.
4. Doble clic Guardar produjo un solo POST 201. El calendario mostró cinco nuevas configuraciones. Consulta Prisma posterior comprobó exactamente 28, 29, 30, 31 de diciembre y 1 de enero, 16 slots por fecha, sin entradas el 2/3 de enero.
5. GET público de slots respondió 200 y sus timestamps, agrupados en Costa Rica, contienen exactamente esas cinco fechas y 80 turnos en el rango. No se publicó una regla de recurrencia.
6. Las tres plazas activas del grupo previo slot5 permanecieron intactas. Crear evento grupal no muestra los controles de días y conserva su resumen existente.
7. A 320/390/768/1440 px no hubo desbordamiento horizontal del documento; controles contenidos. Checkboxes etiquetados y acción con Espacio comprobados. Sin errores de consola en la consulta final del navegador limpio.

Los scripts y resultados sanitizados de esta sesión están temporalmente en `/private/tmp/vb40-weekdays-*`. El navegador verificó el componente real y el guardado, no un banco de transporte ficticio.

## Pendientes y límites

- Preview/CI remoto y revisión humana posteriores: requieren publicar, expresamente pospuesto mientras German revisa PR #11.
- VoiceOver no se utilizó por preferencia de la propietaria. No se certifica WCAG integral, zoom ni todos los navegadores/dispositivos físicos.
- No es un editor de recurrencias grupales VB-51 ni de reglas avanzadas VB-44; no requiere entregar sus contratos backend.
- Jira sigue sin cambios; borrador para eventual comentario: selección por días en rango, tres archivos funcionales/pruebas, 266/266 FE/build/lint y QA real descrita arriba. PR de esta entrega todavía no existe; PR #11 no incluye estos cambios.
- Sin commit ni push: permanecen los doce commits locales anteriores y esta implementación en el árbol de trabajo, con el índice ajeno conservado.

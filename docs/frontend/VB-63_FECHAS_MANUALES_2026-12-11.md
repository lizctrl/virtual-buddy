# VB-63 — Validación accesible de fechas manuales

## Selección y alcance

Jira consultado el 2026-12-11: VB-63 En curso, Lizbeth; objetivo de teclado, foco, nombres y errores asociados en recorridos críticos. VB-62 permanece En curso: esta entrega es una parte concreta del trabajo, no certifica todo el responsive ni WCAG. VB-46 ya figura Listo y no se reutilizó como trabajo pendiente. Los tickets de funciones que requieren contratos nuevos conservan su coordinación de backend.

Rama codex/frontend-sprint-1, base local d4a878e (VB-23). PR #9 publicado en fb0bd02 permanece intacto. Sin commit ni push de esta entrega.

## Problema y resultado

DatePicker descartaba silenciosamente una fecha manual no incluida en availableDays, dejando el valor anterior. No ofrecía una explicación asociada al campo ni invalidaba el formulario por esa entrada rechazada.

Ahora conserva el borrador para mostrar qué debe corregirse, anuncia el error y conecta aria-invalid/aria-describedby con su explicación. La validación nativa impide enviar un borrador rechazado. Borrar el campo limpia también la selección del padre: una fecha obligatoria vacía no puede enviar la selección anterior. Un submit inválido abre el detalle de entrada manual y el navegador enfoca el campo.

Una fecha corregida se transmite por onChange con el mismo formato YYYY-MM-DD. Elegir en el calendario limpia el borrador y el error, incluso si se vuelve a elegir la selección anterior. Si un borrador rechazado pasa a estar disponible por una actualización de availableDays, se exige confirmarlo: no se envía el valor anterior mientras la pantalla aparenta aceptar el nuevo.

No se inventan fechas disponibles si no se proporciona la lista; la validación solo comprueba formato, fecha real y obligatoriedad. El servidor sigue comprobando disponibilidad y permisos. No decide reglas de anticipación, rangos o cupos.

## Archivos

- app/components/calendar/DatePicker.tsx: borrador controlado, sincronización con selección externa, mensaje accesible, validación HTML y apertura del campo inválido. Conserva calendario, rango visual, campo name y disabled.
- app/lib/calendar-validation.ts: usa parseDay existente para validar fechas reales y una lista de disponibilidad cuando se suministra; distingue borrador de selección confirmada.
- tests/calendar-validation.test.ts y vitest.frontend.config.mjs: 17 regresiones nuevas.

Sin API nueva, cambios de backend, esquema, dependencias, reservas ni permisos.

## Pruebas y límites

- 209/209 pruebas frontend, 22 archivos. Casos nuevos: vacío obligatorio/opcional, fechas imposibles y bisiestos, formato estricto, disponibilidad vacía o limitada, cambio de disponibilidad con borrador sin confirmar, asociación simultánea de ayuda/error, ausencia de alerta prematura y valor inicial inválido sin fallo del calendario.
- Compilación Webpack/TypeScript y lint se ejecutaron; resultados finales registrados en las notas de tarea. No se ejecuta una suite destructiva de base de datos para esta modificación de presentación.

### Navegador con componentes reales y datos ficticios

Banco temporal /private/tmp/vb63-manual-date, localhost:3132: DatePicker, DateRangePicker y DateTimePicker reales, con formularios que solo incrementan un contador local. Sin Next router, llamadas API, base de datos o reservas. Estilos compilados del proyecto. No equivale a QA de integración o Preview.

| Caso | Resultado observado |
| --- | --- |
| Fecha no disponible editada con teclado nativo | Borrador permanece visible; alerta asociada con ayuda y error; customError=true, foco en campo; contador de envío no aumenta |
| Elegir nuevamente el día válido anterior con Enter | Desaparece el error, se limpia la validez personalizada y el formulario puede enviarse |
| Borrar fecha obligatoria por teclado | Selección del padre vacía; submit bloqueado y mensaje «Selecciona una fecha» |
| Rango vacío con entrada manual cerrada | Submit abre los dos detalles inválidos, ids de error distintos y foco en Desde |
| Rango corregido por botones del calendario con Enter | Errores desaparecen y envío local permitido |
| Bloqueo por horas sin fecha | Submit abre y enfoca fecha, sin envío local |
| Disponibilidad cambia mientras hay borrador rechazado | Mensaje pide confirmar y el contador no aumenta; confirmarlo en calendario transmite el nuevo día |
| Fecha manual válida editada por teclado | Padre y campo contienen el mismo día; envío local permitido |
| Controles deshabilitados | Campo exacto no habilitado por herencia del fieldset |
| 320/390/768/1440 px con error visible | Sin desbordamiento horizontal, campo mantiene foco y mensaje visible |

Para la edición de fecha se usaron teclas nativas después de rellenar el campo: fill por sí solo no notificó al controlador React en este banco. Se descartó ese intento inicial como evidencia de interacción; las comprobaciones anteriores corresponden a cambios reales por teclado y sus estados observados.

Sin VoiceOver por preferencia de la propietaria; lector real, matriz de navegadores y auditoría completa de contraste/WCAG pendientes. Viewport restaurado, pestaña cerrada y banco detenido.

## Comentario Jira preparado, no publicado

VB-63: completada validación accesible de fecha manual en selector compartido. Error ligado a campo, validación de formulario, foco al corregir y sincronización segura entre borrador y selección. 209 pruebas frontend correctas, 17 nuevas; evidencia de teclado, bloqueos y cuatro anchos documentada. Sin cambio de contrato ni backend. Pendientes revisión humana, Preview e integración del recorrido completo y validación de accesibilidad restante. Cambios locales sin PR nuevo mientras German revisa PR #9; no transición a Listo.


Verificación final:209/209FE, build Webpack/TypeScript39páginas correcto,lint0errores/1advertenciaprevia en commitlint.config.mjs y git diff --check correcto. Sin modificaciones funcionales posteriores.


## Commit local autorizado

La propietaria autorizó guardar esta entrega en codex/frontend-sprint-1, sin push mientras German revisa PR #9. Se incluyen solo DatePicker, calendar-validation, su suite, configuración Vitest y este informe. Se conserva el índice ajeno. Las menciones anteriores sin commit describen la fase previa; revisión humana y publicación siguen pendientes.

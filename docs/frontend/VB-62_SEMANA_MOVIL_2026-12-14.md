# VB-62 — Semana navegable con horas fijas

14 de diciembre de 2026, Costa Rica. Rama `codex/frontend-sprint-1`, sobre `2c5874c`. Trabajo local posterior al PR #12; sin push, commit nuevo ni modificaciones de Jira.

## Ticket y plan

Jira VB-62 consultado en vivo: Lizbeth Montero, En curso, High, VB Sprint 2. Sus dependencias VB-52 y VB-53 figuran Listo. El criterio pide operar entre 320 y 1440 px sin pérdida de acciones, con desplazamiento interno de la semana y alternativa como lista. No había conector Atlassian disponible; se usó la interfaz autenticada solo para lectura.

Se detectaron dos problemas en el código: la columna horaria vivía únicamente en el lunes y desaparecía al desplazar la cuadrícula; entrar a Semana no revelaba el día seleccionado cuando estaba a la derecha del viewport móvil. Los dos calendarios tenían contenedores y efectos de scroll separados.

Plan: compartir únicamente la geometría y desplazamiento semanal, conservar los componentes de eventos/slots y sus listas, mostrar la hora en una columna fija y revelar el día seleccionado al entrar/cambiar selección o tamaño. No rehacer calendarios, generar horarios ni modificar contratos.

## Implementación

| Archivo | Resultado |
| --- | --- |
| `app/components/calendar/WeekViewport.tsx` | Contenedor semanal compartido, región con foco, columna fija de 48 px y escala de 84 px/h. Ajusta solo scrollLeft para revelar la fecha seleccionada, incluyendo espacio ocupado por la columna. Reacciona al resize y desconecta el observer. |
| `app/components/calendar/WeekView.tsx` | Agenda de owner y personal reutilizan el contenedor, conservando días, eventos, detalle y lista. |
| `app/components/calendar/BookingCalendar.tsx` | Reserva pública usa la misma geometría; conserva los slots y el callback originales. |
| `app/components/calendar/TimeGrid.tsx` | Oculta semánticamente los rótulos horarios cuando no se muestran, evitando sus repeticiones en las siete columnas. |
| `tests/frontend-week-viewport.test.ts` | Ocho pruebas de geometría explícitamente simulada, ciclo de resize, scroll y contratos de interacción. |

La columna del día conserva ancho mínimo de 128 px y su cabecera 56 px, alineada con la columna horaria. La escala temporal y los carriles de solapamiento siguen en TimeGrid/TimeSlotPicker. Seleccionar un día desde una cabecera sigue abriendo su vista Día.

El ajuste horizontal no mueve el documento ni roba el foco. El eje vertical vuelve a las 08:00 al cambiar de semana o montar la vista; no se reinicia por selección dentro de la misma semana ni resize. El desplazamiento manual no provoca un recentrado continuo. No hay animación que ignore preferencias de movimiento reducido.

## Validación

- Node 24.23.0: **338/338 pruebas frontend en 31 archivos**. Incluye las diez pruebas locales de borradores VB-40, ya en `2c5874c`.
- Ocho pruebas nuevas pasan también después de corregir los tipos de su `createElement`: React exige `children` en el objeto de props cuando es obligatorio. No cambió la implementación por ese error inicial de compilación.
- Lint global: cero errores; una advertencia previa de export anónimo en commitlint.config.mjs.
- Build Webpack/TypeScript correcto, 39 páginas generadas. La prueba nueva volvió a pasar (8/8) tras la corrección de tipos.
- `git diff --check` limpio. Sin suite destructiva backend, CI ni Preview de estos cambios locales.

En jsdom se simulan intencionalmente rectángulos: comprobar borde derecho, día oculto tras la columna fija, día ya visible/fecha desconocida, no scroll negativo, conservación del eje vertical/foco, resize y cleanup. Pruebas de interacción renderizan WeekView owner/personal y BookingCalendar con slots sintéticos, sin transporte o base. Un slot conserva identidad y selección y no se activa con disabled. Eso no acredita permisos del servidor.

## Navegador real y API de lectura

IAB limpio, localhost:3150, base sintética dedicada existente `vb12_1797030208839_ui_test`. Cuenta owner QA con sesión existente. Se usaron APIs reales de lectura y fixtures previos, sin añadir ni editar filas.

- Agenda Acme Studio: seleccionar domingo 13 diciembre → Semana. Domingo quedó visible automáticamente; Enter en su cabecera abrió el día y conservó la cita de Ana Cliente.
- Reserva `/services/9304`: seleccionar domingo 27 diciembre (sin horarios publicados) → Semana. Sigue diciendo cero horarios, sin inventar disponibilidad.
- Abrir miércoles 23 → Semana → seleccionar por Espacio el slot real de 23:00–23:30. Valor del radio: `2026-12-24T05:00:00.000Z`. Resumen muestra 23 dic, 23:00–23:30 de Costa Rica, 30 min y Sala QA Integración. No se pulsó Confirmar cita.
- Después de seleccionar, el slot y el rótulo 23:00 de la columna fija tenían exactamente el mismo top: **400,5 px**; scrollTop 1540. Cambiar a Lista conservó el resumen y la selección.
- Consola del navegador limpio: sin errores/advertencias capturados. El servidor registró únicamente GET en esta tarea.

### Agenda: domingo seleccionado

| Viewport | Ancho raíz/scroll | Scroll horizontal | Límites del día | Zona visible después de la columna fija |
| --- | --- | --- | --- | --- |
| 320 × 800 | 305/305 | 710 | 134–262 | 76–262 |
| 390 × 800 | 375/375 | 640 | 204–332 | 76–332 |
| 768 × 800 | 768/768 | 498 | 568–696 | 298–696 |
| 1440 × 800 | 1440/1440 | 0 | 1216,28–1359,99 | 354–1360 |

Columna fija: left/right 28/76 en móvil, 250/298 en tablet y 306/354 en escritorio. ScrollTop se mantuvo en 672 al redimensionar.

### Reserva: domingo seleccionado

| Viewport | Ancho raíz/scroll | Scroll horizontal | Límites del día | Zona visible después de la columna fija |
| --- | --- | --- | --- | --- |
| 320 × 800 | 305/305 | 690 | 144–272 | 66–272 |
| 390 × 800 | 375/375 | 620 | 214–342 | 66–342 |
| 768 × 800 | 768/768 | 466 | 584–712 | 282–712 |
| 1440 × 800 | 1440/1440 | 182 | 924–1052 | 338–1052 |

El servicio reserva espacio para el resumen; a 1440 su cuadrícula aún necesita scroll interno, sin ensanchar el documento. Se verificó regresar de escritorio a 320 y mantener el día completo visible. Viewport restaurado, pestaña QA cerrada y servidor detenido.

## Alcance y pendientes

No cambia roles, participantes, negocio seleccionado, reglas de cupos, timestamps, endpoints, esquema, reservas ni dependencias. WeekViewport no consulta ni almacena datos. Mantiene las alternativas Lista existentes.

Este avance no certifica todo VB-62: siguen pendientes zoom real 200/400%, multinavegador/dispositivos físicos, auditoría WCAG y revisión humana. No se usó VoiceOver. La agenda personal se probó por interacción de componente, no como un nuevo recorrido autenticado de cliente en navegador en esta tarea.

El commit VB-40 `2c5874c` sigue local e intacto. PR #12 continúa en `b16462e`; no incluye esta entrega ni el commit VB-40. No cambiar estados Jira automáticamente.

## Borrador para Jira (sin publicar)

VB-62: corregida navegación de Semana en agenda/reserva con columna de horas fija y día seleccionado visible tras cambio de tamaño. Misma geometría reutilizada, sin cambios de API. Ocho pruebas nuevas y 338 frontend en total; validación real 320/390/768/1440 con QA local y selección de slot real sin confirmar reserva. Evidencia y límites en este informe. Sin commit/PR propio todavía, sin push y sin certificación de zoom real. Conservar En curso hasta revisar criterios pendientes.

## Preparación del commit local

La propietaria autorizó el commit de esta entrega el 14 de diciembre. Se incluyen únicamente BookingCalendar, TimeGrid, WeekView, WeekViewport, las ocho pruebas nuevas y este informe. Las validaciones registradas corresponden al mismo código; no se modificó implementación durante esta preparación. El commit VB-40 y el índice ajeno se conservan. Sin push ni actualización del PR #12.

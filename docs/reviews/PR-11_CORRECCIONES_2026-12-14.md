# PR #11 — Correcciones y pruebas de la revisión de German

Fecha: 2026-12-14. Rama `codex/frontend-sprint-1`, base local `582e9b4`. Commit local autorizado por la propietaria; sin push, merge ni despliegue.

Revisión de origen: https://github.com/lizctrl/virtual-buddy/pull/11#pullrequestreview-6335246215 (head revisado: `b68e6f6`). La aprobación de German de la versión anterior no se extiende a estos cambios locales.

## Decisiones aprobadas

La propietaria aprobó expresamente el alcance de Lista, Ir a fecha y rangos inclusivos de hasta 62 días. Se conservan los límites, hora de Costa Rica y contratos actuales; no se añade recurrencia ni se modifica el motor.

El cambio de recuperación de reserva de `a4eaa13` se clasifica como **VB-23 / HU-043**; VB-94 queda para recorrido/evidencia QA. Se registra en `JIRA_MAPPING.md` y se corrige el encabezado del informe histórico `docs/frontend/VB-94_RECUPERACION_RESERVA_2026-12-11.md`. Se conservan SHA, mensaje y ruta histórica para evitar reescribir commits publicados o romper enlaces. No se modificaron tickets ni la descripción remota del PR.

## Solicitudes atendidas

| Solicitud | Resultado y archivos |
| --- | --- |
| Pruebas de eliminación protegida | Interacción con AvailabilityPlanner real; confirmación, Escape sin DELETE/foco restaurado, participantes confirmed/pending impiden eliminar, 404/409 mantienen objetivo y enfocan error, reintento y doble clic con un envío pendiente |
| Pruebas de cancelación | AppointmentDetail real; conservar con Escape, foco, cancelación solo del participante real (no id negativo del grupo), doble clic, error conservando contexto y ausencia de controles en modo personal |
| Pruebas de descarte | BusinessOnboarding real; formulario limpio sale directamente, formulario modificado exige confirmar, conserva texto y foco, Escape conserva, descarte explícito sin POST, Tab/Shift+Tab circulan entre los botones |
| Descarte accesible | BusinessOnboarding usa dialog nativo con role=alertdialog, descripción asociada, foco inicial en Seguir editando y fondo inerte. Se comparte trapDialogFocus con AgendaDay para cubrir límites de teclado, sin duplicar diálogos |
| Textos recortados a 768 px | AvailabilityPlanner envuelve los indicadores mensuales y conserva title; BookingCalendar envuelve cantidades/horas en lugar de truncarlas |
| Chip de catálogo sin title | Explorar expone nombre completo como title, conservando texto y estilo |
| Tres alertas y falso horario vacío | AvailabilityPlanner presenta su error principal y etiqueta Horario no disponible, con acciones deshabilitadas. Los subpaneles se ocultan durante carga/error sin desmontarlos; Reintentar propaga refreshKey a BusinessAvailability, ScheduleBlocks y ServiceSchedule para limpiar fallos anteriores sin perder borradores |
| Ayuda repetida | CalendarKeyboardHelp plegada; DateRangePicker comparte una ayuda entre ambos calendarios por aria-describedby. DatePicker/MonthGrid admiten el id compartido |
| Mayúsculas excesivas | Fechas en AvailabilityPlanner, BookingCalendar y WeekView usan first-letter:uppercase; se elimina capitalize de esos textos |

No se modifican endpoints, esquema, autenticación, capacidades o reglas de reservas.

## Pruebas automatizadas reproducibles

Nuevo comando: `npm run test:frontend`, con `vitest.frontend.config.mts`. No lee .env, prepara una base ni ejecuta suites destructivos. Excluye únicamente los cuatro archivos backend existentes que requieren base aislada.

`tests/frontend-confirmations.test.ts` contiene **13 casos nuevos** (incluidas variantes confirmed/pending y 404/409). Usa componentes reales con transporte API explícitamente simulado. No acredita autorización del servidor, transacciones ni entrega de correos. jsdom no reproduce top layer ni geometría: showModal/close se adaptan para probar el comportamiento de React; el diálogo real se verifica aparte en navegador. Las medidas de dos controles se suministran solo para la prueba de límite de foco en jsdom.

Añadidas únicamente dependencias de desarrollo fijadas en package.json y package-lock.json: @testing-library/react 16.3.3, @testing-library/dom 10.4.2, @testing-library/user-event 14.6.15 y jsdom 31.3.0. Node 24, ya seleccionado en el proyecto y CI. Referencia de enfoque de pruebas: https://testing-library.com/docs/react-testing-library/intro/.

Resultados finales:

- **296/296 pruebas, 25 archivos**, `npm run test:frontend`.
- `npm run build -- --webpack`: compilación, TypeScript y 39 páginas correctos.
- TypeScript independiente ejecutado correctamente durante la validación; el build final también comprueba tipos.
- `npm run lint`: cero errores, una advertencia preexistente de import/no-anonymous-default-export en commitlint.config.mjs.
- `npm audit --audit-level=high`: **0 vulnerabilidades** en el árbol instalado.
- `git diff --check`: correcto.

Las pruebas detectaron y ayudaron a resolver dos fallos durante esta tarea: el límite Shift+Tab del diálogo nativo y los errores de subpaneles que persistían después del reintento principal. También se añadieron comprobaciones de que ocultar un subpanel por un fallo no desmonte su borrador. No se presenta un fallo intermedio como prueba final aprobada.

## Verificación en navegador local

Entorno: IAB, localhost:3150 y base aislada `vb12_1797030208839_ui_test`. Cuenta owner sintética y negocio QA 9104/servicio 9306. Sin cambios de datos de negocio, reservas ni horarios; solo inicio de sesión QA y formularios descartados sin guardar.

- Diálogo con role=alertdialog y estado nativo :modal. Foco inicial Seguir editando; Shift+Tab lleva a Descartar y salir y Tab vuelve al primer botón. Escape mantiene el nombre escrito y devuelve foco a Cancelar. Descartar explícitamente devuelve al panel.
- Medida móvil efectiva a 320 px: diálogo 296 px de ancho, scrollWidth 294. Foco retenido dentro. Una medición previa realizada sobre otra pestaña seguía en 768 px; no se contabilizó como prueba móvil y se repitió sobre la pestaña activa comprobando innerWidth=320.
- Disponibilidad a 768 px: documento sin overflow horizontal; indicador Horario habitual de 52 px, scrollWidth 52, white-space normal y sin elipsis. No requiere ocultar el texto para que quepa.
- Calendario público: cantidad de horarios y hora inicial sin elipsis, texto con salto permitido. Muestra datos reales de la API local; no se envió reserva.
- Un rango Desde/Hasta contiene una sola ayuda plegada de teclado.
- Explorar: chips observados con title igual a su texto (Barba, Cortes, Servicios y Servicios QA VB12).
- Viewport restaurado, pestañas QA cerradas y servidor detenido.

Los fallos 404/409/503 y la recuperación coordinada se ejercitaron con transporte simulado en las pruebas de componentes. No se indujo un fallo de infraestructura real ni se repitieron en navegador los casos de escritura de disponibilidad/cancelación. La matriz nueva no certifica WCAG, VoiceOver, zoom real, dispositivos táctiles ni todos los navegadores. No se usó VoiceOver.

## Archivos del incremento

- Producción frontend: Explorar, BookingCalendar, DatePicker, DateRangePicker, MonthGrid, WeekView, AgendaDay, AvailabilityPlanner, BusinessAvailability, ScheduleBlocks, BusinessOnboarding y el helper ui/dialog-keyboard.ts.
- Pruebas/configuración: tests/frontend-confirmations.test.ts, vitest.frontend.config.mts, package.json y package-lock.json.
- Trazabilidad/evidencia: JIRA_MAPPING.md, corrección del encabezado del informe histórico de recuperación, este informe; AGENTS.md/MEMORY.md como continuidad local.

Se conservaron los cambios ajenos del índice (SHA-256 de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952). Commit local autorizado el 2026-12-14; no se publicó respuesta a German. Los checks remotos siguen correspondiendo a la versión publicada, no acreditan este árbol local.

## Borrador para German — no enviado

Atendimos tu revisión del head b68e6f6. Hay 13 pruebas nuevas de interacción para eliminación protegida, cancelación individual y descarte, más regresión de recuperación y borradores. La suite frontend pasa 296 pruebas; build/TypeScript y lint pasan (solo advertencia previa), audit 0 vulnerabilidades. Corregimos textos mensuales, title del catálogo, errores y reintento coordinado de Disponibilidad, ayuda plegada/compartida y capitalización. El descarte usa alertdialog nativo con protección de foco compartida. La PO confirmó Lista, Ir a fecha y rangos de 62 días; a4eaa13 se traza a VB-23 sin reescribir su SHA. Evidencia en docs/reviews/PR-11_CORRECCIONES_2026-12-14.md. Todo está local por instrucción de la propietaria; cuando se publique, será necesaria la revisión del nuevo head y sus checks.

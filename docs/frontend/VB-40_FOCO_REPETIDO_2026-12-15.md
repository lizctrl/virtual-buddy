# VB-40 — Disponibilidad por fechas: foco y cierre del recorrido

Fecha: 2026-12-15. Rama `codex/frontend-sprint-1`, base local `8bb0d81`.
Cambios locales sin commit ni push. PR #15 y Jira no modificados.

## Alcance consultado en Jira

VB-40 / HU-016, asignada a Lizbeth Montero, prioridad High, estado Por hacer, Sprint2. Dependencia VB-39 observada en Listo. Criterios: aperturas por fecha y precedencia sobre horario semanal; edición/eliminación con reservas activas devuelve409 conservando los datos; aislamiento y sesión; regresión Owner/cliente. El texto de Jira ya reconoce implementación local pendiente de revisión; no se rehízo el motor.

## Plan ejecutado

Cerrar los fallos de interacción del recorrido existente, relacionados con la revisión de German https://github.com/lizctrl/virtual-buddy/pull/15#pullrequestreview-6359314531, mediante componentes existentes, pruebas que reproduzcan el error y recorrido en Chrome local. Sin cambiar APIs, modelos o reglas de negocio.

## Cambios

- `app/components/dashboard/ScheduleBlocks.tsx`: cada intento de error incrementa una versión. Así el foco regresa al mensaje incluso si el rango inválido se repite con el mismo texto; conserva cancelación de frames anteriores.
- `app/(app)/dashboard/page.tsx`: cada intento de salir durante publicación vuelve a enfocar el aviso, aunque se pulse dos veces la misma pestaña. No ejecuta la navegación pendiente.
- `app/components/dashboard/AvailabilityPlanner.tsx`: al cerrar tras guardar espera a que termine la recarga antes de enfocar el botón que abrió el formulario. Si no está disponible o falló la carga, utiliza el encabezado. No intenta enfocar un botón deshabilitado.
- `app/components/ui/DiscardDraftDialog.tsx`: permite partir palabras largas dentro del diálogo, sin ocultar texto con un recorte horizontal.
- Tres pruebas nuevas en `frontend-block-retry-focus`, `frontend-business-draft-switch` y `frontend-availability-drafts`: error idéntico repetido, pestaña repetida durante publicación y recarga lenta después de publicar. Transporte simulado, componentes reales.

Los comentarios explican el motivo con palabras sencillas. No se modificó `TimeGrid.tsx`, cuyo cambio previo de clic simple continúa pendiente.

## Evidencia automatizada

- Antes de corregir: las tres pruebas nuevas fallaron;40 anteriores pasaron. Log `/private/tmp/vb40-focus-red.log`.
- Después:43/43 del bloque; log `/private/tmp/vb40-focus-green.log`.
- Suite frontend completa:424/424,41archivos, Node24. Log `/private/tmp/vb40-frontend-final.log`.
- TypeScript y ESLint de todos los archivos de este cambio: código0. `git diff --check` correcto.
- Backend actual:16/16 en `tests/isolation.test.ts`, PostgreSQL nuevo y desechable `vb40_review_1797368715763_test`; ninguna base habitual se reinició. Log `/private/tmp/vb40-isolation-final.log`.
- Incluye el caso específico `VB-40 keeps dated slots and bookings unchanged after 409 and unauthorized edits`: reserva real contra handlers/Prisma, respuestas409 al editar/borrar,404 para otro dueño,401 sin sesión y comparación de los datos completos antes/después. Autenticación simulada en estas pruebas; no equivalen a login HTTP ni Preview.

No se repitió build en este bloque; TypeScript, lint, compilación del servidor local y suites anteriores son evidencia distinta del build43páginas ya registrado en la tarea comercial.

## Chrome real, localhost:3159

Entorno aislado `vb_commerce_browser_20261215_test`, cuenta `qa-owner@virtualbuddy.test`, negocio61001 y servicio63001. No Preview ni producción.

1. Nuevo bloqueo: Desde17dic2026 / Hasta16dic2026. Primer clic y segundo clic en Bloquear devolvieron el foco al mismo error «Elige una fecha final igual o posterior a la inicial». No se creó bloqueo.
2. Agregar fechas:17dic2026,09:00–10:00, reemplazar horario habitual. Revisión previa mostró1fecha/2turnos; después de confirmar apareció «Disponibilidad guardada» y el foco regresó a Agregar fechas, habilitado.
3. Servicio público63001:17dic ofreció solo09:00–09:30 y09:30–10:00; la apertura sustituyó el semanal08–17 de esa fecha. No se creó reserva ni se alteraron las dos citas QA anteriores. Esta apertura sintética queda publicada únicamente en la base QA para prueba manual.
4. Borrador18dic sin publicar: intentar ir a Agenda abrió el diálogo; Seguir editando conservó el formulario y la selección. Al cancelar y descartar explícitamente, volvió el foco a Agregar fechas.
5. Diálogo a320px: documento305/305(client/scroll), diálogo279/279; sin desplazamiento horizontal y `overflow-wrap:anywhere` efectivo. La prueba visual usó el nombre QA actual, no una cadena larga artificial; no se presenta como validación de todos los nombres posibles. Viewport restablecido.

## Matriz de aceptación y pendientes

| Criterio | Evidencia | Estado |
| --- | --- | --- |
| Aperturas por fecha y precedencia semanal | Publicación y consulta pública real09–10; aislamiento/backend | Verificado localmente |
| Conservar reservas y datos ante409 | Caso específico en suite de aislamiento16/16 | Verificado en PostgreSQL local |
| Sesión y aislamiento |401/404 + snapshots intactos | Verificado con sesión simulada |
| Borradores y foco |3 regresiones rojo→verde,43delbloque,Chrome | Verificado; aviso bajo red lenta reproducido con transporte simulado |
| Móvil del diálogo |320px y ajuste de palabra efectivo | Verificado para el contenido QA usado |
| Preview del SHA nuevo y revisión humana | Sin push por instrucción vigente | Pendiente |

No pasar automáticamente a Listo. El PR #15 continúa con su head remoto anterior; estas correcciones no están publicadas allí. Se requiere autorización de publicación, checks/Preview del nuevo SHA y revisión humana. No se usó VoiceOver ni se afirma certificación WCAG.

## Preparación de commit autorizada

La propietaria autorizó guardar esta tarea en un commit independiente, en la misma rama y sin push mientras German revisa PR #15. Se conservan las pruebas anteriores; no se ejecutan nuevas migraciones ni cambios de datos al preparar el commit.

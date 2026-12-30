# Próxima entrega: VB-23, VB-40 y VB-63

## Base y estado

- PR anterior: https://github.com/lizctrl/virtual-buddy/pull/13, integrado a `main` el 2026-12-15 mediante `f763c19ae7bc9b7d3bf7df5d3e47e65295380e9d`.
- GitHub mostró aprobación de XDextX sobre `09c1950`, tres checks correctos y ausencia de conflictos antes del merge.
- Rama conservada: `codex/frontend-sprint-1`; no se eliminó ni se cambió de rama.
- Locales previos: `d8b1e5f` (evidencia Preview/zoom VB-40/VB-62) y `ed2ae0e` (VB-23: conservación de servicios durante recarga).
- Correcciones en commits locales separados: `bb53220` (VB-40) y `2cf75c5` (VB-63). VB-23 conserva `ed2ae0e`. Sin push ni nuevo PR publicado. No se cambió Jira.

## Título propuesto

`fix(ui): preserve availability state and focus for VB-23 VB-40 VB-63`

## Descripción preparada

Al crear un lugar y recargar disponibilidad se mantienen los servicios seleccionados (VB-23). El aviso que impide salir durante una publicación desaparece al terminar la petición, tanto con éxito como con error (VB-40), sin ejecutar automáticamente la navegación bloqueada ni descartar el borrador.

Los errores de eliminación de disponibilidad, aperturas anteriores y bloqueos reciben foco después del render mediante efectos (VB-40/VB-63). En Bloqueos se cancela también el frame de foco anterior para que no desplace al error. Son las observaciones de German en la aprobación del PR #13: https://github.com/lizctrl/virtual-buddy/pull/13#pullrequestreview-6344388210.

### Archivos de implementación

- `app/(app)/dashboard/page.tsx`: limpieza del aviso al pasar de publicación activa a finalizada; foco del aviso tras render.
- `app/components/dashboard/AvailabilityPlanner.tsx`: conservación VB-23 ya comprometida y foco de error de eliminación tras render.
- `app/components/dashboard/BusinessAvailability.tsx`: foco de error de eliminación de apertura anterior tras render.
- `app/components/dashboard/ScheduleBlocks.tsx`: foco de errores tras render y cancelación de foco pendiente.

### Criterios y evidencia

- El aviso desaparece antes de otra interacción tras éxito y fallos 409/503, en cambio de negocio, sección y apertura de onboarding: `tests/frontend-business-draft-switch.test.ts`.
- Las pruebas de error simulan un frame que ocurre antes del render: `tests/frontend-block-removal.test.ts`, `tests/frontend-confirmations.test.ts`, `tests/frontend-legacy-opening-removal.test.ts`. Se mantiene el destino, el formulario y la posibilidad de reintentar; el foco llega al error.
- Un frame anterior no roba el foco al error: `tests/frontend-block-retry-focus.test.ts`.
- Selección de servicios retenida al crear lugar y al fallar/reintentar recarga: `tests/frontend-availability-refresh.test.ts` (4 casos, ya en `ed2ae0e`).
- Suite frontend final: 383/383 pruebas, 36 archivos, Node 24.23.0; no conecta ni modifica bases de datos.
- ESLint global: cero errores y una advertencia preexistente en `commitlint.config.mjs`.
- Build Webpack final y TypeScript correctos: 39 páginas generadas. ESLint de los nueve archivos de código/pruebas modificados sin errores ni advertencias. `git diff --check` correcto.

### Revisión solicitada para German

1. Crear un lugar con servicios elegidos y verificar que la recarga no vacía la selección, incluso al fallar y reintentar.
2. Intentar salir mientras se publica disponibilidad: el aviso debe desaparecer al terminar, sin navegar solo; ante error se conserva el borrador.
3. Provocar errores al quitar una disponibilidad, apertura anterior y bloqueo; verificar foco en el error, conservación del destino y reintento deliberado.
4. Revisar las pruebas que adelantan el frame y la cancelación del foco pendiente.

### Pendientes y límites

Estas correcciones aún no están publicadas ni verificadas en Preview. Los mocks comprueban interacción local, no permisos ni concurrencia del backend. La evidencia Preview/zoom de `d8b1e5f` corresponde al head publicado anterior; no valida las correcciones de esta entrega. No hay cambios de contratos, esquema, motor de reservas ni dependencias. Sin VoiceOver.

Al publicar, mantener commits por cambio lógico/ticket; conservar fuera de la entrega los documentos e indexados ajenos que ya existían. Solicitar revisión humana; no hacer merge automático.

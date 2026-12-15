# VB-40 — Confirmación segura de aperturas puntuales anteriores

Fecha: 2026-12-14. Rama: `codex/frontend-sprint-1`. HEAD `f448974f624a4f5f2c4f202ceb5b684234b71ea4` más cambios locales; este incremento no está en PR #13.

## Alcance verificado y plan

Consulta Jira en vivo: [VB-40](https://lizmonram.atlassian.net/browse/VB-40), Por hacer, Lizbeth Montero, High, Sprint 2; dependencia VB-39 en Listo. Criterios: aperturas por fecha, precedencia semanal, integridad y conservación ante fallos. Esta tarea cubre únicamente la eliminación desde Horarios anteriores y aperturas puntuales. No declara completada la historia.

Problema reproducido: Quitar ejecutaba DELETE inmediatamente y `open(null)` cerraba el formulario abierto. Los siete casos de regresión fallaron antes de corregirlo; la primera apertura desaparecía sin confirmación.

Plan ejecutado: pedir confirmación explícita con contexto; conservar formulario en cancelación/fallo; impedir envíos repetidos; comprobar foco, errores y presentación; reutilizar API y estilo de confirmación existente del planner.

## Cambio

- Quitar apertura abre una sección de confirmación enfocada, con servicio/catálogo, fecha y horas en Costa Rica.
- Conservar apertura y Escape cancelan sin petición y devuelven foco al botón original.
- El formulario existente sigue montado, con sus valores; la cuadrícula se deshabilita mientras se decide para evitar acciones simultáneas.
- Confirmar envía solo el id seleccionado a `DELETE /api/v1/availability/[id]`. No se cambia el contrato.
- Una referencia bloquea doble envío, además del estado visual. Durante la petición no se puede cancelar esa operación.
- Fallos conservan la fila y la decisión, enfocan el mensaje real de la API y permiten conservar o volver a confirmar expresamente. No hay reintentos automáticos.
- Éxito retira solo la fila confirmada, notifica al calendario y enfoca Aperturas puntuales. Otros horarios y formulario permanecen.
- Se conserva el comportamiento semanal existente; su función queda limitada a workingHours al separar la eliminación por fecha.

Archivos: `app/components/dashboard/BusinessAvailability.tsx`, nuevo `tests/frontend-legacy-opening-removal.test.ts`, este informe y notas de continuidad en AGENTS.md/MEMORY.md. No componentes nuevos duplicados, backend, Prisma, dependencias ni contratos modificados.

## Pruebas

| Validación | Resultado |
| --- | --- |
| Regresión previa | 7/7 fallaban; se reproducía eliminación inmediata y falta de confirmación. |
| Nueva cobertura | 7/7: conservar formulario/valores, Escape/foco, éxito/id exacto/otras filas, 401/409/503 con conservación, petición pendiente/doble clic. |
| Suite frontend | 379/379, 35 archivos, Node24/Vitest, sin DB; 4.41s. |
| TypeScript/build Webpack | Correctos; 39 páginas generadas. La primera compilación detectó `exact` no admitido por Testing Library en el test nuevo; se corrigió y se repitieron 7/7 y build/TS. |
| Lint | Cero errores; una advertencia previa en commitlint.config.mjs. |
| Diff | `git diff --check` correcto. |

Navegador IAB en localhost3155, componentes reales y CSS de producción compilada, API explícitamente simulada sin base de datos. Nombre de servicio sintético largo de102caracteres para estresar la presentación; no es evidencia de validación backend de longitud.

A320×568: Enter en Quitar enfoca el título; documento/clientWidth305 sin overflow; Escape conserva filas y devuelve foco al botón, cero intentos simulados hasta confirmar. Una confirmación produjo un503simulado: una petición, foco en alerta, dos filas conservadas, mismo ancho305. Conservar cierra la decisión. A1440×850: documento/clientWidth1425 sin overflow; sección dentro de x46–1379; ambas acciones de44px. Se canceló la segunda decisión sin petición. Viewport restaurado, pestaña cerrada, servidor detenido. Ningún dato real eliminado ni reserva/negocio modificado; sin VoiceOver.

## Límites y entrega

La cobertura 409 es defensiva con respuesta simulada. El handler legacy actual comprueba sesión/propiedad, toma el lock y desactiva la fila (`state:false`); esta prueba **no demuestra** que emita409 por reservas activas. Tampoco modifica ni prueba las reglas del motor o la precedencia semanal. La conservación real de reservas y la integración remota requieren pruebas del backend/Preview correspondientes. No se presenta el transporte simulado como evidencia de permisos o persistencia.

No se amplió la protección global de borradores de los formularios antiguos ni se modificó la eliminación semanal. La confirmación es una sección enfocada, siguiendo el patrón del planner, no un diálogo modal.

Sin commit, push, merge, despliegue ni escritura Jira. PR #13 no se modificó ni consultó su revisión. Índice ajeno preservado: SHA-256 `de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952`. Los cambios previos de Dashboard, navbar y pruebas permanecen locales.

## Borrador de comentario Jira — no publicado

VB-40: Quitar apertura puntual anterior requiere confirmar servicio, fecha y horas; conservar/Escape no envían peticiones ni cierran el formulario. Se bloquean doble clic y cancelación durante envío; errores mantienen fila y enfocan mensaje; éxito elimina solo id confirmado y restaura foco al título. Siete regresiones nuevas;379pruebas frontend,build/TypeScript39rutas y lint sin errores. QA320/1440con API simulada sin eliminaciones reales.409es cobertura defensiva, no verificación del contrato real legacy. Sinpush/PRnuevo; pendiente revisión humana y Preview. Evidencia en docs/frontend/VB-40_APERTURAS_PUNTUALES_2026-12-14.md.

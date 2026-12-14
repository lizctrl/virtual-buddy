# VB-23 — Confirmar la retirada de bloqueos sin perder borradores

Fecha: 2026-12-13. Rama `codex/frontend-sprint-1`, base local `7b0aaae`. Commit local autorizado por la propietaria; sin push.

## Selección y alcance

Jira consultado en vivo: VB-23, HU-043 — Visualizar estados de carga, errores, estados vacíos y confirmaciones; Lizbeth Montero, prioridad Alta, Por hacer. El alcance aprobado incluye confirmaciones y recuperación en recorridos críticos. VB-17 está Listo; VB-18 permanece Por hacer. Este incremento usa el DELETE existente y no necesita cambios de backend; no cierra los criterios globales de seguridad ni acredita el ticket entero.

Otros candidatos consultados: VB-46 ya está Listo; VB-37 necesita coordinación del contrato de nombre/duración con VB-116 (BE), todavía Por hacer. Se revisó VB-41 como contexto de las reglas de bloqueos, sin modificar su estado.

## Problema y solución

Antes, pulsar Quitar bloqueo ejecutaba DELETE inmediatamente y llamaba `toggleEditor(false)`, que también reiniciaba rango/tipo y cerraba un borrador de nuevo bloqueo. El dueño podía reabrir disponibilidad accidentalmente y perder trabajo sin una confirmación contextual.

Archivo modificado: `app/components/dashboard/ScheduleBlocks.tsx`.

- Quitar bloqueo abre una confirmación con tipo, rango y hora de Costa Rica. No escribe en la API todavía.
- Explica que afecta a todos los servicios del negocio y que los horarios configurados podrían volver a reservarse, dependiendo de otros bloqueos/reservas. No promete disponibilidad inmediata ni cancela reservas.
- Conservar bloqueo cierra la confirmación y devuelve foco al disparador.
- El borrador permanece montado, con sus fechas y tipo. Sus controles quedan deshabilitados durante la confirmación/operación para no mezclar guardados.
- Error localizado y enfocado en la confirmación, conservando contexto y permitiendo repetir o conservar.
- Ref de envío existente evita duplicación; DELETE se limita al id seleccionado. El éxito elimina esa fila y refresca el calendario con el callback existente.
- Patrón de confirmación en línea coherente con la disponibilidad personalizada; sin librerías, componentes duplicados, cambios de contratos ni backend.

## Pruebas reales locales

Entorno `localhost:3150`, PostgreSQL aislado `vb12_1797030208839_ui_test`; negocio QA 9104, owner 9001. Sin Preview, Neon ni correos.

1. Creado por interfaz bloqueo QA 3, días completos 14–15 dic 2026. POST 201; DB: inicio `2026-12-14T06:00:00Z`, final exclusivo `2026-12-16T06:00:00Z`.
2. Abierto borrador de otro bloqueo 21–22 dic. Enter en Quitar abre confirmación del 14–15, enfoca su encabezado y no envía DELETE. Conservar no escribe; foco vuelve al botón Quitar.
3. Borrador comprobado mediante valores DOM `blockStart=2026-12-21`, `blockEnd=2026-12-22`; se conserva al cancelar, al fallar y después del éxito. No se publicó este borrador.
4. A 320 px: documento de 305 px, confirmación de 213 px sin overflow; botones de 154 y 187 px dentro del panel. Viewport restablecido. Prueba por teclado sin VoiceOver; no auditoría completa WCAG.
5. Para comprobar error real sin mocks, helper local desactivó únicamente el bloqueo QA 3 mientras la confirmación estaba abierta. DELETE devolvió 404 Bloqueo no encontrado; mensaje enfocado, confirmación y borrador conservados.
6. Helper restauró únicamente el mismo bloqueo QA. Doble clic en Confirmar: un DELETE 200 en el registro del servidor, sin segunda petición. Mensaje Bloqueo eliminado; fila desaparece, formulario sigue con las fechas anteriores y vuelve a habilitarse. No se acredita aquí la posición final del foco tras ese doble clic; sí se verificó el foco al abrir, conservar y mostrar error.
7. DB final: bloqueo 3 `state=false`. Reservas 9406/9407/9409/9410/9411 siguen confirmed/activas; 9412 cancelled/activa. No se crearon ni cancelaron reservas. Borrador descartado expresamente al terminar, servidor temporal detenido.

Helper de QA: `/private/tmp/vb23-block-removal-qa.cjs`, guardas de localhost, sufijo de base aislada, negocio/owner y fechas exactas; no se entrega como código de aplicación. La desactivación/restauración fue inyección controlada de estado de un fixture para provocar 404, no una carrera multiusuario probada.

## Validación automatizada

- 282/282 pruebas existentes, 24 archivos, configuración temporal `/private/tmp/vb40-weekdays-vitest.mts` con Node 24. Excluye los cuatro suites destructivos backend; no se añadió un test de texto que replique el JSX. Las nuevas interacciones se verificaron en navegador con API y DB reales.
- Build Webpack y TypeScript correctos, 39 páginas estáticas.
- Lint: cero errores, una advertencia previa en `commitlint.config.mjs`.
- `git diff --check`: correcto.

## Límites y entrega

Este incremento no prueba todos los estados globales de VB-23, seguridad de VB-18, permisos cruzados, errores de red ni todos los formatos de bloqueo; el caso real ejercitado fue un rango de días completos. No se modificaron APIs ni el motor de reservas. Commit local autorizado el 2026-12-13; sin push, merge, cambio Jira o despliegue. PR #11 permanece sin cambios; el commit previo VB-40 sigue local. Los cambios ajenos del índice se conservan.

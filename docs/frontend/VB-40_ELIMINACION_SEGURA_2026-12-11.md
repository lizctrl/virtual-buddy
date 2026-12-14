# VB-40 — Confirmación y recuperación al eliminar disponibilidad

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, base `fe22aa1`.

## Ticket y estado previo

Se consultó Jira VB-40, Lizbeth/Por hacer, dependencia VB-39 Listo. La historia exige gestionar aperturas fechadas y conservar datos cuando las reservas activas impiden editar/eliminar. Backend ya tiene comprobación de reservas y bloqueo transaccional; no se modifica.

`AvailabilityPlanner` usaba `window.confirm`, un estado React para indicar eliminación y un error general sin foco específico. No tenía un guard sincrónico para impedir peticiones duplicadas antes del siguiente render. La mejora concentra confirmación, progreso y error en la interfaz actual.

## Implementación

Único archivo funcional: `app/components/dashboard/AvailabilityPlanner.tsx`.

- Confirmación desplegada en el propio panel, con servicio, lugar, fecha completa incluido año, horarios y modo. No es un modal: no atrapa el foco ni vuelve inerte el resto de la pantalla.
- “Eliminar disponibilidad” confirma; “Conservar disponibilidad” y Escape cierran sin petición. Abrir enfoca el título y permite desplazamiento para verlo; cancelar restaura el botón original si sigue disponible o el encabezado si el botón fue retirado/deshabilitado.
- Se explica que elimina una configuración, conserva reservas/otros horarios y que el servidor comprobará reservas activas. Si reemplaza semanal, advierte que otros horarios personalizados podrían seguir sustituyéndolo: no promete reabrir automáticamente todo el día.
- Guard sincrónico más estado ocupado; acciones de edición/duplicación/eliminación y botones de configuración se deshabilitan durante la petición. Confirmación muestra “Eliminando…” y `aria-busy`.
- Éxito: cierra confirmación, anuncia resultado, recarga los datos autorizados y enfoca el título estable.
- Error: conserva el contexto y enfoca el mensaje del API. 409/404 además recargan la disponibilidad para actualizar acciones/cupos sin quitar la explicación del error. No hay reintento automático ni cancelación implícita de reservas.
- Conserva el endpoint DELETE, negocio/id, propiedad, soft delete y motor existente. Sin cambios de contrato, esquema, permisos o dependencias. Cambiar de negocio sigue desmontando el panel mediante su clave existente.

## Pruebas

### Comprobaciones generales

Node24.23.0,268/268pruebas frontend en22archivos; Webpack/TypeScript y39páginas estáticas correctos. ESLint0errores/1advertencia previa en commitlint.config.mjs. La comprobación funcional nueva se hizo en navegador/API/base reales; no se añadieron pruebas que simplemente repitan el marcado o las clases.

### Recorrido integrado real

Navegador limpio contra `localhost:3150` y PostgreSQL QA aislado `vb12_1797030208839_ui_test`. Cuentas y registros sintéticos del ensayo anterior; Resend vacío. Sin mocks, cambios en `.env`, desarrollo/Neon o correos. Servidor detenido al terminar.

1. Negocio9103, servicio9304. Seleccionar31dic, configuración7 con16turnos libres. Eliminar abre confirmación sin petición; Escape conserva los16turnos y devuelve foco a Eliminar.
2. Reabrir: fecha completa31diciembre2026, servicio/lugar y09:00–17:00 correctos. Doble clic en confirmar produce **un DELETE200**, cierra panel, enfoca `availability-heading` y anuncia “Disponibilidad eliminada.”. El día pasa a “Sin horarios configurados”.
3. Seleccionar29dic, configuración5 inicialmente sin reservas; abrir confirmación. Desde una solicitud HTTP separada con sesión cliente QA se reserva slot22 para09:00, creando **9411/201** antes de confirmar eliminación. No se modifica la pantalla mediante scripts.
4. Doble clic confirmar en la pantalla obsoleta produce **un DELETE409**. Mensaje “Cancela las reservas explícitamente antes de eliminar la disponibilidad.” enfocado con role alert; fecha/servicio/lugar/horas permanecen visibles. No se anunció éxito ni se cerró automáticamente.
5. Recarga tras409 muestra una reserva confirmada y15turnos libres; Editar/Eliminar quedan deshabilitados. “Conservar disponibilidad” cierra y enfoca el encabezado, ya que el botón original ahora está deshabilitado.
6. Verificación Prisma de solo lectura: configuración5 sigue activa y9411confirmada; configuración7 está `state=false`. Reserva previa9410intacta y grupo previo slot5 mantiene3plazas activas. GET público200: cero turnos de31dic; no se eliminaron reservas ni horarios de otras fechas.
7. Confirmación contenida sin scroll horizontal global a320/390/768/1440px. Escape/foco y mensajes comprobados; consulta de consola final sin errores.

Los logs registran exactamente un DELETE para7(200) y uno para5(409), pese al doble clic en ambos casos. La eliminación solo afectó una configuración QA recuperable mediante soft delete; se conserva el nuevo fixture9411 para inspección. Scripts de comprobación temporales `/private/tmp/vb40-removal-race.cjs` y estado sanitizado relacionado.

## Límites y pendientes

- No se ensayaron fallos503/401/404 en navegador en esta entrega; su presentación usa el mismo resultado del cliente API, pero se distingue de la prueba real409.
- No se verificó en este recorrido la advertencia de reemplazo semanal con una configuración que lo use; texto/contrato se revisaron en código. No se afirma ensayo integral de todas las reglas semanales.
- No se repitió la suite backend destructiva ni se reimplementó el lock. Sin VoiceOver, certificación WCAG integral, zoom/dispositivos físicos o Preview del lote local.
- Jira sigue Por hacer; revisión humana y criterios completos pendientes. Los16commits locales previos se conservaron. Esta entrega queda sin commit/push, PR#11 sin cambios, sin merge/despliegue. Índice ajeno conservado.

## Borrador Jira no publicado

Se mejoró la eliminación de disponibilidad fechada con confirmación contextual, guard de doble envío, progreso, recuperación de foco y error409con recarga manteniendo el contexto. Solo AvailabilityPlanner más informe.268/268FE,build/tipos/lint correctos; QA real: cancelar0DELETE, doble confirmar1DELETE200, reserva concurrente9411→1DELETE409, configuración/reservas conservadas. Pendientes revisión humana/Preview y casos de error adicionales. No existe todavía PR de esta entrega y no se modificó PR#11.

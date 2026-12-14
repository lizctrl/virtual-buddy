# Sprint 2 — VB-40, VB-62 y correcciones de la revisión del PR #11

2026-12-14. Rama `codex/frontend-sprint-1`. Informe de la implementación local; commits autorizados registrados al final, sin push. No se inició ningún sprint ni se modificaron tickets.

## Base y alcance aprobado

Se integró el PR #11 a main tras verificar aprobación de XDextX sobre `44c1061`, tres checks correctos y ausencia de conflictos. Merge confirmado en GitHub: **881dc7cb30f8f2a7025d9daa17885a9f09dcbb87**. La rama remota se conservó. `git fetch origin main` actualizó la referencia y confirmó que su árbol no añade diferencias respecto de `44c1061`; no se reescribió la historia ni fue necesario cambiar el checkout de trabajo.

Permanecen intactos los commits locales anteriores:

- `3210920`: revisión antes de publicar disponibilidad, VB-40.
- `4abc0fa`: protección de borradores de catálogos y servicios, VB-63.

Jira consultado: VB-40 en Sprint 2, Por hacer, Lizbeth/P1, dependencia VB-39 Listo; VB-62 en Sprint 2, En curso, Lizbeth/P1, dependencias VB-52/VB-53 Listo. Alcance principal: disponibilidad por fecha y recorridos responsive. Las correcciones adicionales VB-23/VB-30/VB-63 proceden de la revisión de German y de la autorización anterior; no se añadieron esos tickets al sprint.

## Correcciones de German atendidas

| Observación | Resultado y archivos |
| --- | --- |
| Commit 44c1061 mezcla dependencias, diálogo y arreglos | Se conserva el commit ya aprobado/integrado. Los dos incrementos siguientes son independientes; preparar las correcciones restantes por cambio lógico/ticket, sin volver a reescribir historia publicada. |
| Faltan tests de retirada de bloqueos | `tests/frontend-block-removal.test.ts`: seis casos con conservación, Escape, 404/409/503, reintento y doble clic. `ScheduleBlocks.tsx` incorpora Escape contextual y lo ignora mientras hay una solicitud pendiente. |
| Botón de detalle de 30 min recortado | `TimeGrid.tsx`: conserva altura/posición temporal; permite que el control de 44 px pinte completo en eventos de al menos 30 minutos y lo centra. El texto mantiene su recorte; los eventos más cortos siguen revelándose con hover/foco. |
| Error «Conserva al menos una fecha» sin asociación | `schedule-editors.tsx`: grupo de fechas con aria-invalid/aria-describedby y alerta única identificada; limpiar/restaurar fechas elimina la asociación. Submit programático enfoca el grupo y no duplica la alerta. Test en `frontend-publication-review.test.ts`. |
| Título del servicio estrecho junto a compartir a 768 px | `services/[id]/page.tsx`: cabecera apilada antes de xl, título con todo el ancho disponible y acciones debajo; en escritorio vuelven a compartir fila con ancho limitado para acciones. |
| Cancelar Nuevo negocio recarga el panel | `dashboard/page.tsx`: conserva el panel montado y oculto durante el alta. Cancelar recupera pestaña, borrador y foco sin refetch causado por remontaje. `frontend-dashboard-preservation.test.ts` usa hijos reales y verifica identidad del input y número de solicitudes. |

Plan ejecutado: comprobar Jira y código; aplicar correcciones pequeñas sobre componentes existentes; probar interacciones; comprobar navegador real con datos sintéticos aislados; ejecutar suite/lint/build. Sin APIs, esquema, dependencias ni motor nuevos.

## Pruebas automatizadas

Node 24.23.0. **320/320 pruebas frontend, 29 archivos** mediante `npm run test:frontend`. Ocho casos nuevos: seis de bloqueos, uno de asociación del error de fechas y uno de conservación del panel. Regresión de las entregas locales VB-40/VB-63 incluida.

Los tests de bloqueos verifican no escribir al conservar/Escape, conservación de un borrador paralelo, foco, explicación del efecto, mismo objetivo al reintentar 404/409/503, un DELETE por doble clic y bloqueo de cancelación durante envío. Sus respuestas de error son transporte simulado, no evidencia de que el servidor las haya producido en esta ejecución.

`npm run lint`: sin errores, una advertencia previa en commitlint.config.mjs. `npm run build -- --webpack`: correcto, TypeScript y 39 páginas. `git diff --check`: correcto. No se reejecutó la suite destructiva de backend.

## Navegador local y datos

localhost:3150, base dedicada localhost `vb12_1797030208839_ui_test`. Cuenta owner sintética documentada. No se publicaron horarios, crearon negocios ni modificaron/cancelaron reservas o bloqueos.

### VB-62: título público y calendario

Se cambió temporalmente **solo el nombre del servicio fixture 9304**, comprobando que pertenece a QA VB12 Integración, con copia de su valor original. El nombre largo se restauró mediante Prisma al terminar. No se editó el entorno ni se utilizó Neon.

| Ancho | Ancho del título público | Acciones debajo del título | Ancho/scroll raíz |
| --- | --- | --- | --- |
| 320 | 273 px | Sí | 305 / 305 |
| 390 | 343 px | Sí | 375 / 375 |
| 768 | 497 px | Sí | 768 / 768 |
| 1440 | 705 px | No, junto al título | 1440 / 1440 |

En todos los tamaños el título tiene scrollWidth igual a clientWidth y conserva todo el texto mediante wrapping.

Cita fixture 9404, servicio Corte clásico, 14 diciembre, 04:00–04:30 CR: en reposo real, sin hover ni foco, tarjeta **42 px**, botón **44 px**, overflow visible. Su borde inferior es alcanzable con `elementFromPoint`, sin recorte; sobresale 1 px por cada extremo y la escala temporal se conserva. Misma geometría y sin overflow horizontal global en 320/390/768/1440. Enter abre el detalle correcto y Escape regresa al botón, sin confirmar ni rechazar la reserva.

### VB-40: selección de fechas

En la disponibilidad de QA VB12 Integración: rango manual 25–25 diciembre de 2026. Desmarcar su única fecha muestra una alerta asociada al fieldset mediante aria-describedby, con aria-invalid=true y Guardar deshabilitado. Restaurar elimina alerta y atributos. Se canceló el editor sin guardar.

### Regresiones de bloqueos y panel

Abrir retirada del bloqueo QA 20–21 diciembre y pulsar Escape conserva el bloqueo y cierra la confirmación, sin DELETE.

En Catálogos de Acme Studio, borrador de duración 45 (valor guardado 30): abrir Nuevo negocio, cancelar y volver conserva **input.value=45**, pestaña Catálogos y foco en Nuevo negocio. Se comprobó también descarte explícito de un alta de negocio con datos sin guardar. No confundir `input.defaultValue`/atributo value (30) con el valor editado (45). Finalmente se descartó la duración sin PUT.

La sesión QA caducada se renovó mediante el formulario de login. El servidor registró lecturas y ese POST de login; no escrituras de negocio/reservas/horarios. Hubo un aviso de Fast Refresh durante navegación inicial en desarrollo, por lo que no se afirma una consola totalmente limpia. No se usó VoiceOver. Viewport restaurado, pestaña cerrada, servicio fixture restaurado y servidor detenido.

## Entrega preparada y pendientes

Los cambios quedan listos para commits separados por ticket/cambio lógico: VB-62 (calendario y cabecera), VB-40 (asociación de fechas), VB-23 (pruebas/teclado de bloqueos), VB-30 (preservación del panel). No mezclar en esos commits los documentos ajenos preparados en el índice.

Título propuesto del próximo PR: `feat(ui): refine owner flows (VB-23, VB-30, VB-40, VB-62, VB-63)`.

Descripción propuesta: reúne revisión previa de publicación de fechas y protección de borradores ya comprometidas localmente, más las seis observaciones posteriores de German. 320 pruebas FE, build/tipos y lint correctos, evidencia local descrita aquí. Sin nuevos contratos/backend. Requiere push autorizado, checks de la nueva versión, Preview y revisión humana; no existe todavía ese PR y no se inventa su identificador.

No se declaran VB-40/VB-62 completos: esta ejecución no certifica zoom real, otros navegadores/dispositivos, WCAG integral, concurrencia/transacciones ni precedencia y permisos reales de todas las operaciones. La liberación de datos QA no acredita entrega de correo ni preparación global de producción. Ningún estado de Jira cambió.

Índice ajeno conservado: SHA-256 `de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952`.

## Commits locales separados — 2026-12-14

| Ticket | Commit | Cambio |
| --- | --- | --- |
| VB-62 | `e5ae211` | fix(ui): preserve timeline controls and tablet titles for VB-62 |
| VB-40 | `f61a517` | fix(ui): associate date selection errors for VB-40 |
| VB-23 | `a1ceae6` | fix(ui): verify safe block removal and escape for VB-23 |
| VB-30 | `3ffb5b5` | fix(dashboard): preserve owner panel drafts for VB-30 |

El informe se registra en un commit de documentación independiente. Se conservan 3210920 y 4abc0fa, además del índice ajeno sin cambios. No se hizo push ni se creó otro PR. Las pruebas registradas arriba corresponden al mismo código; no se modificó implementación durante esta separación.

# Entrega frontend: configuración y operación del dueño

2026-12-11 · Rama `codex/frontend-sprint-1` · HEAD base `344ef5f` (PR #8 publicado). Cambios de esta entrega todavía locales, sin commit ni push.

## Tickets, diagnóstico y plan ejecutado

Se consultaron en Jira VB-23, VB-40, VB-93 y sus dependencias antes de editar. Responsable FE: Lizbeth Montero. VB-39 y VB-16 están Listo; VB-18 tiene contratos locales de errores/límites ya implementados, aunque sus verificaciones operativas siguen pendientes. No se declara resuelto ese ticket de backend. VB-31/VB-37 conservan edición completa pendiente; no se implementa ni se cierra desde este bloque.

| Ticket | Alcance de esta entrega |
| --- | --- |
| VB-23 |Recuperación coherente del Panel, Resumen, Catálogos y Disponibilidad: carga/error/reintento/foco, sin ceros o vacíos falsos |
| VB-40 |Datos de disponibilidad asociados al rango vigente y reintento, precedencia por fecha y protección de una configuración reservada |
| VB-93 |Recorrido real de configuración y operación con los contratos existentes: negocio→catálogo→servicio→lugar→horarios→grupo→reserva→agenda→cancelación→bloqueo |

Plan: arreglar estados que podían inducir a gestionar datos incorrectos, reutilizar una presentación de recuperación y ejecutar el recorrido íntegro sobre datos QA separados. No cambiar contratos, permisos, APIs, Prisma o motor. La creación del negocio22 ya había sido probada por UI en VB-30; este bloque continúa sobre él, sin presentar esa creación como repetida hoy.

## Fallos corregidos

- **Panel sin recuperación al fallar auth/me:** el branch de user nulo ocultaba el error/reintento. Ahora ofrece alerta enfocada, Reintentar y acceso al login. Un401 usa texto español específico; otros errores conservan el mensaje del cliente API. La espera de recuperación de foco sobrevive a renders de carga.
- **Resumen con ceros aparentes o datos parciales:** antes renderizaba arrays vacíos durante carga y consultaba recursos por separado. Ahora las dos lecturas completan juntas y una falla oculta las cifras. La respuesta y el error se asocian a negocio/owner/intento; callbacks antiguos se ignoran. Carga, error, retry y encabezado de recuperación explícitos. No se amplía el alcance a métricas globales.
- **Disponibilidad con datos de otro rango/intento:** snapshots identificados por negocio/rango/reload y catálogo por negocio/reload. Durante carga/fallo no se ofrecen las acciones dependientes ni se anuncia un falso «Sin horarios». La cuadrícula conserva navegación; el mes elegido permanece al reintentar.
- **Catálogos y servicios:** guard síncrono contra doble envío, finally para restaurar estado, error enfocado, cierre con retorno al disparador o encabezado y recuperación de lectura con foco. No se modifica el contenido contractual de crear catálogo/servicio ni actualizar duración.

`RequestFeedback.tsx` centraliza anuncio de carga/alerta, botón Reintentar y foco al encabezado tras recuperación; usa Button y estilos existentes. No existía un componente equivalente de estados de lectura. No sustituye los mensajes específicos de confirmación o validación de los formularios.

## Archivos

- `app/(app)/dashboard/page.tsx`
- `app/components/dashboard/AvailabilityPlanner.tsx`
- `app/components/dashboard/CatalogsServices.tsx`
- `app/components/ui/RequestFeedback.tsx`
- `tests/owner-feedback.test.ts`
- `vitest.frontend.config.mjs`
- Este informe; AGENTS.md y memoria local actualizados sin incluir cambios ajenos.

## Pruebas nuevas y verificación técnica

| Comprobación | Resultado |
| --- | --- |
| Frontend |**91/91 en13 archivos**, cuatro casos nuevos de carga/error/alerta/retry y ausencia de falsos vacíos en disponibilidad/catálogos |
| ESLint |Archivos modificados y test sin errores/advertencias |
| Producción |Webpack y TypeScript pasan;38 páginas generadas |
| Diff |git diff --check correcto |
| Datos previos |148 citas anteriores comparadas campo por campo: intactas |

Las nuevas pruebas SSR no verifican efectos de foco ni red: estos se comprobaron en navegador real. No se ejecutaron hooks destructivos de Vitest sobre la base QA conservada. No se repitió CI remoto porque no hay push.

## Recorrido real del dueño — VB-93

Base local `vb_fe_vb19_20261201_1796144156713_test`, Next localhost3131, correo externo desactivado solo en el proceso. Cuenta owner QA40, negocio22 de VB-30, sin editar otros negocios.

1. Login y selección del negocio22. Crear catálogo «QA entrega owner» con doble clic: exactamente una fila comprobada en DB. Crear servicio23 «QA consulta integral», duración30, desde UI. Cierre de editor lleva al encabezado cuando no hay disparador conectado.
2. Disponibilidad: crear lugar «Sala QA integral» dentro del editor; guardar horario habitual L–V09:00–17:00. Un intento de fill sobre hora no modificó el valor guardado; se registra el valor visible y persistido09–17, no09–10. No se cambió el producto para acomodar el harness.
3. Apertura puntual:14dic2026, EXACT13:00,30min, reemplazo semanal. Página pública muestra un único turno13:00 para14dic. Otro lunes21dic conserva16turnos semanales. La pantalla explica el reemplazo del horario habitual.
4. Grupo16dic15:00–16:30,90min,capacidad2, publicado desde UI. Página pública muestra grupo2/2 y turnos semanales sin invadirlo.
5. Reserva real del grupo mediante doble clic en Confirmar: **#149**, confirmed, una sola reserva en DB. La confirmación distingue guardado de correo no configurado. Una primera acción check del radio no cambió selección; pulsar el texto visible seleccionó correctamente, antes de enviar.
6. Agenda: un evento grupal, detalle por doble clic,1/2 ocupación, participante autorizado y nota. Disponibilidad muestra Editar/Eliminar deshabilitados y explica por qué mientras hay reserva activa.
7. Cancelación de149 desde detalle owner: confirmación nativa aceptada, queda cancelled,ocupación0 y2cupos libres. La automatización DOM no pudo cerrar el confirm inicialmente; se resolvió con UI nativa y se verificó resultado, sin enviar otra cancelación.
8. Bloqueo completo17dic por UI: status «Horario bloqueado», lista conserva fecha. Endpoint público devuelve0slots para17dic, frente a los16 habituales de un jueves libre.
9. Reserva puntual14dic13:00: **#150**, confirmed. UI protege configuración, indica1confirmada/0turnos y mantiene hora/localización.
10. HTTP de owner intenta PUT de entrada18 reservada y DELETE: **409/409**. Entrada, slots y reserva150 idénticos después. Acceso al horario privado: anónimo401, otra cuenta404, owner200.
11. Sin sesión: /dashboard muestra alerta enfocada «Inicia sesión para gestionar tus negocios», Reintentar y login. Reintentar401 mantiene la denegación; no aparece onboarding privilegiado. Login business vuelve al Panel con la selección22 conservada.

Solo se añadieron el catálogo/servicio/lugar, configuración semanal, dos entradas por fecha, un bloqueo y las reservas149/150 bajo QA22.149 se canceló explícitamente como parte del ensayo;150 permanece activa para preservar evidencia de protección. Las148 citas anteriores no se modificaron. No hubo correos reales, reset, migración o cambios de cuentas ajenas.

Scripts temporales: `/private/tmp/vb-owner-batch-verify.cjs` y `vb-owner-protected.cjs`; resultados JSON junto a ellos. Primer harness esperaba que slots filtrara por `date`; ese endpoint devuelve toda la oferta. Se corrigió el harness filtrando instantes por día CR. Una segunda expectativa omitía from/to obligatorios en business-schedule y recibió400; se corrigió el rango del harness y se verificaron401/404/200 con consultas válidas. Ninguno de esos errores requirió cambiar backend.

## Fallos y recuperación reales — VB-23/VB-40

| Pantalla | Fallo inducido | Recuperación verificada |
| --- | --- | --- |
| Disponibilidad |Cambiar diciembre→enero sin conexión: alerta enfocada; no grupo antiguo ni falso vacío; acciones de publicar deshabilitadas |Restaurar red y Reintentar mantiene enero y negocio22; foco availability-heading |
| Resumen |Entrar sin conexión muestra alerta y ninguna cifra |Reintentar recupera1catálogo/1servicio/1reserva consultada y foco business-overview-title |
| Catálogos |Entrar sin conexión: alerta; no «Crea tu primer catálogo» ni servicio aparente vacío |Reintentar restaura servicio23 y foco catalog-panel-title |
| Panel sin sesión |401 real, acciones privadas ausentes y error enfocado |Reintento vuelve a denegar; login business restablece gestión sin heredar datos de otra cuenta |

Primero se detuvo el servidor para probar fallo real. El error al cambiar mes quedó comprobado, pero reiniciarlo provocó recarga por HMR y no permitió verificar el botón de recuperación. Se repitió correctamente con Chrome DevTools Red→Sin conexión, manteniendo proceso activo; se restauró No hay limitación y se cerró DevTools. No se simuló una respuesta de éxito ni se tocó la conexión del sistema.

## Responsive, permisos y límites de aceptación

Disponibilidad a320/390/768/1440: client/scroll305/305,375/375,768/768,1440/1440. Viewport restaurado. No se usó VoiceOver, no se certifica WCAG ni dispositivos físicos. Se preservan avisos históricos de extensiones/hidratación y fallos de conexión inducidos; no se afirma consola completamente limpia.

- VB-23: cubiertos los estados del recorrido owner anterior; no se presenta como auditoría nueva de todas las pantallas, de429/503 o de éxito parcial por un fallo exclusivo de una sola de las dos APIs. Ese último caso está protegido en el código pero la caída inducida afectó ambas.
- VB-40: precedencia por fecha, integridad409 y rango/reintento comprobados. Revisión humana antes de cierre.
- VB-93: recorrido disponible completo registrado, con la creación del negocio sustentada por la evidencia previa de VB-30. Sigue pendiente aceptación de release, automatización E2E reproducible del owner y coordinación de dependencias administrativas VB-31/VB-37. No se reclama edición de identidad/nombre de servicio, cuyas APIs completas faltan.
- No cambios en APIs, esquema, permisos, motor, contratos, dependencias o prioridades/sprints. No se declaran finalizados tickets de backend ni de QA operativa.

La entrega queda local en la misma rama para acumular un bloque funcional mayor. **Sin commit, push, PR nuevo, modificación del PR #8, merge o actualización Jira.** Servidor QA detenido al terminar. No se publicaron datos QA ni credenciales en documentación.

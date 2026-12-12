# VB-93 — Recorrido integral del dueño con las funciones existentes

2026-12-11 · `codex/frontend-sprint-1` · código probado: `c88c9e5`.

## Resultado y alcance

Se completó en navegador el recorrido **crear negocio → catálogo → servicio → lugar → horario habitual → sesión grupal → reservar como cliente → consultar/gestionar como dueño → bloquear y reabrir fechas → consultar historial personal**. Todas las escrituras pasaron por la interfaz y las APIs reales. No se encontró un defecto funcional de frontend que requiriera cambiar código en este recorrido.

Entrega: este informe y el [snapshot sanitizado de base QA](VB-93_RECORRIDO_OWNER_2026-12-11.json). Es evidencia manual reproducible, no una suite E2E automatizada ni un cierre de todo VB-93.

Jira consultado en vivo: VB-93, QA-005, P0, Por hacer, Lizbeth Montero. Las dependencias generales incluyen HU-007/VB-31, HU-013/VB-37 y HU-023/VB-20. VB-106/107 y VB-116/117 siguen Por hacer; las APIs actuales no ofrecen edición de identidad del negocio ni nombre del servicio. Se validó exclusivamente la creación y edición de duración disponibles hoy; esos contratos pendientes no se simularon ni modificaron. No se cambió Jira.

## Entorno y datos identificados

- Navegador IAB, `http://localhost:3150`; servidor local con base desechable `vb12_1797030208839_ui_test` y envío de correo deshabilitado.
- Cuenta QA existente 9001, que actúa como dueño y cliente. No se crearon credenciales ni se cambiaron contraseñas.
- Negocio creado por UI: 9104, **QA VB93 Recorrido owner**, cantón 102 (Escazú, San José).
- Catálogo 9206, servicio 9306, lugar 2; configuración grupal 9 y turno 86; reserva 9412; bloqueo 2.
- El snapshot se obtuvo después mediante lectura restringida a esos datos y a las reservas previas identificadas; no contiene hashes, cookies, tokens, cadenas de conexión o contactos.

## Casos ejecutados y evidencia

| Caso y pasos para reproducir | Resultado observado |
| --- | --- |
| Panel → Nuevo negocio; escribir nombre/descripcion QA, provincia San José y cantón Escazú; doble clic en Crear negocio | Un POST business 200 y un negocio 9104. Se selecciona el negocio creado, h1 `business-title` enfocado; el directorio interno pasa 101→102 negocios sin perder paginación. |
| Catálogos y servicios → Nuevo catálogo → QA Bienestar VB93; doble clic en Crear catálogo | Un POST catalog 200; catálogo 9206 seleccionado y sin servicios ajenos. |
| Nuevo servicio → QA Consulta VB93, 30 min; doble clic en Crear servicio | Un POST service 200 y un servicio 9306; enlace público funcional. |
| Disponibilidad → Configurar horario → Agregar lugar → Sala QA VB93 y dirección sintética; doble clic en Guardar lugar | Un POST venues 201; lugar seleccionado, editor habitual conserva sus valores y permite continuar. |
| Guardar horario habitual de lunes a viernes 09:00–17:00 para servicio/lugar QA; doble clic | Un PUT weekly 200; cinco filas con venueId 2, resumen correcto y mensaje Horario habitual guardado. |
| Crear evento grupal, 15 de diciembre de 2026, 15:00, 60 min, capacidad 2, Agregar horarios; doble clic en Guardar evento | Un POST business-schedule 201; configuración 9, turno 86, 0/2 participantes y horario 15:00–16:00. |
| Abrir página pública desde el servicio y elegir el 15 de diciembre | Publicación real: 15 horarios, bloque grupal de 60 min con 2/2 cupos; los semanales que se solaparían con el grupo se omiten. |
| Elegir el bloque grupal visible, comprobar resumen, Espacio sobre su radio, añadir nota QA y doble clic en Confirmar cita | Un POST appointment 201; reserva 9412 a 21:00–22:00Z (15:00–16:00 CR). Cita confirmada enfocada y mensaje explícito de correo no configurado, sin prometer entrega. |
| Volver a Panel y seleccionar negocio QA → Agenda → Lista → detalle | Un evento grupal, 1/2 ocupación, participante y nota autorizados. No hay una columna por participante. |
| Disponibilidad → Nuevo bloqueo → días completos, 15 al 16 de diciembre inclusive; doble clic en Bloquear | Un POST schedule-block 201; intervalo persistido 15 dic 06:00Z → 17 dic 06:00Z. Ambos días completos quedan cubiertos. |
| Abrir otra pestaña del servicio público y consultar 15 y 16; volver a Agenda | Ambos días dicen sin horarios publicados. La reserva 9412 sigue Confirmada en el grupo 1/2; el detalle distingue cupo libre de cupo no reservable durante el bloqueo. |
| Desde detalle owner, cancelar únicamente 9412 con confirmación contextual y doble clic | Un PUT appointment/9412 200; reserva Cancelada, ocupación 0/2, grupo conservado y mensaje de éxito. |
| Cambiar a Acme Studio y abrir sus catálogos; volver al negocio QA | La agenda del nuevo negocio muestra carga antes de sus datos, sin texto del servicio QA; consultas y catálogos se acotan a cada businessId. Esto verifica el recorrido UI, no sustituye pruebas de ataques entre owners. |
| En servicio QA editar duración de 30 a 45 min; doble clic en Guardar | Un PUT service/9306 200, tarjeta de 45 min. La configuración grupal y la reserva histórica siguen durando 60 min. |
| Quitar bloqueo 2 y recargar página pública | Un DELETE schedule-block 200; state=false y sin bloqueos vigentes. El 15 muestra nueve horarios con la nueva duración individual y el grupo reaparece 15:00–16:00, 2/2 cupos. |
| Mis citas → Lista → reserva 9412 | Cuatro citas propias en el mes (antes tres). Nueva cita Cancelada con negocio, lugar y 60 min. No muestra lista de otros participantes ni controles owner; ofrece .ics con estado cancelado. GET conserva mine=true&business=true. |

### Incidencias de la prueba, diferenciadas de defectos de producto

El primer intento de automatizar la elección mediante `radio.check()` pulsó el input `sr-only` de 1×1 px, cuyo rectángulo queda antes del bloque visible, y seleccionó el intervalo anterior de 14:30. La herramienta informó que no se había marcado el radio solicitado. No se envió ninguna reserva con ese horario. Se inspeccionaron los rectángulos, se pulsó la etiqueta visible y se verificó el resumen de 15:00–16:00; la selección por Espacio también se ejecutó antes de confirmar. No se presenta ese intento como un bug confirmado del clic visible de la aplicación.

Una búsqueda exacta del spinbutton de duración tampoco coincidió: su nombre accesible incluye el texto de ayuda. Se recuperó el control desde el DOM real, sin cambiar producto para acomodar la prueba.

## Persistencia, regresión y límites

La inspección posterior confirmó **un negocio, un catálogo, un servicio, un lugar, cinco horarios semanales, una configuración/turno grupal y una reserva** para este recorrido. La reserva 9412 permanece cancelada como historial; el bloqueo 2 está desactivado mediante la API. Las reservas previas 9406, 9407, 9409, 9410 y 9411 siguen confirmadas y activas.

Se conservan las fixtures identificadas en la base QA para revisión; no se borran ni se desactivan datos previos. Servidor 3150 detenido al terminar. Sin cambios en `.env`, base de desarrollo, Neon, esquema, dependencias, APIs o componentes; sin correos, push, PR, merge o despliegue.

No se repitieron build/lint/278 pruebas frontend porque el código no cambió respecto a la validación registrada de `c88c9e5`; esos resultados anteriores no se atribuyen como una ejecución nueva de VB-93. Esta entrega valida navegador real y persistencia; su JSON y whitespace se comprueban por separado.

Pendientes para cerrar el ticket completo: contratos y recorridos de edición de identidad/nombre aún no disponibles; revisión de German; Preview; automatización E2E durable; pruebas negativas entre cuentas y de fallo de red específicas de este recorrido; otros navegadores/dispositivos. No se realizó nueva matriz responsive, zoom, VoiceOver ni certificación WCAG. Tampoco se verificó entrega de correo, al estar deshabilitada deliberadamente.

## Borrador de comentario Jira (no publicado)

VB-93: recorrido manual real de owner/cliente completado sobre c88c9e5 con datos QA aislados. Creación, lugar, horario, grupo, reserva única, bloqueo inclusivo sin cancelar citas, cancelación individual, reapertura, duración histórica y cambio de negocio verificados; evidencias MD/JSON adjuntas en repositorio. No hubo corrección de código necesaria. Falta alcance dependiente de VB-31/VB-37, automatización, Preview y revisión humana. La evidencia sigue local y no está en PR #11; no se solicita transición a Listo con esta cobertura parcial.

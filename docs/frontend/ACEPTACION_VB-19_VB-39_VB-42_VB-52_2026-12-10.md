# Revisión de aceptación: VB-19, VB-39, VB-42 y VB-52

2026-12-10 · Rama `codex/frontend-sprint-1` · HEAD `60b9f62`.

Actualización posterior autorizada: VB-19, VB-39 y VB-52 ya están en Listo con comentario de evidencia, verificados por MCP. Las dos comprobaciones pendientes de VB-42 se completaron después de este diagnóstico; ver [validación final](VB-42_VALIDACION_2026-12-10.md). VB-42 queda candidato a Listo, sin transición automática. La tabla siguiente conserva el diagnóstico anterior a esa ejecución.

La propietaria aprobó posteriormente el cierre de VB-42: ya está en Listo con comentario de pruebas, verificado por MCP. Los cuatro tickets quedan cerrados por autorización humana; esta tabla conserva la evaluación previa a las comprobaciones adicionales.

## Decisión propuesta

| Ticket | Recomendación | Motivo |
| --- | --- | --- |
| VB-19 | Candidato a Listo, con aprobación de la propietaria | Sesión grupal real, validación de capacidad/hora, conflicto, cupos derivados del servidor y permisos documentados. |
| VB-39 | Candidato a Listo, con aprobación de la propietaria | Guardado semanal y oferta pública en hora CR comprobados; intervalos inválidos y lugar ajeno rechazados sin alterar reservas. |
| VB-42 | Mantener En curso hasta completar dos comprobaciones | Falta evidencia específica de múltiples páginas de citas en el calendario y del evento/detalle bajo otra zona del navegador. No se ha demostrado un defecto. |
| VB-52 | Candidato a Listo, con aprobación de la propietaria | Directorio de varios owners, filtros, enlaces, vacío/error/reintento y exclusión de inactivos comprobados. |

Los cuatro siguen En curso en la lectura de Jira realizada para esta revisión. No se publicaron comentarios ni transiciones. Esta recomendación no sustituye la aprobación humana requerida por DEFINITION_OF_DONE.md.

## Criterios y evidencia

### VB-19 — Sesiones grupales

- Éxito: [VB-19.md](VB-19.md) registra creación real de grupo de 90 minutos, capacidad 2, con lectura posterior; reserva real cambia remaining de 2 a 1 y el planner muestra ocupación 1/2.
- Error/límite: capacidad 0 y cruce de medianoche inválido impiden guardar; duplicación devuelve 409 conservando campos y enfocando alerta. La API rechaza capacidad 0 con 400 y cambios sobre grupo reservado con 409.
- Permisos/regresión: lectura privada por cliente rechazada; doble clic crea una sola sesión; prueba HTTP y lectura DB documentadas en una base QA aislada. `tests/backend-sprint.test.ts`, bloque `group booking participant contract`, cubre capacidad, permisos y liberación por cancelación del owner.
- Pruebas actuales: `tests/group-session-form.test.ts` y `tests/calendar-components.test.ts` pasan dentro de las 82 pruebas frontend. Son pruebas unitarias/SSR; no se presentan como una nueva ejecución HTTP.
- Entrega: implementación incluida en PR #2 integrado; presentación grupal complementada por PR #5, integrado. VB-124/VB-125 ya fueron cerrados con autorización. La dependencia funcional de disponibilidades existe; su estado administrativo no prueba ausencia del código.

### VB-39 — Horarios habituales

- Éxito: [VB-39.md](VB-39.md) documenta negocio QA18/servicio19/lugar6: lunes 09:00–10:00 y 14:00–15:00; el servicio público devuelve los cuatro turnos de 30 minutos, con timestamps equivalentes en CR.
- Error/límite: intervalos invertidos, solapados y cortos devuelven 400; lugar ajeno devuelve 404. Se compararon horarios y recuento de reservas antes/después de los rechazos.
- Permisos: anónimo 401 y cuenta ajena 404. Doble clic sobre el guardado válido dejó exactamente dos filas activas, sin segundo reemplazo.
- Regresión/UI: alerta enfocada incluso al repetir el error, conservación de campos y revisión de 320/390/768/1440 px. `tests/weekly-schedule-form.test.ts` vuelve a pasar en esta revisión.
- Entrega: PR #2 integrado; WeeklyEditor recibió revisión humana adicional y correcciones en PR #6 integrado. El ajuste de asociación de errores de VB-63 pendiente en PR #7 se mantiene trazado allí; no es un fallo del contrato de guardado semanal ni modifica la oferta pública.

### VB-42 — Calendario

- Verificado: mes/semana/día, conservación de fecha, grupo único, doble clic/detalle, Escape y retorno del foco. Evidencia en [ARQUITECTURA_CALENDARIOS_2026-12-01.md](ARQUITECTURA_CALENDARIOS_2026-12-01.md), [CALENDARIO_UX_2026-12-04.md](CALENDARIO_UX_2026-12-04.md) y QA de PR #2/#5. VB-94 añade comprobación real de separación owner/cliente e historial.
- Código: `AppointmentCalendar.tsx` recorre páginas hasta `hasNextPage=false`; consulta desde el inicio de la cuadrícula visible hasta el final exclusivo, con `limit=100`. Esto acredita implementación, no ejecución del caso multipágina.
- Código: `calendar.ts` fija America/Costa_Rica; `agenda-events.ts` fija esa zona en las horas; `TimeGrid.tsx` calcula posiciones respecto de medianoche CR.
- Límite de las pruebas: `calendar-components.test.ts` cambia TZ entre Honolulu y Tokio al renderizar DatePicker. No comprueba el mismo evento y detalle del calendario completo en ambos entornos. Tampoco se encontró evidencia específica de carga de una segunda página de citas en ese calendario. Las pruebas de paginación del directorio no cubren este criterio.
- Para cerrar: (1) comprobar al menos dos páginas de citas, incluyendo extremos de cuadrícula, sin pérdidas ni duplicados; (2) comprobar fecha, hora, posición y detalle del mismo evento bajo una zona distinta del navegador. Repetir retorno de foco en ese recorrido. Usar datos QA; no truncar bases existentes.
- No hay defecto confirmado ni necesidad demostrada de cambiar backend. Queda un hueco de evidencia de aceptación.

### VB-52 — Explorar negocios y servicios

- Éxito: [VB-52.md](VB-52.md) registra directorio anónimo de dos owners activos, filtros combinados provincia/cantón, búsqueda sin acentos y navegación negocio → servicio.
- Error/límite: combinación inexistente muestra vacío; caída real de servidor muestra error enfocado, sin falso vacío; reintento conserva filtros y recupera resultados. Limpiar filtros devuelve foco al buscador.
- Privacidad: ocho comprobaciones HTTP documentadas excluyen negocio/cuenta/catálogos/servicios inactivos y datos privados ownerId/email/phone. Paginación sin IDs duplicados.
- Regresión: recorrido de lectura sin modificaciones de reservas; móvil/escritorio y controles de 44 px documentados. `tests/directory.test.ts` vuelve a pasar, incluyendo paginación, búsqueda/geografía y fallo de página sin resultados parciales.
- Entrega: PR #2 integrado. VB-94 añade un recorrido real reciente explorar → negocio → servicio → reserva; no se presenta como repetición de todos los filtros geográficos.

## Validación de esta revisión y límites

- Jira: descripciones/criterios y estado de los cuatro tickets consultados en vivo por Atlassian MCP.
- `npx vitest run --config vitest.frontend.config.mjs`: **82/82 pruebas, 11 archivos, pasan**. Sin hooks DB, sin escrituras sobre datos QA.
- Revisión de código y de informes históricos; no se repitieron hoy sus pruebas HTTP/Preview ni la suite destructiva de integración. Los resultados históricos conservan su fecha/entorno y los resultados unitarios actuales se distinguen de ellos.
- PR #2: https://github.com/lizctrl/virtual-buddy/pull/2; merge `31120e697c75fea08fa69821b506aaaf253613ba`. German aprobó el PR; su revisión declara que no revisó línea a línea editores/directorio ni probó navegador. No se atribuye una revisión exhaustiva por ticket.
- PR #5: https://github.com/lizctrl/virtual-buddy/pull/5; merge `d1747e0bf92f49f9838de7a5eeaf23617ae9aebb`. PR #6: https://github.com/lizctrl/virtual-buddy/pull/6; merge `61de2000e0eb7993cb2d8f3bf1c29f594e7f86d9`.
- Las evidencias antiguas que dicen «PR pendiente» describen su momento; quedan complementadas por esta trazabilidad posterior, sin reescribir el histórico.
- No se exige VoiceOver ni certificación global de accesibilidad para cerrar estos recorridos funcionales. No se certifica producción, entrega de correo ni toda la aplicación.
- Sin cambios de código fuente, commit, push, merge, despliegue o mutaciones Jira. La corrección local de VB-94 permanece sin publicar mientras se revisa PR #7.

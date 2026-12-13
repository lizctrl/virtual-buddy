# VB-40 — Excluir fechas puntuales de un rango

Fecha: 2026-12-13. Rama: `codex/frontend-sprint-1`. Commit local autorizado por la propietaria; sin push.

## Alcance y estado consultado

Jira consultado en vivo: VB-40 (Configurar disponibilidad por fechas específicas), responsable Lizbeth Montero, prioridad Alta, estado Por hacer; dependencia VB-39 en Listo. Este incremento facilita elegir fechas concretas dentro de un rango. No acredita por sí solo todos los criterios del ticket ni cambia su estado.

Antes existían rangos inclusivos de hasta 62 días, filtros por día de semana, fechas sueltas y publicación mediante el arreglo `dates`. Faltaba desmarcar una excepción puntual sin deshacer el rango.

## Implementación

- `app/components/dashboard/dated-schedule-form.ts`: filtra excepciones después de validar el rango y los días de semana; una selección vacía es inválida. No permite sortear los límites ni modifica las listas recibidas.
- `app/components/dashboard/schedule-editors.tsx`: casillas por fecha, contador, restauración y resumen de turnos. Conserva excepciones al cambiar el rango o los días de semana. Disponible al crear rangos individuales; no altera edición ni sesiones grupales.
- `tests/dated-schedule-form.test.ts`: cuatro casos nuevos para exclusiones, compatibilidad con el contrato actual, selección vacía, límites y conservación/restauración.

Las fechas desmarcadas no se envían al backend: no se bloquean ni se borran sus horarios. Para cerrar una fecha se sigue usando Bloqueos. No hay cambios de API, schema ni motor de reservas.

## Criterios de aceptación del incremento

| Criterio | Resultado |
| --- | --- |
| Excluir una fecha sin perder el rango | Verificado por interfaz y pruebas |
| Conservar la exclusión al ajustar el rango | Verificado al extender 18 a 21 de diciembre y volver a 18; pruebas unitarias adicionales |
| Impedir guardar si se excluyen todas | Resumen explícito y botón deshabilitado, verificados en navegador |
| Restaurar y alternar fechas con teclado | Enter en restauración y Espacio en casilla, verificados |
| Enviar solo las fechas elegidas | POST real 201 y cuatro configuraciones persistidas |
| Mantener intacto el día excluido | Configuración grupal preexistente y horario habitual conservados |

## Validación automatizada

- 282/282 pruebas en 24 archivos: Node 24, Vitest con configuración temporal `/private/tmp/vb40-weekdays-vitest.mts`. Excluye los cuatro suites destructivos de base de datos; no se ejecutó el suite backend completo.
- `npm run build -- --webpack`: compilación, TypeScript y 39 páginas estáticas correctos.
- `npm run lint`: cero errores; una advertencia previa en `commitlint.config.mjs` (`import/no-anonymous-default-export`).
- `git diff --check`: correcto.

## Prueba real local con PostgreSQL aislado

Servidor temporal `http://localhost:3150`, base `vb12_1797030208839_ui_test`, negocio sintético 9104, servicio 9306, lugar 2. Sin Neon, Preview ni envío de correos.

1. Rango 14–18 de diciembre de 2026, lunes a viernes; excluir 15 de diciembre.
2. Excluir todas: cero fechas, mensaje específico y guardado deshabilitado. Restaurar y excluir nuevamente el día 15 mediante teclado.
3. Horario 09:00–10:00, duración del servicio 45 minutos, reemplazar horario habitual; resumen de cuatro fechas y cuatro turnos.
4. Doble clic en Guardar: un único POST `/api/v1/business-schedule?businessId=9104` con 201 en el registro del servidor. La interfaz mostró Disponibilidad guardada.
5. Consulta Prisma: nuevas configuraciones 10–13 únicamente para días 14, 16, 17 y 18, cada una con un slot y `replacesWeekly=true`. Día 15 conserva configuración grupal 9 / slot 86 a las 15:00 y horario habitual visible en calendario.
6. Reservas 9406, 9407, 9409, 9410, 9411 y 9412 conservan estado y actividad. No se crearon reservas.
7. Limpieza limitada: configuraciones nuevas 10–13 y slots 87–90 desactivados; grupo previo y reservas conservados. Servidor temporal detenido.

Responsive: sin desbordamiento horizontal del documento a 320, 390, 768 y 1440 px; cinco casillas presentes, fieldset de 213 px a 320. Viewport restaurado. No se usó VoiceOver ni se afirma una auditoría completa de accesibilidad.

## Límites y entrega

No se repitieron en este incremento los conflictos 409 con reservas activas, todos los modos horarios ni el recorrido público de reserva. La prueba verifica la publicación real y conservación del día excluido, no un lanzamiento en Preview. Jira y PR #11 permanecen sin cambios. Commit local autorizado el 2026-12-13; sin push, merge o despliegue. Índice preexistente preservado byte a byte (SHA-256 `de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952`).

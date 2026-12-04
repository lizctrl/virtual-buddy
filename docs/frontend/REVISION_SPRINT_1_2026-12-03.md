# Revisión frontend del Sprint 1

Fecha: 2026-12-03. Rama `codex/frontend-sprint-1`, código en `f19ffda`. Revisión técnica local: no constituye aprobación humana, cierre de Jira o autorización de lanzamiento.

## Resultado por ticket

| Ticket | Código y evidencia | Resultado de revisión |
| --- | --- | --- |
| VB-19 | `schedule-editors.tsx`, `group-session-form.ts`, `tests/group-session-form.test.ts`, informe `VB-19.md` | Formulario grupal con fecha/hora/duración/capacidad, resumen y protección con reservas. Pruebas de límites pasan. Evidencia previa de API/navegador registra ocupación real y conflictos. Preparado para revisión humana; no Done. |
| VB-21 | `auth-navigation.ts`, LoginForm/RegisterForm, BookingReturnNotice, `tests/booking-auth-context.test.ts`, informe `VB-21.md` | Destino de servicio validado y compartido entre auth; intención no concede permisos ni retiene cupo. Pruebas de navegación pasan. Evidencia previa registra registro/login y owner como cliente. Preparado para revisión humana; no Done. |
| VB-20 / VB-125 | `agenda-events.ts`, AppointmentCalendar/AgendaDay, `tests/frontend-ui.test.ts` | Owner agrupa sesiones activas, incluidas vacías, y muestra participantes/capacidad. El contrato personal/histórico sigue incompleto. No cumple aún todos los criterios del padre. |
| VB-124 (BE) | GET de colección de citas y tipo Appointment no contienen `session`; solicitud técnica permanece propuesta | Falta entrega coordinada en esta rama. Jira continúa Por hacer. No se ha consultado una rama privada/remota nueva de German ni se afirma que no tenga cambios sin compartir. |
| VB-25 (ambos) | `SOLICITUD_BACKEND_FE_GRUPOS.md` describe propuesta; ticket exige acuerdo conjunto | Pendiente acuerdo y ejemplos definitivos de request/response, permisos, errores y paginación. Una propuesta escrita no demuestra aceptación de ambos. |

Jira se consultó en lectura para los seis tickets, incluyendo criterios y responsables. VB-19/VB-21 permanecen En curso y ready-for-review; VB-20/VB-25/VB-124/VB-125 Por hacer, con blocked-backend en VB-125. No se publicaron comentarios o transiciones.

## Brecha verificable del calendario grupal

- `app/api/v1/appointment/route.ts`, selección del GET: devuelve `flexibleSlotId` pero no modo/capacidad/ocupación total de sesión. La inclusión de contactos depende de ownerAgenda.
- `app/components/dashboard/agenda-events.ts`: Appointment carece de metadatos de sesión. `calendarEvents(..., personal=true)` conserva las citas propias sin agrupar ni consultar configuraciones privadas.
- `app/components/dashboard/AppointmentCalendar.tsx`: modo personal solicita mine=true y business=true y omite business-schedule. Conservar este aislamiento al integrar.
- Owner obtiene capacidad de configuraciones GROUP activas; históricos sin configuración solo se agrupan si hay más de una reserva activa y su capacidad queda desconocida. No es suficiente para identificar todos los grupos históricos, en particular uno con una sola reserva activa.
- `AgendaDay.tsx` declara capacidad desconocida en lugar de inventarla. No corregir esto accediendo desde Mis citas al calendario privado del owner ni inferir modo por cantidad de reservas.

## Entrega que necesita frontend

Propuesta existente, pendiente de acuerdo VB-25 y entrega VB-124: añadir `session: null | { id, mode, capacity, occupied, remaining, startsAt, endsAt }` a citas autorizadas, tanto colección como detalle. Ver tipos y reglas exactas en [solicitud técnica](../../SOLICITUD_BACKEND_FE_GRUPOS.md). Mantener envelope, campos y paginación actuales. No divulgar nombres/contactos/notas de terceros; no introducir consultas por cada cita. Pending/confirmed ocupan; canceladas/rechazadas no ocupan. Los metadatos no garantizan reservabilidad.

Después de acordar y recibir un SHA/PR real de German:

1. Revisar respuesta real y permisos; comprobar grupo lleno, histórico/servicio retirado y EXACT.
2. En VB-125 extender el tipo/proyección existente y el detalle compartido; preservar identidades reales de participantes y el aislamiento personal. No crear otro calendario.
3. Verificar grupo vacío y lleno como un evento owner, capacidad/ocupación, cancelación individual sin eliminar grupo, usuario ajeno rechazado y cliente sin datos de terceros.
4. Repetir regresión, foco/teclado y móvil/escritorio con API y base aisladas; documentar SHA, entorno y resultado. Revisión por la otra persona antes de cierre.

## Verificación nueva de esta revisión

| Comando | Resultado |
| --- | --- |
| `npx vitest run --config vitest.frontend.config.mjs` | 67/67, 11 archivos. Pruebas de lógica/presentación sin hooks de base de datos. |
| `npm run lint` | 0 errores; 1 advertencia previa de exportación anónima en commitlint.config.mjs. |
| `npm run build -- --webpack` | Producción y TypeScript correctos; 38 páginas generadas. |

No se añadieron tests, código funcional o contratos durante esta revisión. Las pruebas de agrupación incluyen grupos vacíos, reservas agrupadas, EXACT con cancelaciones, capacidad histórica desconocida y separación personal. Son fixtures de pruebas, no evidencia nueva de operación HTTP real.

Los recorridos reales API/DB/navegador citados de VB-19/VB-21 corresponden a sus informes previos, no se repitieron ahora. No se ejecutó la suite destructiva de integración, ni pruebas nuevas de navegador, staging, correo real, CI remoto o concurrencia. No hubo cambios en bases de datos, fetch de ramas remotas, push, PR, merge, despliegue o mutación Jira.

## Decisión de revisión

Frontend del Sprint 1 aún no puede declararse terminado. VB-19 y VB-21 están preparados para revisión humana con regresión local correcta. La siguiente acción concreta es acordar VB-25 y recibir la entrega VB-124 para finalizar VB-125/VB-20. VB-39/40/41 y otros candidatos avanzados fuera del sprint no sustituyen esa entrega. La revisión no amplía el alcance registrado en Sprint 35.

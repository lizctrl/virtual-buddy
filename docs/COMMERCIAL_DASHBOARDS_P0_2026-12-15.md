# Dashboards comerciales y disponibilidad — evidencia local

Fecha: 2026-12-15. Rama: `codex/frontend-sprint-1`. Base de revisión: `bd100e4`.
Implementación local; commits separados por tarea autorizados posteriormente por la propietaria. Sin push, despliegue ni modificación del PR #15.

## Diagnóstico y alcance

El repositorio tenía autenticación y calendario, reservas transaccionales, disponibilidad semanal y por fecha, catálogo y navegación Owner/cliente. No tenía un rol administrativo real ni un ciclo comercial de planes, verificación manual de pagos y autorización del Owner. El resumen anterior cargaba una página de citas para calcular cifras; no era un total fiable.

Se reutilizaron los componentes y el motor de reservas. Se añadieron permisos verificables en servidor, modelo comercial aditivo, APIs y pantallas. Los negocios históricos conservan temporalmente el piloto por decisión de la propietaria. Las cuentas nuevas solicitan activación; no reciben permiso comercial por elegir una intención en registro.

## Implementación

- `prisma/schema.prisma`, `prisma/proposals/0002_commerce.sql`: roles, solicitudes, autorizaciones, planes, pagos manuales, suscripciones y auditoría. Relación compuesta evita autorizar el negocio de otro Owner. Fechas históricas desconocidas permanecen nulas.
- `app/lib/commerce.ts`, `commerce-types.ts`: pago pendiente/verificado/aplicado, idempotencia, activación/renovación, suspensión, reanudación, cancelación y revocación con motivo. Validación de importe/moneda y períodos. Expiración efectiva por fecha, sin depender de cron.
- `app/api/v1/commerce`, `admin/commerce`, `owner/overview`: solicitudes propias, administración restringida y métricas reales del negocio seleccionado.
- `app/lib/api/commercial-access.ts`, `endpoint.ts`, `booking.ts`, `owner-schedule.ts`, rutas privadas y descubrimiento público: permisos por sesión, aislamiento y vigencia. La reserva se revalida bajo el bloqueo PostgreSQL existente; no se reconstruyó el motor.
- `app/(app)/admin`, `OwnerHome.tsx`, `BusinessActivation.tsx`, dashboard y AppLayout: inicio Owner, solicitud de negocio, suscripción, administración protegida también en servidor. Una misma cuenta conserva su uso como cliente.
- `scripts/bootstrap-superadmin.mjs`: inspección por defecto; activación explícita de una cuenta TI nueva previamente registrada. No crea usuarios ni expone contraseñas.

## Disponibilidad solicitada

`AvailabilityPlanner.tsx`, `schedule-editors.tsx` y `WeeklyHoursGrid.tsx` permiten Día, Semana, Mes y Lista. La semana es la vista inicial; las horas configuradas usan menta y las acciones violeta sobre base blanca. El atajo lunes–viernes 08:00–17:00 prepara el formulario, conserva elección de lugar/servicios y exige guardar. Reemplazar un horario tiene confirmación. Se mantienen descansos y precisión de minutos.

Una celda configurada no equivale a un cupo libre. La Agenda muestra citas reales; el endpoint de slots calcula la disponibilidad según duración, reservas y bloqueos. No se retienen horarios durante la selección. El servidor decide la confirmación concurrente.

## Pruebas automatizadas

- Node 24: 421/421 pruebas frontend, 41 archivos.
- Backend: 58 pruebas únicas aprobadas entre suites de aislamiento, seguridad, regresión, fuzz y comercial. Incluyen 18 comerciales: permisos, aislamiento, expiración, pago concurrente, activación concurrente, rollback, suspensión frente a reserva, reanudación y métricas por moneda.
- Fuzz exige peticiones válidas 2xx antes de entradas inválidas; no se relajó el contrato. Se añadió cobertura de las rutas nuevas.
- Ensayo de migración y diff correctos: ver `COMMERCIAL_MIGRATION_REHEARSAL.md`.
- La ejecución inicial con Node 25 falló en localStorage de jsdom; repetición completa con Node 24, versión del proyecto, pasó. No se ocultó una falla de producto con mocks adicionales.
- Build Webpack: correcto, 43 páginas generadas. TypeScript: código 0. ESLint: 0 errores y una advertencia preexistente en commitlint.config.mjs. Logs temporales locales bajo `/private/tmp/vb-commerce-*`; no incluyen conexiones en el informe.

## Navegador real con base aislada

Chrome, `http://localhost:3159`, base `vb_commerce_browser_20261215_test`; cuentas y precios identificados explícitamente como QA. Sin envíos de correo.

1. Cliente solicitó negocio sin obtener privilegio. Owner sin rol recibió rechazo al intentar Admin.
2. TI QA creó un plan sintético CRC100, registró y verificó un pago y activó la solicitud; el solicitante pasó a Owner autorizado. No es una tarifa comercial aprobada.
3. MRR100, ARR1200 y caja100 se mostraron separados por moneda. El gráfico mensual se comprobó después de corregir límites UTC en consulta SQL.
4. Owner piloto configuró lugar/servicio y guardó lunes–viernes 08:00–17:00. Se conservaron las citas.
5. Agenda abrió detalle real de una cita. Reserva pública del 16 de diciembre ofreció 17 turnos de 30 minutos: no ofreció 10:00–10:30, ya reservado; sí 09:30 y 10:30.
6. Anchos 320, 390, 768 y 1440: documento sin desbordamiento horizontal. La cuadrícula semanal conserva scroll local. Navbar/sidebar mantienen el contrato desde tablet.

Estas comprobaciones no equivalen a certificación WCAG, prueba con todos los navegadores ni validación de infraestructura remota. No se utilizó VoiceOver.

## Pendientes y límites

- Confirmar correo oficial de Virtual Buddy TI, registrar cuenta y autorizar bootstrap en el entorno elegido. Ninguna cuenta real fue promovida.
- Aprobar planes, precios, moneda y reglas comerciales reales. Sin cobro automático, impuestos, reembolsos ni conciliación bancaria automática.
- Revisar negocios piloto individualmente; no se impuso cobro retroactivo.
- Admin muestra últimos 50 elementos y totales declarados; paginación administrativa queda para ampliación del piloto.
- Ingresos de servicios, tiempo ahorrado, ocupación histórica y reservas fuera de horario aparecen no disponibles cuando faltan fuentes; no se inventan métricas.
- Algunos CRUD anteriores de catálogos/inventario comprueban permiso antes del handler: una petición ya iniciada podría concluir durante una revocación concurrente. Reservas, configuración de horarios y cambios comerciales sí comparten el bloqueo. Endurecer esos CRUD antes de exigir revocación estrictamente serial para todas las escrituras.
- Aplicación de SQL en entornos compartidos, backup/restauración, observabilidad y revisión humana pendientes. La base habitual y `.env` no se migraron ni modificaron.
- Credenciales QA son exclusivamente locales. No representan la cuenta TI oficial. No hubo push, merge ni cambios al PR #15.

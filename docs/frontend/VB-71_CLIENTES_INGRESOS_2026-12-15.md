# VB-71 — Clientes e ingresos estimados del negocio

Fecha2026-12-15. Misma rama `codex/frontend-sprint-1`, sobre HEAD8bb0d81 y los ajustes locales de VB-40. Sin commit/push/PR15/Jira ni despliegue.

## Alcance y decisiones

Consulta viva: VB-71 HU-052, Por hacer/High, Lizbeth; subtareas BE VB-156 German y FE VB-157 Lizbeth. El alcance previo era métricas no financieras. La petición directa de la propietaria amplía el dashboard: clientes por día/semana/mes e ingresos por día/mes. Respuestas explícitas: **estimación de citas confirmadas** y **varias monedas**. No se añade estado Atendida, cobros ni pasarela. Ningún ticket se modificó automáticamente.

## Reglas implementadas

- Clientes únicos por userId y negocio, según fecha de cita: hoy, semana actual lunes–domingo y mes completo actual, en Costa Rica. Incluye confirmadas y pendientes; excluye canceladas/rechazadas y filas inactivas. Varias reservas del mismo usuario cuentan una sola vez por período. Estos indicadores tienen períodos propios, declarados en la API/UI, y no cambian con el filtro personalizado anterior.
- Ingresos **estimados de reservas confirmadas**, hoy y mes completo, incluidas futuras. Suma de precios guardados en cada reserva, no precio actual del servicio. Canceladas/rechazadas/pendientes no aportan dinero.
- Totales independientes por moneda, sin sumar ni convertir CRC/USD. Decimal en PostgreSQL/Prisma; importes como texto en API; formateo con enteros BigInt evita redondear importes grandes al mostrarlos.
- Precio cero es válido; precio nulo es desconocido. Las citas anteriores quedan con precio/moneda nulos y se informa cuántas faltan. No se rellenan con tarifas actuales ni se muestra cero como si fuera una estimación completa.
- Precio de servicio opcional, con moneda ISO admitida por Intl; valor no negativo, máximo14dígitos enteros y4decimales, respetando unidades menores de cada moneda (p.ej. JPY0,USD2,KWD3). Ambos nulos eliminan el precio; omitir ambos conserva el existente.
- Reserva toma precio/moneda del servicio después de adquirir el bloqueo existente. Los campos enviados por el cliente no deciden el importe. Cambio posterior de tarifa/moneda no modifica citas anteriores. Cada participante grupal conserva su precio por reserva; no se cobra automáticamente.

## Archivos principales

- `app/lib/owner-metric-windows.ts`: límites de calendario en Costa Rica.
- `app/lib/service-pricing.ts`: validación, monedas y formato exacto.
- `prisma/schema.prisma`: priceAmount Decimal(18,4) y currency nullable en Service y Appointment.
- `prisma/proposals/0003_service-pricing.sql`: transición aditiva y CHECK de pareja/importe, sin backfill ni borrado. Requiere tablas existentes y esquema comercial previo.
- `app/api/v1/owner/overview/route.ts`, `owner-overview-types.ts`: métricas agregadas, no tamaño de página.
- Rutas service colección/detalle, `booking.ts` y appointment POST: escritura/lectura/precio público y copia segura al reservar. PUT conserva duración obligatoria del contrato previo y permite añadir precio/moneda. No se relaja la frontera común de validación.
- `OwnerHome.tsx`: tarjetas y metodología, datos incompletos separados de cero.
- `CatalogsServices.tsx` y `business-catalogs.ts`: precio/moneda en creación y edición existente; protección de borradores reutilizada.
- Página pública del servicio: precio por persona antes de reservar.
- Pruebas de períodos/precio, OwnerHome, catálogo y comerciales actualizadas.

## Verificación

- Frontend430/430,42archivos, Node24. Logs `/private/tmp/vb-metrics-frontend-verified.log`.
- TypeScript y ESLint focalizado correctos. La primera ejecución TS detectó un parámetro exclusivo de Playwright usado en Testing Library; corregido antes de la validación final.
- Backend:60 pruebas únicas aprobadas en ejecuciones separadas (20comerciales y40entre fuzz/aislamiento/backend/seguridad). La primera corrida tuvo59/60: el fixture nuevo usaba una fecha fuera del horizonte de reservas; ajustado a47días. Un segundo intento omitía la duración exigida por el contrato previo; corregido el fixture sin relajar la validación. La suite comercial final pasó20/20.
- Nuevas pruebas de base: límites día/mes/semana, cliente repetido, cancelación/pending, moneda separada, precio0, histórico desconocido, filtro de otro Owner404; reserva ignora importe inventado del cliente y conserva snapshot al cambiar tarifa.
- Base nueva para integración `vb40_review_1797369304290_test`, no bases compartidas. La suite comercial no trunca; sus fixtures son únicos por corrida.
- Migración SQL aplicada solo en `vb_commerce_browser_20261215_test`, comprobando SHA256 antes/después de campos históricos: las2citas previas intactas, ambas con precio desconocido. La base habitual y `.env` no cambiaron.
- BuildWebpack final correcto,43páginas. Log `/private/tmp/vb-metrics-build-final.log`. La aplicación local deQA se reinició después de compilar.

## Chrome real en QA local

`http://localhost:3159/dashboard`, negocio61001/servicio63001, cuentaOwnerQA. Sin envíos de correo.

1. Antes de configurar precios, clientes1/1/1 e ingresos Sin precios registrados con cobertura incompleta explícita (1cita diaria,2mensuales sin importe).
2. En Servicios se guardó CRC15000; se mostró en catálogo y página pública. Una reserva propia sintética del15dic16:00–16:30 quedó confirmada y el dashboard mostróCRC15000 diario/mensual y2clientes únicos.
3. Se cambió la tarifa aUSD25 y se reservó16:30–17:00 con la misma cuenta. Dashboard mostró CRC15000 yUSD25 separados en ambas tarjetas, con2clientes únicos; la cita anterior conservó colones. Citas originales intactas.
4. Se usó teclado para seleccionar turnos. Un intento de check por ratón de la herramienta no cambió el estado; se inspeccionó la pantalla y se continuó por teclado. No se presenta ese intento como prueba de selección por ratón.
5. A320px, documento client305/scroll305: sin desbordamiento horizontal. Viewport restablecido.

Son tarifas y reservas sintéticas locales; no definen precios comerciales reales. Quedan el servicioQA aUSD25 y las dos reservas adicionales para revisión manual. No se creó cobro real ni se convirtió una moneda en otra.

## Coordinación y pendientes

- German debe revisar contrato aditivo, SQL, snapshot de precio bajo bloqueo y aislamiento antes de integrarlo. `API_CONTRACTS.md` registra formas y reglas. No ejecutar db push de desarrollo en producción; revisar backup/migración del entorno destino.
- Registro de dinero recibido, asistencia, descuentos, impuestos, devoluciones, conversión de moneda y cambios de tarifa de una cita existente no se implementan implícitamente.
- Las reservas reprogramadas conservan el importe guardado y pasan a contarse en su nueva fecha. No se usa el mes de creación como mes de ingresos estimados.
- La lectura de métricas usa varias consultas, igual que el resumen existente; no promete una instantánea contable indivisible frente a cambios simultáneos. No es conciliación financiera.
- Precios de negocios existentes requieren carga explícita del Owner; las citas históricas sin precio mantienen datos incompletos. Preview y revisión humana pendientes porque no hay push autorizado.

## Preparación de commit autorizada

La propietaria autorizó guardar esta tarea en un commit independiente, en la misma rama y sin push mientras German revisa PR #15. Se conservan las pruebas anteriores; no se ejecutan nuevas migraciones ni cambios de datos al preparar el commit.

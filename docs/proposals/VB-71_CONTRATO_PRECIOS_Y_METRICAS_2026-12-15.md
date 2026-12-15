# VB-71 — Contrato local para revisión de German (VB-156 / VB-157)

La PO confirmó estimaciones sobre citas confirmadas y varias monedas. Es una ampliación de las métricas no financieras anteriores, sin cambio automático de Jira. Implementación local en frontend-sprint-1, sin publicar ni tocar PR15.

## Revisar antes de integrar

1. Service y Appointment: `priceAmount Decimal(18,4)?`, `currency VarChar(3)?`. Ambas null significan sin precio;0es gratuito. Citas antiguas no reciben tarifa retroactiva.
2. POSTservice acepta pareja opcional. PUTservice/id mantiene duración obligatoria del contrato anterior y pareja opcional; ambosnull eliminan precio. Identidad y negocio siempre se verifican contra sesión. Precio/currency se validan en `service-pricing.ts` (importe como string, ISO admitida y decimales según moneda).
3. BookingPOST toma la tarifa del servicio dentro de la transacción y bloqueo existentes; ignora tarifa enviada por cliente. Guardar snapshot permite que cambiar tarifa/moneda no altere reservas anteriores. Reprogramar conserva precio; cancelar la excluye del cálculo.
4. OwnerOverview añade `metrics.clients.{today,week,month}`, `metrics.revenue.{today,month}` y `metrics.windows`. Revenue: `{totals:[{currency,amount:string}],bookings,missingPrices}`. Sin conversiones ni suma entre monedas. Clientes: únicos entre confirmadas/pending. Dinero: confirmadas, por fecha de cita. Día/semana lunes–domingo/mes completo en Costa Rica. Los filtros anteriores no cambian estos períodos fijos.
5. Aplicación coordinada del SQL0003 con backup y ensayo del entorno objetivo, después del esquema comercial0002. No aplicar baseline ni ejecutar reset. La SQL0003 se ensayó solo en QA local; no se migró Neon ni bases compartidas. Regenerar cliente y reiniciar servidor.

## Aceptación / pruebas

- Un cliente con dos citas cuenta una vez; canceladas/rechazadas no cuentan.
- Confirmadas de distintas monedas generan dos totales, nunca una cifra convertida.
- Precio0y precio desconocido se distinguen; cobertura incompleta visible.
- Precio falso enviado por cliente no cambia el almacenado.
- Cambiar tarifa conserva cita anterior; Owner ajeno404; importes inválidos400.
- Límites de día/semana/mes Costa Rica, más de100registros y pasado/futuro del mes.
- Revisar snapshots en sesión grupal y carrera con actualización de tarifa bajo el mismo bloqueo. La captura y el cambio usan el lock existente; no se añadió una prueba nueva de esa carrera concreta.

430FE y60BE únicos aprobados en corridas separadas, TS/lint/build correctos. Evidencia y limitaciones detalladas en `docs/frontend/VB-71_CLIENTES_INGRESOS_2026-12-15.md`. No representa dinero cobrado, asistencia, descuentos, impuestos ni ganancia neta. No publicar hasta revisión coordinada y autorización.

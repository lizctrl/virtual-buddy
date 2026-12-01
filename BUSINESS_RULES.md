# Reglas de negocio

Este documento diferencia comportamiento efectivo y reglas propuestas.
El estado de implementación y pruebas pertenece al backlog y al plan de pruebas.

## Reglas efectivas

| ID | Regla actual | Evidencia |
| --- | --- | --- |
| BR-01 | Una cuenta puede poseer negocios y reservar como cliente | app/lib/booking.ts, app/my-appointments/page.tsx |
| BR-02 | Cada cuenta dueña representa un profesional. Sus negocios comparten el control de solapamientos | app/lib/calendar-conflicts.ts, app/lib/booking.ts |
| BR-03 | Horarios y fechas se expresan en America/Costa_Rica. Los instantes de cita y bloqueo se almacenan con fecha y hora | app/lib/calendar.ts |
| BR-04 | La oferta pública usa una ventana de 60 días | app/lib/calendar.ts, app/lib/booking.ts |
| BR-05 | Confirmed y pending consumen disponibilidad. Cancelled y rejected liberan capacidad | app/lib/calendar-conflicts.ts |
| BR-06 | Una nueva reserva se confirma automáticamente al validar capacidad dentro de un lock transaccional | app/api/v1/appointment/route.ts |
| BR-07 | El estado de la reserva es independiente del resultado de envío del correo | app/lib/booking-email.ts, app/api/v1/appointment/route.ts |
| BR-08 | Un grupo tiene un turno compartido, duración y capacidad. Un cliente tiene como máximo una reserva activa en ese turno | app/lib/booking.ts, prisma/schema.prisma |
| BR-09 | El horario habitual comparte días, intervalos y lugar para los servicios seleccionados | app/api/v1/business-schedule/weekly/route.ts |
| BR-10 | Las fechas personalizadas son independientes. Un lote inicia con la misma configuración y después permite edición individual | app/api/v1/business-schedule/route.ts |
| BR-11 | Reemplazar una fecha suprime la recurrencia de todo el negocio ese día. Aperturas anteriores y otras fechas personalizadas siguen aplicando | app/lib/booking.ts |
| BR-12 | Los bloques se configuran por negocio y prevalecen al reservar. No cancelan citas existentes | app/api/v1/schedule-block/route.ts |
| BR-13 | No se modifica ni elimina una fecha personalizada con reservas activas sin cancelación explícita previa | app/api/v1/business-schedule/route.ts |
| BR-14 | La reserva conserva duración y lugar asignados. Un cambio de horario semanal conserva sus reservas | prisma/schema.prisma, app/lib/booking.ts |
| BR-15 | Los lugares con reservas futuras vigentes protegen sus datos y desactivación | app/api/v1/business-schedule/venues/route.ts |
| BR-16 | Un bloqueo de cliente impide nuevas reservas en ese negocio. El dueño modera clientes ya relacionados | app/lib/moderation.ts |
| BR-17 | El cliente consulta sus citas. La cancelación y reprogramación actuales requieren el dueño | app/api/v1/appointment/[appointmentId]/route.ts |
| BR-18 | La publicación requiere negocio y dueño activos, catálogo y servicio activos | app/lib/public-business.ts, rutas de servicio |
| BR-19 | Los horarios internos y sus detalles se consultan bajo propiedad del dueño | rutas availability, workingHours y expansiones de service |
| BR-20 | Los servicios sin configuración habitual nueva pueden aplicar horarios heredados | app/lib/booking.ts |

## Reglas propuestas pendientes

| ID | Decisión pendiente | Tratamiento actual |
| --- | --- | --- |
| BR-P01 | Plazo de cancelación autónoma y de reprogramación | Función autónoma pendiente. Atención por dueño |
| BR-P02 | Precios informativos, moneda, impuestos y valor fijo o desde | Sin precio de servicio persistido |
| BR-P03 | Estados de asistencia y quién los modifica | Sin asistencia separada de estado de reserva |
| BR-P04 | Antelación mínima, buffers de traslado y horizonte configurable | Sin reglas nuevas |
| BR-P05 | Recuperación, verificación y cambio de credenciales | Requieren diseño de tokens, avisos y permisos |
| BR-P06 | Tarifas, cuotas y suscripciones | Fuera de la primera oferta propuesta |
| BR-P07 | Retención, anonimización y contenido admisible en notas | Requiere política y revisión aplicable |
| BR-P08 | Política cuando se retira un servicio del horario habitual nuevo | Confirmar si se deben reactivar horarios heredados |

Los principios del encargo están aprobados como dirección. Los criterios
nuevos del backlog son propuestas de aceptación, sujetos a decisiones
comerciales cuando cambian una regla. Consultar
[DECISION_LOG.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/DECISION_LOG.md).

# Solicitud técnica FE-02 — metadatos de sesión en citas autorizadas

Estado: implementada en backend por VB-124 (2026-12-09) con la forma propuesta abajo, sin cambios; contrato efectivo en API_CONTRACTS.md, «Sesiones grupales y participantes». El trabajo frontend (VB-125) sigue pendiente.

## Problema verificable

GET /appointment incluye flexibleSlotId pero no modo, capacidad ni ocupación total de la sesión. GET /business-schedule es privado del dueño y omite configuraciones de servicios retirados. GET /service/{id}/slots devuelve capacity y remaining solo de turnos reservables: un grupo lleno desaparece. Por eso el calendario personal no puede saber si su flexibleSlotId corresponde a GROUP o EXACT ni conocer cupos totales; tampoco se puede recuperar siempre la identidad de un grupo histórico retirado.

La agenda del dueño une sus citas paginadas con business-schedule y muestra grupos publicados incluso sin participantes. No intenta acceder a la API privada desde Mis citas. Solo agrupa un turno histórico sin metadatos si hay más de una reserva activa, evidencia del grupo; nunca deduce capacidad de la cantidad de reservas. Una secuencia de cancelaciones en un turno individual no se trata como grupo.

## Contrato aditivo propuesto

En colección y detalle de citas, después de verificar visibleAppointments, añadir session o null. Conservar todos los campos actuales.

```ts
session: null | {
  id: number;                   // FlexibleSlot.id, estable aunque el servicio se retire
  mode: "INTERVALS" | "EXACT" | "GROUP";
  capacity: number;             // configuración persistida, no inferida
  occupied: number;             // citas state=true confirmed/pending
  remaining: number;            // max(0, capacity - occupied), no garantiza reservabilidad
  startsAt: string;             // ISO
  endsAt: string;
}
```

No incluir nombres, contactos ni notas de otros participantes en respuestas del cliente. El dueño sigue obteniendo participantes con GET /appointment?ownerId=<sesión>&businessId=<negocio>&flexibleSlotId=<slot>&state=true, siguiendo paginación. No crear un endpoint público de participantes ni relajar el acceso a business-schedule.

## Aceptación y seguridad

- Una cita de grupo lleno sigue proporcionando metadatos al cliente autorizado.
- Un usuario ajeno no obtiene la cita ni sus participantes; dueño/cliente no se convierten en roles exclusivos.
- Pending y confirmed ocupan; cancelled/rejected o state=false no ocupan.
- Se preservan referencias históricas; no se infiere capacidad ni modo por conteos.
- No introducir N+1 por cita: agrupar consulta/conteos por los slots de la página.
- Probar grupo lleno, cancelación, servicio retirado, grupo vacío de agenda, EXACT con cancelación y nueva reserva, personal mine=true y cuenta ajena.

## Trabajo frontend después de coordinación

Extender el tipo Appointment de agenda-events.ts con session y usarlo para rotular la cita personal, su duración/cupos y grupos históricos. Reutilizar AppointmentCalendar y AgendaDay; los contactos de participantes continúan exclusivos del dueño. No bloquear el sprint actual inventando valores ni consultando rutas privadas desde el cliente personal.

# Archivo histórico previo a la reconciliación Jira

Los identificadores VB-001…VB-042 siguientes eran locales: **no son claves Jira**. Estado histórico, no seguimiento actual. Conservado íntegro para no perder criterios ni contexto.

# Backlog del producto

Fecha de referencia, 30 de noviembre de 2026.
Se consolidan las capacidades del código, auditoría y principios del encargo.
No se encontró un archivo separado de historias aprobadas. Los criterios
nuevos siguientes son propuestas de aceptación. Las reglas comerciales
pendientes requieren aprobación según DECISION_LOG.md.

Implementada indica que la capacidad delimitada existe y tiene evidencia
previa o actual. Parcial indica que falta parte del recorrido o aceptación.
Pendiente indica trabajo no implementado. No verificada identifica
infraestructura o capacidad externa sin evidencia. La aceptación comercial
requiere la Definition of Done de TEST_PLAN.md.

El piloto acompañado fue aprobado. El rate limiting mediante tabla
PostgreSQL permanece pendiente por decisión expresa. Las dependencias que
se refieren a D-* y BR-* se consultan en DECISION_LOG.md y BUSINESS_RULES.md.

## Índice de historias

| ID | Épica | Necesidad | Estado | Prioridad | Complejidad |
| --- | --- | --- | --- | --- | --- |

| VB-001 | Identidad | Registrarme e ingresar | implementada | P0 | M |
| VB-002 | Identidad | Gestionar negocios y reservar personalmente | implementada | P0 | S |
| VB-003 | Negocio | Crear y editar la información de mi negocio | parcial | P1 | M |
| VB-004 | Oferta | Administrar catálogos y servicios completos | parcial | P1 | M |
| VB-005 | Disponibilidad | Definir mi horario habitual rápidamente | implementada | P0 | M |
| VB-006 | Disponibilidad | Configurar fechas, horas exactas y excepciones | implementada | P0 | L |
| VB-007 | Disponibilidad | Gestionar varios lugares | implementada | P0 | M |
| VB-008 | Reservas | Elegir un turno y reservar | implementada | P0 | L |
| VB-009 | Grupos | Ofrecer y reservar un evento con cupos | implementada | P0 | L |
| VB-010 | Grupos | Consultar participantes y registrar asistencia | parcial | P1 | M |
| VB-011 | Agenda | Consultar el calendario y detalle de citas | implementada | P0 | M |
| VB-012 | Reservas | Cancelar mi propia cita | pendiente | P1 | M |
| VB-013 | Reservas | Reprogramar una cita | parcial | P1 | L |
| VB-014 | Cuenta | Editar datos y foto de perfil | implementada | P1 | M |
| VB-015 | Moderación | Bloquear a un cliente de mi negocio | implementada | P0 | M |
| VB-016 | Adquisición | Compartir una página pública de reserva | implementada | P1 | S |
| VB-017 | Adquisición | Encontrar negocios por lugar y servicio | parcial | P1 | M |
| VB-018 | Comunicaciones | Consultar notificaciones de mis citas | parcial | P1 | M |
| VB-019 | Comunicaciones | Recibir confirmación por correo | parcial | P0 | M |
| VB-020 | Comunicaciones | Recibir recordatorios | pendiente | P1 | L |
| VB-021 | Cuenta | Recuperar una cuenta sin acceso | pendiente | P1 | L |
| VB-022 | Cuenta | Verificar y cambiar credenciales | pendiente | P1 | L |
| VB-023 | Oferta comercial | Publicar precios informativos | pendiente | P1 | M |
| VB-024 | Experiencia | Entrar como cliente o dueño según mi intención | parcial | P1 | M |
| VB-025 | Experiencia comercial | Comprender la propuesta y explorar | parcial | P1 | M |
| VB-026 | Adquisición | Compartir por WhatsApp | pendiente | P2 | S |
| VB-027 | Accesibilidad | Usar la aplicación con teclado y móvil | parcial | P1 | M |
| VB-028 | Seguridad | Controlar la publicación de mis datos | parcial | P0 | M |
| VB-029 | Seguridad | Recibir errores de validación comprensibles | parcial | P0 | L |
| VB-030 | Seguridad | Limitar intentos abusivos entre instancias | pendiente | P0 | L |
| VB-031 | Seguridad | Enviar operaciones con protección de origen | parcial | P0 | M |
| VB-032 | Seguridad | Mantener dependencias con riesgo evaluado | parcial | P0 | L |
| VB-033 | Datos | Aplicar migraciones versionadas | pendiente | P0 | L |
| VB-034 | Infraestructura | Disponer de staging separado y HTTPS | no verificada | P0 | L |
| VB-035 | Operación | Restaurar el servicio y sus datos | no verificada | P0 | L |
| VB-036 | Operación | Detectar y rastrear incidentes | parcial | P0 | M |
| VB-037 | Calidad | Verificar cada cambio antes del release | parcial | P0 | M |
| VB-038 | Soporte | Solicitar ayuda del piloto | pendiente | P0 | M |
| VB-039 | Privacidad | Entender cómo se tratan mis datos | pendiente | P0 | M |
| VB-040 | Plataforma | Gestionar incidencias con permisos mínimos | pendiente | P2 | XL |
| VB-041 | Rendimiento | Consultar una agenda y directorio rápidos | parcial | P1 | L |
| VB-042 | Expansión | Incorporar equipos, planes y pagos | pendiente | P3 | XL |

## Historias y criterios

### VB-001 — Registrarme e ingresar

| Campo | Definición |
| --- | --- |
| Épica | Identidad |
| Actor | Visitante |
| Necesidad | Registrarme e ingresar |
| Beneficio | Usar una cuenta propia |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | Ninguna |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/api/v1/auth/register/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/register/route.ts), [app/api/v1/auth/login/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/login/route.ts), [app/components/auth/RegisterForm.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/auth/RegisterForm.tsx) |
| Criterios de aceptación | Ingreso válido crea cookie segura y los datos malformados devuelven 400. Un duplicado concurrente no genera 500. |
| Casos de prueba | EV-04;EV-05;TC-11. Descripción y resultado en TEST_PLAN.md |


### VB-002 — Gestionar negocios y reservar personalmente

| Campo | Definición |
| --- | --- |
| Épica | Identidad |
| Actor | Cuenta autenticada |
| Necesidad | Gestionar negocios y reservar personalmente |
| Beneficio | Usar una única identidad |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | VB-001 |
| Complejidad | S |
| Evidencia en código y archivos afectados | [app/lib/booking.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts), [app/my-appointments/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/my-appointments/page.tsx), [app/dashboard/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/dashboard/page.tsx) |
| Criterios de aceptación | La consulta personal muestra solo reservas propias y la agenda del negocio solo las autorizadas. |
| Casos de prueba | EV-04;EV-05;TC-01. Descripción y resultado en TEST_PLAN.md |


### VB-003 — Crear y editar la información de mi negocio

| Campo | Definición |
| --- | --- |
| Épica | Negocio |
| Actor | Dueño |
| Necesidad | Crear y editar la información de mi negocio |
| Beneficio | Mantener una oferta pública correcta |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | VB-001;D-06 para nuevas políticas de archivo |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/api/v1/business/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business/route.ts), [app/api/v1/business/[businessId]/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business/[businessId]/route.ts), [app/dashboard/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/dashboard/page.tsx) |
| Criterios de aceptación | Crear y cambiar ubicación funcionan. La edición de nombre, descripción y retiro requiere UI, permisos y preservación de reservas. |
| Casos de prueba | TC-01;TC-04;TC-05. Descripción y resultado en TEST_PLAN.md |


### VB-004 — Administrar catálogos y servicios completos

| Campo | Definición |
| --- | --- |
| Épica | Oferta |
| Actor | Dueño |
| Necesidad | Administrar catálogos y servicios completos |
| Beneficio | Publicar y mantener lo que vendo |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | VB-003 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/components/dashboard/CatalogsServices.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/CatalogsServices.tsx), [app/api/v1/catalog/[catalogId]/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/catalog/[catalogId]/route.ts), [app/api/v1/service/[serviceId]/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/service/[serviceId]/route.ts) |
| Criterios de aceptación | Crear y ajustar duración siguen funcionando. Renombrar o retirar servicios y gestionar catálogos protege citas existentes. |
| Casos de prueba | EV-04;TC-01;TC-04. Descripción y resultado en TEST_PLAN.md |


### VB-005 — Definir mi horario habitual rápidamente

| Campo | Definición |
| --- | --- |
| Épica | Disponibilidad |
| Actor | Dueño |
| Necesidad | Definir mi horario habitual rápidamente |
| Beneficio | Ofrecer turnos sin configuración repetitiva |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | VB-004;VB-007 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/components/dashboard/schedule-editors.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/schedule-editors.tsx), [app/api/v1/business-schedule/weekly/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business-schedule/weekly/route.ts) |
| Criterios de aceptación | Seleccionar días, intervalos, servicios y lugar guarda una configuración. Personalizar un día conserva los demás. |
| Casos de prueba | EV-04;EV-05;TC-01. Descripción y resultado en TEST_PLAN.md |


### VB-006 — Configurar fechas, horas exactas y excepciones

| Campo | Definición |
| --- | --- |
| Épica | Disponibilidad |
| Actor | Dueño |
| Necesidad | Configurar fechas, horas exactas y excepciones |
| Beneficio | Trabajar con una agenda irregular |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | VB-004;VB-007;BR-11 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/components/dashboard/AvailabilityPlanner.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AvailabilityPlanner.tsx), [app/api/v1/business-schedule/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business-schedule/route.ts), [app/lib/booking.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts) |
| Criterios de aceptación | Fechas independientes, lotes, duplicación y reemplazo conservan su semántica. Editar una fecha no altera otra y se protegen reservas. |
| Casos de prueba | EV-04;EV-05;TC-04. Descripción y resultado en TEST_PLAN.md |


### VB-007 — Gestionar varios lugares

| Campo | Definición |
| --- | --- |
| Épica | Disponibilidad |
| Actor | Dueño |
| Necesidad | Gestionar varios lugares |
| Beneficio | Asignar correctamente el lugar de atención |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | VB-003 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/api/v1/business-schedule/venues/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business-schedule/venues/route.ts), [app/components/dashboard/schedule-controls.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/schedule-controls.tsx) |
| Criterios de aceptación | Crear, editar y desactivar un lugar aplica a recursos propios. Sus reservas futuras protegen datos necesarios. |
| Casos de prueba | EV-04;EV-05;TC-04. Descripción y resultado en TEST_PLAN.md |


### VB-008 — Elegir un turno y reservar

| Campo | Definición |
| --- | --- |
| Épica | Reservas |
| Actor | Cliente |
| Necesidad | Elegir un turno y reservar |
| Beneficio | Obtener confirmación automática |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | VB-005 o VB-006;VB-001 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/services/[id]/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/services/[id]/page.tsx), [app/api/v1/appointment/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/route.ts), [app/lib/booking.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts) |
| Criterios de aceptación | Un turno público válido produce una reserva. Un turno ocupado o retirado se rechaza en backend y el cliente puede elegir otro. |
| Casos de prueba | EV-04;EV-05;TC-02. Descripción y resultado en TEST_PLAN.md |


### VB-009 — Ofrecer y reservar un evento con cupos

| Campo | Definición |
| --- | --- |
| Épica | Grupos |
| Actor | Dueño y cliente |
| Necesidad | Ofrecer y reservar un evento con cupos |
| Beneficio | Atender grupos con capacidad segura |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | VB-006;VB-008 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/lib/booking.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts), [app/lib/flexible-schedule.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/flexible-schedule.ts), [app/api/v1/business-schedule/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business-schedule/route.ts) |
| Criterios de aceptación | Cada participante ocupa un cupo del mismo evento. Solicitudes concurrentes no exceden capacidad y cancelar libera un cupo. |
| Casos de prueba | EV-04;EV-05;TC-03. Descripción y resultado en TEST_PLAN.md |


### VB-010 — Consultar participantes y registrar asistencia

| Campo | Definición |
| --- | --- |
| Épica | Grupos |
| Actor | Dueño |
| Necesidad | Consultar participantes y registrar asistencia |
| Beneficio | Operar una sesión grupal |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | VB-009;D-06 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/api/v1/appointment/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/route.ts), [app/components/dashboard/AgendaDay.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx), [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma) |
| Criterios de aceptación | Se propone una lista por evento con contactos autorizados y asistencia separada del estado de reserva, con actor y fecha. |
| Casos de prueba | TC-13;TC-12. Descripción y resultado en TEST_PLAN.md |


### VB-011 — Consultar el calendario y detalle de citas

| Campo | Definición |
| --- | --- |
| Épica | Agenda |
| Actor | Cliente y dueño |
| Necesidad | Consultar el calendario y detalle de citas |
| Beneficio | Reconocer servicio, lugar, persona y horario |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | VB-008 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/components/dashboard/AppointmentCalendar.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AppointmentCalendar.tsx), [app/components/dashboard/AgendaDay.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx) |
| Criterios de aceptación | Mes y día muestran los datos autorizados. Detalles funcionan por botón y doble clic y el regreso al mes conserva fecha y foco. |
| Casos de prueba | TC-12;EV-05. Descripción y resultado en TEST_PLAN.md |


### VB-012 — Cancelar mi propia cita

| Campo | Definición |
| --- | --- |
| Épica | Reservas |
| Actor | Cliente |
| Necesidad | Cancelar mi propia cita |
| Beneficio | Liberar un turno que no usaré |
| Estado actual | pendiente |
| Prioridad | P1 |
| Dependencias | D-06;VB-008 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/api/v1/appointment/[appointmentId]/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/[appointmentId]/route.ts), [app/components/dashboard/AgendaDay.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx) |
| Criterios de aceptación | Aplicar la política aprobada, solo a cita propia permitida, con confirmación, aviso y capacidad consistente ante reintentos. |
| Casos de prueba | TC-14;TC-03. Descripción y resultado en TEST_PLAN.md |


### VB-013 — Reprogramar una cita

| Campo | Definición |
| --- | --- |
| Épica | Reservas |
| Actor | Dueño y cliente autorizado |
| Necesidad | Reprogramar una cita |
| Beneficio | Cambiar horario sin perder integridad |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | D-06;VB-012 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/api/v1/appointment/[appointmentId]/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/[appointmentId]/route.ts), [app/components/dashboard/AgendaDay.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx) |
| Criterios de aceptación | Completar UI y permisos según política. Liberar origen y ocupar destino atómicamente, preservando lugar y capacidad. |
| Casos de prueba | TC-14;TC-02;TC-03. Descripción y resultado en TEST_PLAN.md |


### VB-014 — Editar datos y foto de perfil

| Campo | Definición |
| --- | --- |
| Épica | Cuenta |
| Actor | Usuario |
| Necesidad | Editar datos y foto de perfil |
| Beneficio | Mantener mis datos de contacto |
| Estado actual | implementada |
| Prioridad | P1 |
| Dependencias | VB-001 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/profile/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/profile/page.tsx), [app/api/v1/user/[userId]/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/user/[userId]/route.ts), [app/api/v1/profile/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/profile/route.ts) |
| Criterios de aceptación | Solo se editan datos propios. Una imagen inválida se rechaza y una foto vacía restaura iniciales. Credenciales se tratan en otras historias. |
| Casos de prueba | EV-05;TC-11. Descripción y resultado en TEST_PLAN.md |


### VB-015 — Bloquear a un cliente de mi negocio

| Campo | Definición |
| --- | --- |
| Épica | Moderación |
| Actor | Dueño |
| Necesidad | Bloquear a un cliente de mi negocio |
| Beneficio | Evitar nuevas reservas indebidas |
| Estado actual | implementada |
| Prioridad | P0 |
| Dependencias | VB-003;relación previa con cliente |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/lib/moderation.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/moderation.ts), [app/components/dashboard/BusinessModeration.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/BusinessModeration.tsx) |
| Criterios de aceptación | Un bloqueo con motivo impide nuevas reservas en ese negocio. Solo el dueño lo aplica o retira. |
| Casos de prueba | EV-05;TC-01. Descripción y resultado en TEST_PLAN.md |


### VB-016 — Compartir una página pública de reserva

| Campo | Definición |
| --- | --- |
| Épica | Adquisición |
| Actor | Dueño |
| Necesidad | Compartir una página pública de reserva |
| Beneficio | Recibir clientes mediante un enlace |
| Estado actual | implementada |
| Prioridad | P1 |
| Dependencias | VB-003;VB-004;VB-008 |
| Complejidad | S |
| Evidencia en código y archivos afectados | [app/businesses/[id]/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/businesses/[id]/page.tsx), [app/services/[id]/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/services/[id]/page.tsx), [app/services/[id]/layout.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/services/[id]/layout.tsx) |
| Criterios de aceptación | El enlace publicado identifica negocio y servicio y utiliza solo oferta activa. La reserva vuelve a validar disponibilidad. |
| Casos de prueba | EV-05;TC-05. Descripción y resultado en TEST_PLAN.md |


### VB-017 — Encontrar negocios por lugar y servicio

| Campo | Definición |
| --- | --- |
| Épica | Adquisición |
| Actor | Cliente |
| Necesidad | Encontrar negocios por lugar y servicio |
| Beneficio | Elegir una opción adecuada |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | VB-003;VB-004 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/explore/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/explore/page.tsx), [app/api/v1/directory/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/directory/route.ts), [app/components/dashboard/BusinessLocation.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/BusinessLocation.tsx) |
| Criterios de aceptación | Búsqueda, provincia y cantón funcionan. El filtro por sede y la paginación de servidor requieren diseño adicional. |
| Casos de prueba | TC-05;TC-12. Descripción y resultado en TEST_PLAN.md |


### VB-018 — Consultar notificaciones de mis citas

| Campo | Definición |
| --- | --- |
| Épica | Comunicaciones |
| Actor | Usuario |
| Necesidad | Consultar notificaciones de mis citas |
| Beneficio | Reconocer cambios relevantes |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | VB-008 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/notifications/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/notifications/page.tsx), [app/api/v1/notification/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/notification/route.ts) |
| Criterios de aceptación | La bandeja está autorizada y paginada. Leído/no leído requiere estado por destinatario y una decisión de esquema. |
| Casos de prueba | EV-05;TC-05. Descripción y resultado en TEST_PLAN.md |


### VB-019 — Recibir confirmación por correo

| Campo | Definición |
| --- | --- |
| Épica | Comunicaciones |
| Actor | Cliente y dueño |
| Necesidad | Recibir confirmación por correo |
| Beneficio | Tener constancia de la reserva |
| Estado actual | parcial |
| Prioridad | P0 |
| Dependencias | D-08;VB-008 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/lib/booking-email.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking-email.ts), [app/api/v1/appointment/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/route.ts) |
| Criterios de aceptación | Reserva persiste incluso si el correo falla. Ambos buzones autorizados reciben los datos correctos y se puede rastrear el resultado. |
| Casos de prueba | TC-09;EV-05. Descripción y resultado en TEST_PLAN.md |


### VB-020 — Recibir recordatorios

| Campo | Definición |
| --- | --- |
| Épica | Comunicaciones |
| Actor | Cliente |
| Necesidad | Recibir recordatorios |
| Beneficio | Reducir olvidos e inasistencias |
| Estado actual | pendiente |
| Prioridad | P1 |
| Dependencias | VB-019;D-04;D-06;procesador aprobado |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/lib/booking-email.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking-email.ts), [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma) |
| Criterios de aceptación | Recordatorio idempotente, programado en zona correcta y anulado tras cancelar. Acreditar procesamiento durable. |
| Casos de prueba | TC-09;TC-14. Descripción y resultado en TEST_PLAN.md |


### VB-021 — Recuperar una cuenta sin acceso

| Campo | Definición |
| --- | --- |
| Épica | Cuenta |
| Actor | Usuario |
| Necesidad | Recuperar una cuenta sin acceso |
| Beneficio | Seguir utilizando mis reservas y negocio |
| Estado actual | pendiente |
| Prioridad | P1 |
| Dependencias | D-06;VB-019;D-04 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/lib/auth.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/auth.ts), [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), [app/login/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/login/page.tsx) |
| Criterios de aceptación | Token seguro de un uso con caducidad y límites. La respuesta evita enumeración y la política define revocación de sesiones. |
| Casos de prueba | TC-15. Descripción y resultado en TEST_PLAN.md |


### VB-022 — Verificar y cambiar credenciales

| Campo | Definición |
| --- | --- |
| Épica | Cuenta |
| Actor | Usuario |
| Necesidad | Verificar y cambiar credenciales |
| Beneficio | Mantener una identidad confiable |
| Estado actual | pendiente |
| Prioridad | P1 |
| Dependencias | D-06;VB-021 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/lib/auth.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/auth.ts), [app/profile/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/profile/page.tsx), [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma) |
| Criterios de aceptación | Verificar correo antes de cambiarlo según política. Nunca actualizar contraseña o email solo por conocer el ID. |
| Casos de prueba | TC-15;TC-05. Descripción y resultado en TEST_PLAN.md |


### VB-023 — Publicar precios informativos

| Campo | Definición |
| --- | --- |
| Épica | Oferta comercial |
| Actor | Dueño y cliente |
| Necesidad | Publicar precios informativos |
| Beneficio | Conocer el coste antes de reservar |
| Estado actual | pendiente |
| Prioridad | P1 |
| Dependencias | D-06 moneda, impuestos y precio fijo o desde |
| Complejidad | M |
| Evidencia en código y archivos afectados | [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), [app/components/dashboard/CatalogsServices.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/CatalogsServices.tsx), [app/services/[id]/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/services/[id]/page.tsx) |
| Criterios de aceptación | Precio se valida, se muestra con moneda y es informativo. No simula cobro ni implica una pasarela. |
| Casos de prueba | TC-01;TC-12. Descripción y resultado en TEST_PLAN.md |


### VB-024 — Entrar como cliente o dueño según mi intención

| Campo | Definición |
| --- | --- |
| Épica | Experiencia |
| Actor | Visitante |
| Necesidad | Entrar como cliente o dueño según mi intención |
| Beneficio | Completar el recorrido adecuado |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | VB-001;VB-016 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/components/auth/RegisterForm.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/auth/RegisterForm.tsx), [app/login/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/login/page.tsx), [app/dashboard/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/dashboard/page.tsx) |
| Criterios de aceptación | Conservar servicio de origen al ingresar o registrarse. Cliente puede explorar y dueño recibe onboarding claro. |
| Casos de prueba | TC-11;TC-12. Descripción y resultado en TEST_PLAN.md |


### VB-025 — Comprender la propuesta y explorar

| Campo | Definición |
| --- | --- |
| Épica | Experiencia comercial |
| Actor | Visitante |
| Necesidad | Comprender la propuesta y explorar |
| Beneficio | Encontrar rápidamente cómo reservar o gestionar |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | PRODUCT_VISION.md |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/page.tsx), [app/explore/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/explore/page.tsx), [app/layout.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/layout.tsx) |
| Criterios de aceptación | Landing en español con accesos públicos claros y contenido consistente. La oferta no promete funciones pendientes. |
| Casos de prueba | TC-12;TC-17. Descripción y resultado en TEST_PLAN.md |


### VB-026 — Compartir por WhatsApp

| Campo | Definición |
| --- | --- |
| Épica | Adquisición |
| Actor | Dueño |
| Necesidad | Compartir por WhatsApp |
| Beneficio | Enviar mi enlace con contexto |
| Estado actual | pendiente |
| Prioridad | P2 |
| Dependencias | VB-016;D-08 |
| Complejidad | S |
| Evidencia en código y archivos afectados | [app/businesses/[id]/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/businesses/[id]/page.tsx), [app/services/[id]/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/services/[id]/page.tsx) |
| Criterios de aceptación | Enlace correctamente codificado y metadata pública. El usuario inicia el envío y se verifica vista móvil. |
| Casos de prueba | TC-12;TC-17. Descripción y resultado en TEST_PLAN.md |


### VB-027 — Usar la aplicación con teclado y móvil

| Campo | Definición |
| --- | --- |
| Épica | Accesibilidad |
| Actor | Usuario |
| Necesidad | Usar la aplicación con teclado y móvil |
| Beneficio | Completar tareas sin barreras |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | VB-011;VB-024 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/components/ui/Input.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/ui/Input.tsx), [app/components/ui/Select.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/ui/Select.tsx), [app/components/dashboard/AgendaDay.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx) |
| Criterios de aceptación | Campos, errores, foco, objetivos táctiles y grupos numerosos se revisan con teclado y lector. Registrar evidencia. |
| Casos de prueba | TC-12. Descripción y resultado en TEST_PLAN.md |


### VB-028 — Controlar la publicación de mis datos

| Campo | Definición |
| --- | --- |
| Épica | Seguridad |
| Actor | Dueño |
| Necesidad | Controlar la publicación de mis datos |
| Beneficio | Retirar correctamente la oferta desactivada |
| Estado actual | parcial |
| Prioridad | P0 |
| Dependencias | VB-003 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [app/lib/public-business.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/public-business.ts), [app/api/v1/service/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/service/route.ts), [app/api/v1/availability/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/availability/route.ts), [tests/production-security.test.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/production-security.test.ts) |
| Criterios de aceptación | Las correcciones locales retiran padres inactivos y aíslan horarios. Falta aceptación en staging del contrato completo. |
| Casos de prueba | EV-04;EV-07;TC-05. Descripción y resultado en TEST_PLAN.md |


### VB-029 — Recibir errores de validación comprensibles

| Campo | Definición |
| --- | --- |
| Épica | Seguridad |
| Actor | Usuario |
| Necesidad | Recibir errores de validación comprensibles |
| Beneficio | Corregir entradas sin fallos internos |
| Estado actual | parcial |
| Prioridad | P0 |
| Dependencias | Ninguna |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/lib/api/auth-input.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/api/auth-input.ts), [app/lib/api/client.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/api/client.ts), [app/api/v1/notification/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/notification/route.ts), [tests/production-security.test.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/production-security.test.ts) |
| Criterios de aceptación | Auth malformada y sortBy incorrecto devuelven 400. Completar límites y validaciones de todos los CRUD. |
| Casos de prueba | EV-04;TC-06. Descripción y resultado en TEST_PLAN.md |


### VB-030 — Limitar intentos abusivos entre instancias

| Campo | Definición |
| --- | --- |
| Épica | Seguridad |
| Actor | Operación |
| Necesidad | Limitar intentos abusivos entre instancias |
| Beneficio | Proteger cuentas y disponibilidad |
| Estado actual | pendiente |
| Prioridad | P0 |
| Dependencias | D-02 expresamente pendiente |
| Complejidad | L |
| Evidencia en código y archivos afectados | [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), [proxy.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/proxy.ts) |
| Criterios de aceptación | Propuesta requiere contador compartido, caducidad, identidad confiable, 429 y prueba entre dos instancias. |
| Casos de prueba | TC-07. Descripción y resultado en TEST_PLAN.md |


### VB-031 — Enviar operaciones con protección de origen

| Campo | Definición |
| --- | --- |
| Épica | Seguridad |
| Actor | Usuario |
| Necesidad | Enviar operaciones con protección de origen |
| Beneficio | Reducir solicitudes cruzadas no autorizadas |
| Estado actual | parcial |
| Prioridad | P0 |
| Dependencias | D-08 para dominio real |
| Complejidad | M |
| Evidencia en código y archivos afectados | [proxy.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/proxy.ts), [next.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/next.config.ts), [tests/production-security.test.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/production-security.test.ts) |
| Criterios de aceptación | Origen local, request ID y cabeceras funcionan. Verificar proxy real, HTTPS y política CSP completa. |
| Casos de prueba | EV-04;EV-06;EV-08;TC-17. Descripción y resultado en TEST_PLAN.md |


### VB-032 — Mantener dependencias con riesgo evaluado

| Campo | Definición |
| --- | --- |
| Épica | Seguridad |
| Actor | Operación |
| Necesidad | Mantener dependencias con riesgo evaluado |
| Beneficio | Publicar una versión sostenible |
| Estado actual | parcial |
| Prioridad | P0 |
| Dependencias | D-05 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [package.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package.json), [package-lock.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package-lock.json) |
| Criterios de aceptación | Next y Vitest actualizados con regresión. Resolver o aceptar explícitamente las cuatro alertas altas de Prisma. |
| Casos de prueba | EV-01;EV-04;EV-09. Descripción y resultado en TEST_PLAN.md |


### VB-033 — Aplicar migraciones versionadas

| Campo | Definición |
| --- | --- |
| Épica | Datos |
| Actor | Operación |
| Necesidad | Aplicar migraciones versionadas |
| Beneficio | Evolucionar el esquema preservando datos |
| Estado actual | pendiente |
| Prioridad | P0 |
| Dependencias | D-04 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [prisma/proposals/0001_baseline.sql](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/proposals/0001_baseline.sql), [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), [prisma/sql/users-email-lowercase.sql](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/sql/users-email-lowercase.sql) |
| Criterios de aceptación | Ensayar baseline en vacía y copia. Incluir CHECK y resolver historial existente solo tras verificar paridad. |
| Casos de prueba | TC-08. Descripción y resultado en TEST_PLAN.md |


### VB-034 — Disponer de staging separado y HTTPS

| Campo | Definición |
| --- | --- |
| Épica | Infraestructura |
| Actor | Operación |
| Necesidad | Disponer de staging separado y HTTPS |
| Beneficio | Validar antes de publicar |
| Estado actual | no verificada |
| Prioridad | P0 |
| Dependencias | D-08;VB-033 |
| Complejidad | L |
| Evidencia en código y archivos afectados | [next.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/next.config.ts), [.env.example](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/.env.example), [.github/workflows/ci.yml](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/.github/workflows/ci.yml) |
| Criterios de aceptación | Entornos, datos, secretos y bases separados. La URL, proveedor y red real deben acreditarse. |
| Casos de prueba | TC-17. Descripción y resultado en TEST_PLAN.md |


### VB-035 — Restaurar el servicio y sus datos

| Campo | Definición |
| --- | --- |
| Épica | Operación |
| Actor | Responsable del piloto |
| Necesidad | Restaurar el servicio y sus datos |
| Beneficio | Recuperarse de fallos |
| Estado actual | no verificada |
| Prioridad | P0 |
| Dependencias | D-08;VB-034;RPO/RTO aprobados |
| Complejidad | L |
| Evidencia en código y archivos afectados | [RELEASE_PLAN.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/RELEASE_PLAN.md), [PRODUCTION_CHECKLIST.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/PRODUCTION_CHECKLIST.md) |
| Criterios de aceptación | Backup automático y restauración independiente preservan reservas y grupos dentro de objetivos aprobados. |
| Casos de prueba | TC-10. Descripción y resultado en TEST_PLAN.md |


### VB-036 — Detectar y rastrear incidentes

| Campo | Definición |
| --- | --- |
| Épica | Operación |
| Actor | Responsable del piloto |
| Necesidad | Detectar y rastrear incidentes |
| Beneficio | Resolver fallos con evidencia |
| Estado actual | parcial |
| Prioridad | P0 |
| Dependencias | D-08 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [proxy.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/proxy.ts), [app/api/health/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/health/route.ts), [app/lib/auth.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/auth.ts) |
| Criterios de aceptación | Request ID y health existen. Centralizar registros redactados y comprobar una alarma con responsable. |
| Casos de prueba | TC-17;TC-11. Descripción y resultado en TEST_PLAN.md |


### VB-037 — Verificar cada cambio antes del release

| Campo | Definición |
| --- | --- |
| Épica | Calidad |
| Actor | Equipo |
| Necesidad | Verificar cada cambio antes del release |
| Beneficio | Evitar regresiones y despliegues inseguros |
| Estado actual | parcial |
| Prioridad | P0 |
| Dependencias | VB-032;D-09 |
| Complejidad | M |
| Evidencia en código y archivos afectados | [.github/workflows/ci.yml](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/.github/workflows/ci.yml), [tests/isolation.test.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/isolation.test.ts), [tests/production-security.test.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/production-security.test.ts) |
| Criterios de aceptación | 22 pruebas locales pasan y workflow preparado. Falta ejecución remota, instalación limpia y E2E durable. |
| Casos de prueba | EV-01;EV-02;EV-03;EV-04;TC-16. Descripción y resultado en TEST_PLAN.md |


### VB-038 — Solicitar ayuda del piloto

| Campo | Definición |
| --- | --- |
| Épica | Soporte |
| Actor | Cliente y dueño |
| Necesidad | Solicitar ayuda del piloto |
| Beneficio | Resolver cancelaciones y problemas de cuenta |
| Estado actual | pendiente |
| Prioridad | P0 |
| Dependencias | Responsable, canal y condiciones aprobados |
| Complejidad | M |
| Evidencia en código y archivos afectados | [RELEASE_PLAN.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/RELEASE_PLAN.md), [USER_ROLES_PERMISSIONS.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/USER_ROLES_PERMISSIONS.md) |
| Criterios de aceptación | Publicar contacto y procedimiento. Identidad y autorización verificadas sin otorgar acceso global a notas. |
| Casos de prueba | TC-11;TC-14;TC-15. Descripción y resultado en TEST_PLAN.md |


### VB-039 — Entender cómo se tratan mis datos

| Campo | Definición |
| --- | --- |
| Épica | Privacidad |
| Actor | Usuario |
| Necesidad | Entender cómo se tratan mis datos |
| Beneficio | Decidir con información antes de reservar |
| Estado actual | pendiente |
| Prioridad | P0 |
| Dependencias | D-06;D-08;revisión aplicable |
| Complejidad | M |
| Evidencia en código y archivos afectados | [BUSINESS_RULES.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/BUSINESS_RULES.md), [app/services/[id]/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/services/[id]/page.tsx) |
| Criterios de aceptación | Textos aprobados, política de notas y retención y vínculo visible. Distinguir baja lógica de eliminación. |
| Casos de prueba | TC-17;TC-05. Descripción y resultado en TEST_PLAN.md |


### VB-040 — Gestionar incidencias con permisos mínimos

| Campo | Definición |
| --- | --- |
| Épica | Plataforma |
| Actor | Operación autorizada |
| Necesidad | Gestionar incidencias con permisos mínimos |
| Beneficio | Asistir sin acceso indiscriminado |
| Estado actual | pendiente |
| Prioridad | P2 |
| Dependencias | D-07 antes de implementar |
| Complejidad | XL |
| Evidencia en código y archivos afectados | [USER_ROLES_PERMISSIONS.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/USER_ROLES_PERMISSIONS.md), [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma) |
| Criterios de aceptación | Capacidades acotadas, acceso temporal, mínimo dato y auditoría de actor. Sin roles globales hasta aprobación. |
| Casos de prueba | TC-05;pruebas nuevas tras aprobar diseño. Descripción y resultado en TEST_PLAN.md |


### VB-041 — Consultar una agenda y directorio rápidos

| Campo | Definición |
| --- | --- |
| Épica | Rendimiento |
| Actor | Usuario |
| Necesidad | Consultar una agenda y directorio rápidos |
| Beneficio | Reservar con una experiencia estable |
| Estado actual | parcial |
| Prioridad | P1 |
| Dependencias | VB-034;objetivos de tráfico |
| Complejidad | L |
| Evidencia en código y archivos afectados | [app/explore/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/explore/page.tsx), [app/dashboard/page.tsx](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/dashboard/page.tsx), [app/lib/booking.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts), [app/lib/db.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/db.ts) |
| Criterios de aceptación | Paginación, conteos exactos, pool y locks medidos con datos representativos y objetivos aprobados. |
| Casos de prueba | TC-18. Descripción y resultado en TEST_PLAN.md |


### VB-042 — Incorporar equipos, planes y pagos

| Campo | Definición |
| --- | --- |
| Épica | Expansión |
| Actor | Negocio |
| Necesidad | Incorporar equipos, planes y pagos |
| Beneficio | Ampliar el producto según demanda |
| Estado actual | pendiente |
| Prioridad | P3 |
| Dependencias | Validación comercial;D-06;D-07;aprobación de coste |
| Complejidad | XL |
| Evidencia en código y archivos afectados | [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), [USER_ROLES_PERMISSIONS.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/USER_ROLES_PERMISSIONS.md) |
| Criterios de aceptación | Definir historias específicas antes de desarrollo. Separar empleados, cobros y permisos con pruebas propias. |
| Casos de prueba | Pendiente de descomposición y aprobación comercial. Descripción y resultado en TEST_PLAN.md |

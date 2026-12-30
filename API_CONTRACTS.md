# Contratos backend para frontend — Virtual Buddy

Referencia: 30 de noviembre de 2026. Las secciones de contrato efectivo describen el código actual; la sección final identifica propuestas futuras por separado. Base: `/api/v1`. Las incorporaciones de este sprint son `capacity` en slots, `flexibleSlotId` en citas y su filtro, validación común y respuestas de límites. No se modificaron componentes visuales.

## Transporte, sesión y errores

Usar `app/lib/api/client.ts` (`apiGet`, `apiPost`, `apiPut`, etc.). Comprobar `result.ok` y mostrar `result.message`. No convertir errores en listas vacías. La cookie `token` es httpOnly, SameSite=Lax, Secure en producción y dura una hora. No se devuelve un token para guardarlo en localStorage. La misma cuenta puede gestionar negocios y reservar citas personales.

Respuesta habitual:

```json
{"code":"Success","message":"Operación completada.","data":{}}
```

`POST /auth/register` exige además `privacyVersion` y `termsVersion`, iguales a `legalVersions` en `app/lib/legal.ts`. Si falta una o es de otra versión, responde 400 y no crea la cuenta. Ambas aceptaciones se guardan en `legal_acceptances` en la misma escritura que el usuario. Requiere `prisma/proposals/0004_legal-acceptances.sql` antes de desplegar.

`GET /auth/me` agrega `sessionSeconds`: segundos que le quedan a la sesión, para que el marco de la app salga al login justo al vencer. No cambia la duración (1 hora desde el ingreso) ni autoriza nada.

`GET /auth/me` agrega `legalPending`: los textos vigentes (`privacy`, `terms`) que la cuenta no ha aceptado. `POST /auth/legal` recibe las mismas dos versiones, las guarda solo para la sesión y es idempotente (401 sin sesión, 400 con otra versión). La pantalla de aceptación es del frontend: las demás rutas no rechazan a una cuenta pendiente. Sin la tabla, `/auth/me` y el registro fallan.

Excepciones heredadas conservadas: registro devuelve `{user}` (201), `/auth/me` devuelve el usuario directamente (200) o `{error}` (401), logout devuelve `{message}` (200). El cliente compartido ya admite estas formas. Los errores del límite común sí usan ApiResponse en todas estas rutas. `GET /api/health` queda fuera de `/v1` y del limitador de handlers.

| HTTP | Significado y acción de frontend |
| --- | --- |
| 400 | JSON, tipo, ID, fecha, ordenación, rango o campo inválido; mostrar message y conservar formulario |
| 401 | Falta sesión o credenciales incorrectas; solicitar ingreso |
| 403 | Acción prohibida: cuenta ajena, cliente bloqueado u origen de escritura rechazado |
| 404 | Recurso inexistente, desactivado o ajeno; no permite distinguir esos casos |
| 409 | Horario ocupado, grupo lleno, duplicado, solapamiento o cambio incompatible con reservas; recargar disponibilidad |
| 413 | JSON supera 65.536 bytes; reducir la solicitud |
| 429 | Demasiados intentos; respetar Retry-After (segundos), no reintentar en bucle |
| 500 | Error inesperado; mostrar mensaje genérico y conservar x-request-id para soporte |
| 503 | Base/protección compartida temporalmente no disponible; permitir reintento posterior |

Cada handler v1 añade `x-request-id`. En HTTP el proxy genera su propio identificador. Los errores capturados por `apiEndpoint` no devuelven mensajes internos de Prisma. Los códigos de error heredados de validación pueden ser `MissingField`, `InvalidSorting`, etc.; no depender solo de un código textual.

Escrituras JSON: `Content-Type: application/json`, objeto raíz, no null ni array. Campos desconocidos no se guardan automáticamente: cada handler conserva su selección explícita. La capa común admite cabecera ausente por compatibilidad; rechaza un Content-Type presente distinto de JSON. Logout no requiere body. Las escrituras desde otro Origin o desde Origin null reciben 403 en `proxy.ts`; clientes sin Origin siguen el contrato existente.

IDs: números JSON enteros positivos, hasta 2.147.483.647; en path/query, dígitos. No enviar IDs numéricos como strings en el body. Booleanos JSON reales; query usa `true`/`false` según parser. No enviar un campo opcional como null salvo que su contrato lo admita (por ejemplo cantonCode o venueId). Límites comunes: name/last_name 100, email 254, password 100, phone 50, description 1000, reason 500, picture 2048 caracteres; un handler puede imponer límites más estrictos. Duración 1–480 minutos. Cost y quantity heredados: enteros no negativos, no se incorpora moneda ni cobro.

Colecciones paginadas: page desde 1; limit 1–100 (por defecto 10); offset máximo 1.000.000. `pagination` contiene page, limit, totalPages, totalItems, itemsOnPage, hasPreviousPage, hasNextPage. Seguir hasNextPage: no asumir que diez filas representan todos los datos. `excludedId` puede repetirse; no es una lista separada por comas. sortBy solo admite la lista de cada ruta.

## Publicación y aislamiento

| Ruta | Acceso y contrato |
| --- | --- |
| GET /directory | Público; negocios y dueños activos, catálogos y servicios activos; búsqueda y provincia/cantón; proyección sin datos privados de cuenta |
| GET /business/[businessId] | Detalle público con la misma condición de publicación. Incluye `whatsapp` (dígitos internacionales sin + o null); el directorio no lo expone |
| GET /service | Público por defecto; solo servicios de catálogo, negocio y dueño activos; la clave heredada de la lista es **data.catalogs**, aunque contiene servicios |
| GET /service/[serviceId] | Detalle publicado; expansions privadas sujetas a sesión/propiedad |
| PUT /service/[serviceId] | Dueño: `durationMinutes` obligatorio; `name` (1 a 100) y precio opcionales |
| DELETE /service/[serviceId] | Dueño: lo desactiva y conserva el historial; 409 si tiene citas próximas confirmadas o pendientes |
| GET /service/[serviceId]/slots | Disponibilidad pública efectiva, no el horario interno bruto |
| GET /business y /catalog | Privados, solo negocios/catálogos del dueño autenticado |
| /availability y /workingHours | Horarios internos; acceso del dueño, no del directorio público |
| /inventory y /item | Privados, sujetos a negocio activo del dueño; sin pantalla nueva en este sprint |
| /user y /profile | Solo usuario autenticado; no hay rol de administrador global |
| /notification | GET según participación en la cita, con filtros scope, businessId, kind, unread, archived, search y summary. PATCH guarda leído/archivado solo de la persona de la sesión: `{ids, read?, archived?}` o `{all:true, upToId, read:true}`; responde `{ids, unread}`. No crea ni edita avisos o citas |

Desactivar dueño, negocio, catálogo o servicio retira su servicio público y sus slots. `state=false` no permite enumerar servicios privados públicamente. Se filtran relaciones activas en expansiones de catálogos, inventarios y perfiles. Inventory/item conservan default heredado state=false en colección: para activos enviar state=true. Catálogos ahora tienen default activo. Historial de citas personales y del dueño se conserva aunque se desactive su servicio: no se puede borrar el acceso a reservas previas por ocultar el catálogo.

Los endpoints de escritura verifican también el destino de una asociación, no solo el registro a editar. Un ID ajeno devuelve 404; apuntar a otra cuenta en rutas personales devuelve 403. ownerId significa ID de usuario dueño, nunca ID de negocio. La cuenta dueña sigue siendo cliente en Mis citas.

## Reserva y calendario

`GET /service/{id}/slots` devuelve `data.service`, `data.starts` (compatibilidad) y `data.slots`. `data.service` incluye `businessId`, `coverColor` y `logoVersion` del negocio, ambos ya públicos en el directorio, para identificarlo en la reserva. Tipo de cada slot:

```ts
{
  id: number | null;             // FlexibleSlot; null para horario heredado
  startsAt: string;              // ISO instantáneo
  endsAt: string;
  durationMinutes: number;
  mode: "INTERVALS" | "EXACT" | "GROUP" | null;
  capacity: number;              // NUEVO, capacidad total
  remaining: number;             // plazas restantes al momento de consultar
  venue: {id: number; name: string; address: string | null;
          information: string | null} | null;
}
```

No reconstruir horarios en frontend. Copiar el startsAt devuelto en dueDate y, cuando id no sea null, enviarlo como slotId. No confundir el slotId de escritura con flexibleSlotId de lectura.

```ts
POST /appointment
{serviceId: number, dueDate: string, slotId?: number,
 venueId?: number | null, description?: string}
```

201 devuelve `data.appointment` y `data.email`. La confirmación se guarda antes del envío de correo. El resultado de correo no equivale al estado de reserva: `unconfigured` en desarrollo no deja la cita pendiente. El servidor vuelve a consultar disponibilidad bajo el lock existente del dueño. Un 409 requiere refrescar slots; el resultado de una consulta previa no garantiza el cupo.

Personal: `GET /appointment?mine=true&business=true&state=true`. Siempre restringido al cliente de la sesión, aunque sea dueño. Agenda empresarial: `GET /appointment?ownerId=<session.id>&businessId=<id>&business=true&state=true&dueDateFrom=<ISO>&dueDateTo=<ISO>`. El fin del rango es exclusivo. La agenda del dueño incluye descripción y contacto del cliente; mine incluye las notas propias. Los demás permisos no dan acceso al contacto de otros clientes.

Citas incluyen dueDate, endsAt, status, venue y ahora flexibleSlotId (null si heredada). `GET /appointment/{id}` incorpora endsAt, flexibleSlotId y venue. Estados existentes: confirmed/pending/cancelled/rejected; pending es histórico y consume cupo junto con confirmed. Las nuevas reservas se confirman automáticamente. `DELETE /appointment/{id}` cancela como dueño o como cliente de la propia cita. El cliente puede hacerlo antes de la hora de inicio (409 después o si fue rechazada, 404 si es ajena); repetirlo responde 200 sin otro aviso, y recibe solo id, status y dueDate. Una cancelación nueva, del dueño o del cliente, agrega `data.email` (accepted, unconfigured o failed) para el correo a ambas partes, enviado después de guardar; una repetida no lo incluye ni reenvía. `PUT` mantiene el cambio de estado/horario exclusivo del dueño (404 para el cliente).

Fechas y horas: calendario en America/Costa_Rica. Horarios semanales y fechas se expresan en hora local (`YYYY-MM-DD`, `HH:mm`); dueDate, startsAt/endsAt y bloqueos son instantes ISO con Z u offset explícito. Usar `app/lib/calendar.ts`; no aplicar la zona del navegador a horarios locales.

## Sesiones grupales y participantes

Cada configuración GROUP corresponde a **una fecha, una hora y un slot**. Desde 2026-12-29, POST acepta varias fechas (máximo 62) y crea una configuración independiente por fecha, cada una con sus propios cupos; si una fecha se cruza, responde 409 y no guarda ninguna. PUT sigue exigiendo exactamente una. Cada sesión va con duración 1–480 y capacidad entera positiva. No se incorpora lista independiente de invitados, compra múltiple de plazas, lista de espera ni asistencia.

```ts
POST /business-schedule?businessId=<id>
{serviceId, venueId, dates: ["YYYY-MM-DD"], mode: "GROUP",
 hours: [{start: "HH:mm"}], durationMinutes: 60, capacity: 2,
 replacesWeekly: false}
```

Cada cita activa confirmed o pending ocupa una plaza. La misma cuenta no puede reservar dos veces el mismo slot. Cancelled/rejected liberan plazas. El grupo lleno desaparece de los slots públicos. Capacidad y concurrencia se comprueban en servidor dentro de la transacción existente, compartida entre negocios del mismo dueño.

Participantes para el dueño:

```
GET /appointment?ownerId=<session.id>&businessId=<id>&flexibleSlotId=<slot.id>&state=true&limit=100
```

Respuesta: `data.appointments`, paginación y `user` con name, last_name, email, phone cuando corresponde a la agenda del dueño. Seguir paginación. Filtrar status confirmed/pending en frontend si se muestran solo plazas ocupadas: state=true también puede incluir citas canceladas. Para consultar un solo estado se puede usar status. Una cuenta ajena sigue viendo exclusivamente sus citas autorizadas; el filtro no amplía permisos. No enviar el listado de participantes al cliente público. En el planner privado, `slots[].appointments` solo contiene estados para contar ocupación.

Metadatos de sesión (VB-124, aditivo, 2026-12-09). Cada cita de `GET /appointment` y `GET /appointment/{id}` incluye `session`, calculado solo sobre citas que la sesión ya puede ver:

```ts
session: null | {
  id: number;          // FlexibleSlot.id; se conserva aunque el servicio se retire
  mode: "INTERVALS" | "EXACT" | "GROUP";
  capacity: number;    // configuración guardada, no inferida
  occupied: number;    // citas state=true con status confirmed o pending
  remaining: number;   // max(0, capacity - occupied); no garantiza que se pueda reservar
  startsAt: string;    // ISO
  endsAt: string;
}
```

`null` cuando la cita no tiene `flexibleSlotId` (turno semanal o heredado). Un grupo lleno sigue devolviendo su sesión al cliente que tiene plaza. No incluye nombres, contactos ni notas de otros participantes; el dueño los sigue obteniendo con la consulta de participantes anterior. Dos consultas por página, sin N+1. Para reservar se siguen usando los slots públicos.

## Disponibilidad y edición del negocio

| Ruta | Contrato existente |
| --- | --- |
| GET /business-schedule?businessId&from&to | Rango por fecha de hasta 62 días, fin exclusivo; data.entries, venues, weekly, dated, blocks |
| POST /business-schedule?businessId | Configuraciones INTERVALS, EXACT o GROUP; fechas (máximo 62), hours (máximo 1440), servicio y lugar activos del negocio |
| POST /business-schedule?businessId (abierta) | Con `serviceId: null` (todos los servicios activos) o `venueId: null` (sin lugar), solo INTERVALS. Crea ventanas `availability` por servicio, visibles en `data.dated` con `venueId` y `replacesWeekly`; repetir las mismas horas no las duplica. Omitir el campo sigue siendo 400. Requiere `prisma/proposals/0009_open-availability.sql` antes de desplegar |
| DELETE /business-schedule?businessId&openingId | Retira a la vez las filas de esa apertura en todos los servicios; conserva las reservas |
| PUT /business-schedule?businessId | Añade id de configuración y exactamente una fecha; 409 si tiene reservas activas |
| DELETE /business-schedule?businessId&id | Baja lógica; 409 si tiene reservas activas |
| POST/PUT /business-schedule/venues?businessId | Lugar del mismo negocio; cambios incompatibles con próximas reservas se rechazan |
| DELETE /business-schedule/weekly?businessId | Quita todo el horario habitual del negocio, también las horas antiguas por servicio (borrado lógico). Conserva fechas agregadas, bloqueos y citas. 404 si no hay ninguno |
| PUT /business-schedule/weekly?businessId | venueId (o `null`: sin lugar definido), serviceIds (hasta 100, o `null`: todos los servicios activos), days (hasta 7), cada día con weekDay y uno o dos intervalos start/end; sustituye horario habitual gestionado (`managed`). Con `serviceIds: null` basta que las horas alcancen para el servicio más corto |
| /schedule-block | Bloqueos por negocio; prevalecen sobre disponibilidad, sin borrar reservas. POST acepta `reason` opcional (hasta 100 caracteres), privado del negocio: nunca va en respuestas públicas. POST con `blocks: [{startsAt, endsAt}]` (hasta 400) guarda una selección en una sola transacción: une solapamientos y omite lo ya bloqueado; con citas activas dentro responde 409 salvo `keepReservations: true`, y nunca las cancela; `dryRun: true` solo devuelve `reservations` y `firstReservations`. DELETE acepta `id` o `ids` separados por coma |
| PATCH /business/[id] | Ubicación `cantonCode` contacto público `whatsapp` (null lo retira) o portada pública `coverColor`, `coverArt` (claves de `app/lib/business-cover.ts` o null) y `tagline` (hasta 80 caracteres; vacío lo retira); solo cambia los campos enviados. Requiere `prisma/proposals/0005_business-whatsapp.sql` y `0007_business-cover.sql` antes de desplegar; no equivale a edición completa de identidad comercial |
| GET, POST, DELETE /calendar-feed | Enlace privado de calendario de la sesión. GET devuelve `active`; POST (201) devuelve `path` una sola vez y anula el anterior; DELETE lo desactiva. Requiere `prisma/proposals/0006_calendar-feeds.sql` |
| GET /calendar-feed/[token] | Público: el enlace es la credencial. `text/calendar` con las reservas personales activas y las de los negocios que la cuenta puede gestionar en ese momento (desde 90 días atrás, máximo 1000 de cada tipo): servicio, negocio, horario y estado, más el nombre del cliente en las del negocio. Una sesión grupal es un solo evento con su número de reservas, sin nombres. Sin notas ni contactos. 404 si no existe o se desactivó |
| /business/[id]/clients y /moderation | Gestión de clientes relacionados y bloqueo por negocio; no bloqueo global de cuentas |

INTERVALS usa hours [{start,end}], EXACT usa [{start}]. ReplacesWeekly sustituye recurrencia del negocio ese día; otras aperturas y configuraciones siguen aplicando según el motor. No editar configuraciones reservadas para alterar capacidad: responder al 409 y resolver las reservas explícitamente.

Perfil: `PUT /user/{session.id}` con name, last_name y phone; picture HTTP(S) en POST /profile (vacío restaura iniciales). No se implementa el cambio verificado de email.

Recuperación (VB-28): `POST /auth/forgot-password` `{email}` responde 200 con `data.email`: `unconfigured` si falta el servicio de correo o `requested` en cualquier otro caso, exista o no la cuenta; límite de 5 por correo y hora (429). El correo lleva `/reset-password#<token>`, válido 30 minutos y una sola vez. `POST /auth/reset-password` `{token, password}` responde 200 o 400 y no inicia sesión. Las sesiones ya abiertas siguen hasta vencer (máximo 1 hora).

## Límites y coordinación con frontend

| Política | Límite | Identidad |
| --- | --- | --- |
| Login | 30 / 15 min | Red confiable o presupuesto anónimo compartido |
| Login por correo y red | 10 fallos / 15 min | Correo normalizado + red confiable; un ingreso correcto devuelve su intento |
| Login por correo, todas las redes | 100 fallos / 15 min | Correo normalizado; freno a intentos repartidos |
| Registro | 10 / hora | Red |
| Slots públicos | 60 / min | Cuenta autenticada o red |
| POST de reserva | 60 / hora | Cuenta autenticada o red |
| Otras escrituras | 120 / 5 min | Cuenta o red |
| Otras lecturas | 300 / 5 min | Cuenta o red |

Ventana fija; se cuentan intentos, incluidos errores (los dos límites de login por correo solo conservan los fallidos). Las direcciones IPv6 se agrupan por /64. `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` describen el presupuesto evaluado; Reset es segundos restantes, no Unix time. En login un rechazo por correo devuelve ese presupuesto. 429 incluye Retry-After y data.retryAfterSeconds. El helper frontend actual muestra message/status; una cuenta regresiva visual que use cabeceras requiere coordinación futura, no es parte de este sprint.

PostgreSQL compartido garantiza coherencia entre instancias; no hay contador local de proceso. Si falla el almacenamiento, se devuelve 503 y se detiene el handler. Sin proxy configurado los anónimos comparten presupuesto conservador: configurar el proxy antes de un piloto real. El comportamiento no constituye protección DDoS ni sustituye límites del proveedor.

Configuración y operación: ver BACKEND_SPRINT.md. Fuente para cabeceras de Vercel: [documentación oficial](https://vercel.com/docs/headers/request-headers). El modo custom exige que el proxy borre y sustituya la cabecera de IP y que no exista acceso directo al origen.

## Coordinación del backlog Jira — propuestas, sin cambios de API

2026-11-30, fase B. El contrato efectivo anterior no se modifica por este plan. HU/TECH/QA son identificadores lógicos; [JIRA_MAPPING.md](JIRA_MAPPING.md) enlaza claves reales. Contrato nuevo debe acordarse FE/BE antes de implementación y acompañarse de tests de autorización/validación.

| Entrada / coordinación | Ya disponible | Brecha o contrato por acordar |
| --- | --- | --- |
| HU-021/022, VB-19 | Configuración GROUP con capacidad, slots con capacity/remaining y reserva bajo lock | Revisar evidencia existente, no otra entidad de invitados ni motor paralelo |
| HU-023, VB-20 y VB-25 | Agenda owner combina business-schedule y citas para evento único, capacidad y participantes | Metadatos mínimos de grupo en cita personal/histórica; ver SOLICITUD_BACKEND_FE_GRUPOS.md. No consultar horario privado de otro owner desde Mis citas ni exponer otros participantes. Verificar forma final antes de cambiar payload |
| HU-007/010 | Business PATCH cantonCode y filtro público activo | Identidad editable y publicación/reactivación no tienen contrato completo; definir campos admitidos, permisos y efecto en reservas |
| HU-012/013/014 | Service PUT duración; catálogo con baja lógica | Nombre/precio/moneda/archivo/reactivación necesitan coordinación y posible esquema aditivo; no enviar campos como si ya se guardaran |
| HU-009 | Venue con name/address/information y protección de reservas | Modalidad virtual y enlace privado requieren visibilidad y persistencia acordadas |
| HU-019 | POST appointment reserva para sesión actual | Creación manual para otro cliente requiere permiso owner específico y cliente verificable; no aceptar userId libre |
| HU-025/026 | Configuración con reservas rechaza edición/baja; DELETE cita es individual owner | Cambio de capacidad con reservas y cancelación de grupo necesitan reglas y transacción acordadas |
| HU-003/004 | Login/register/me/logout | Recuperación implementada sin envío real comprobado; verificación de correo ausente |
| HU-034/035 | Cancelación y reprogramación del dueño | Cancelación del cliente implementada con DELETE hasta la hora de inicio. Reprogramación del cliente pendiente |
| HU-037/038 | Resultado email tras commit; notificaciones internas de cambios | Entrega real y reintentos durables; correo de cancelación con un intento inmediato y un reintento, sin cola durable; correo de reprogramación ausente. Separar enviado/aceptado/entregado/confirmado |
| HU-040 | GET notification paginado y lectura por participación | PATCH con estado por persona en notification_states (SQL 0011) y contador `unread`. Los avisos los sigue creando solo el servidor |
| HU-052/TECH-015 | Colecciones paginadas y resumen limitado | Endpoint/agregado por rango completo para métricas, sin usar primeras cien filas como total |

Criterio común de coordinación: BE entrega ejemplo de request/response real, autenticación, campos obligatorios/opcionales, límites, paginación, semántica de fechas, errores 400/401/403/404/409/429/503 y pruebas. FE confirma integración por api client, carga/error/vacío/éxito y manejo de conflicto. La documentación de una propuesta no afirma que el endpoint exista. Mantener compatibilidad con consumers existentes y registrar cambios en el ticket/PR.


## Trazabilidad posterior a organización Jira

2026-11-30: backlog aprobado y aplicado. Las claves reales HU/TECH/QA están en JIRA_MAPPING.md; responsables confirmados Lizbeth FE/PO y German Alonso (alonso montero) BE. Esta actividad no cambió reglas de negocio, endpoints ni esquema. Las propuestas técnicas/comerciales de este documento siguen requiriendo su decisión e implementación en el ticket correspondiente.

## Extensión comercial local — 2026-12-15

Contratos discriminados en app/lib/commerce-types.ts; guía de operaciones, restricciones y períodos en docs/COMMERCIAL_SETUP.md. GET/POST /api/v1/commerce son de la sesión; GET/POST /api/v1/admin/commerce requieren grant SuperAdmin activo revalidado en transacción. GET /api/v1/owner/overview requiere businessId autorizado, from/to en fechas Costa Rica con fin exclusivo y rango máximo366días. Conteos reales en base, no tamaño de página; próximas5/hoy10/actividad5 declaradas. Admin listas50más totales, monedas separadas, metodología de MRR/ARR/caja explícita. La configuración semanal mantiene los contratos previos de business-schedule; mint indica configuración, no cupo libre.

## Clientes y estimaciones por moneda — VB-71, 2026-12-15

Extensión local autorizada por PO (estimación de confirmadas, varias monedas); revisar con German antes de publicar. `GET /owner/overview` añade `metrics.clients.{today,week,month}`, `metrics.windows` con fechasCostaRica y finexclusivo, y `metrics.revenue.{today,month}` con `{totals:[{currency,amount:string}],bookings,missingPrices}`. Clientes: usuarios distintos de confirmadas/pending; dinero: solo confirmadas, snapshot de precio por fecha de cita, no creación. Totales sin conversión; mesescompletos/semanaslunes–domingo independientes del filtro anterior.

Service añade `priceAmount:string|null`, `currency:string|null`. POSTservice acepta pareja opcional; PUTservice/id conserva `durationMinutes` obligatorio y permite pareja opcional (omitir conserva, ambosnullborra,0gratuito). Validación en service-pricing.ts. BookingPOST ignora precio enviado y guarda tarifa del servicio dentro del bloqueo de calendario. No backfill; ni cancelar ni cambiar tarifa reescribe el importe guardado. Rescheduling conserva precio y mueve su período. Slots públicos devuelven también la tarifa actual del servicio para mostrarla antes de reservar. No supone cobro ni marca atención.

SQL aditivo: prisma/proposals/0003_service-pricing.sql; db:generate tras esquema y reinicio del servidor. Ensayado solo en base localQA; entornos compartidos pendientes de revisión/autorización. Contratos y evidencia: docs/frontend/VB-71_CLIENTES_INGRESOS_2026-12-15.md.

## Motivo, reprogramación y próximo día — 2026-12-27

Ampliación local pedida por la PO; German debe revisarla antes de publicar. Sin cambio de esquema.

- `PUT /appointment/{id}` acepta `reason` opcional (texto, hasta 500). Al cancelar o mover (`dueDate` + `slotId`), el motivo va en la notificación y en el correo de ambas partes. Mover crea el aviso «Cita reprogramada» con el horario anterior y el nuevo, y la respuesta añade `email`.
- `GET /owner/overview` añade `nextDay`: `{date,total,appointments}` del primer día posterior a hoy con citas confirmadas o pendientes (hasta 10), o `null`. `todayAppointments` devuelve ahora hasta 100.
- `GET /appointment` y `GET /appointment/{id}` añaden `priceAmount` (texto) y `currency`: el precio acordado al reservar, o `null` en citas sin precio guardado. No cambia quién puede ver cada cita.

## Indicadores para decidir — 2026-12-29

Ampliación local pedida por la PO; German debe revisarla antes de publicar. Sin cambio de esquema.

`GET /owner/insights?businessId&from&to` (mismos permisos, fechas y límite de 366 días que `/owner/overview`, fin exclusivo):

- `freeTime`: minutos reservables por día en los próximos 7 días, hoy incluido. Usa el mismo cálculo que la oferta pública; una hora ofrecida por varios servicios cuenta una vez y una sesión grupal con alguien no cuenta.
- `awayClients`: `{total,rows}` (hasta 5) con cita confirmada pasada, ninguna desde hace más de 60 días y ninguna próxima. Excluye al dueño, cuentas cerradas y bloqueados. Sin correo ni teléfono.
- `cancellations`: canceladas o rechazadas del período, porcentaje y el mismo número de días inmediatamente anterior.
- `services`: por moneda, los 5 servicios con mayor suma del precio guardado en citas confirmadas del período.

`freeTime` y `awayClients` no dependen de `from`/`to`. `freeTime` consulta cada servicio activo en secuencia: medir con negocios de muchos servicios antes de publicar.

## Recordatorios por WhatsApp — 2026-12-29

Construidos y apagados; German debe revisarlos. SQL aditivo `prisma/proposals/0008_whatsapp-reminders.sql`, necesario antes de desplegar. Guía: docs/RECORDATORIOS_WHATSAPP.md.

- `GET /reminders` (sesión): `{available, active, phone}`. `available` es falso con la función apagada.
- `PUT /reminders` `{active: boolean}`: 400 sin teléfono válido, 409 al activar con la función apagada. Desactivar siempre funciona.
- `GET /reminders/send`: solo para el programador, con `Authorization: Bearer CRON_SECRET`; sin secreto configurado responde 401. Devuelve `{enabled, sent, failed, overLimit, stopped}`.

## Inicio personalizable (2026-12-29, por revisar con German)

Requiere `prisma/proposals/0010_dashboard.sql` antes de desplegar (aditivo) y `npm run db:generate`.

- `GET/PUT/DELETE /business/[id]/image/[kind]`, `kind` = `logo` o `banner`. PUT recibe el archivo binario, no JSON: JPG, PNG o WebP comprobado por contenido, hasta 1 MB (logo) o 2 MB (banner) ya optimizado; responde `{version}`. DELETE vacía la imagen guardada. Solo quien administra el negocio escribe; ajeno responde 404.
- El logo es público mientras el negocio lo sea; el banner solo lo lee quien administra. Con `?v=<versión vigente>` la respuesta se guarda en caché para siempre: la dirección cambia con cada imagen. Tiene su propio límite de solicitudes (`image`).
- `logoVersion` (o null) viaja en directorio, detalle público, turnos y `GET /business`. `bannerVersion`, `bannerStyle`, `bannerX`, `bannerY` y `bannerZoom` solo en `GET /business`.
- `PATCH /business/[id]` acepta también `bannerStyle` (clave de `bannerStyles`), `bannerX`/`bannerY` (0 a 100) y `bannerZoom` (100 a 300), enteros o null.
- `GET/PUT /owner/dashboard?businessId`: diseño personal (`layout`, `accent`, `widgets`, `actions`) de la persona de la sesión en ese negocio. PUT rechaza con 400 cualquier valor fuera de `app/lib/dashboard-layout.ts`.
- `GET /owner/overview` añade `counts.pending`, `previous` (citas de ayer; clientes e ingresos del mes calendario anterior) y `attention` (`withoutHours`: servicios sin horario; `blocked`: citas futuras dentro de un bloqueo).

## Citas creadas por el negocio (2026-12-29, por revisar con German)

Requiere `prisma/proposals/0012_owner-appointments.sql` (aditivo) junto con este código, `npm run db:generate` y `npm run db:constraints`. La versión anterior del código no admite citas sin `userId`.

- `POST /business/[id]/appointments` (dueño): `{serviceId, dueDate, slotId?, venueId?, client, source?, internalNote?, notify?=true}`. `client` es `{type:"account", userId}` (solo clientes conocidos), `{type:"account", email}` (correo completo), `{type:"external", id}` o `{type:"external", name, phone?, email?}`. `source`: `VIRTUAL_BUDDY`, `WHATSAPP`, `PHONE`, `INSTAGRAM`, `FACEBOOK`, `IN_PERSON`, `OTHER`. Responde 201 `{appointment:{id,dueDate,endsAt,status,venue}, notified, email}`; 403 cliente bloqueado, 404 negocio, servicio o cliente ajeno, 409 horario ocupado. `notified` y `email` describen lo ocurrido, no lo pedido.
- `POST /business/[id]/client-lookup` (dueño) `{email}`: `{client: {name, email, blocked} | null}`. Solo coincidencia exacta y con la inicial del apellido; 30 búsquedas por hora entre este y el anterior.
- `GET /business/[id]/clients` añade `external: [{id,name,phone,email}]`.
- `GET /appointment`: `userId` y `user` pueden ser null; añade `externalClientId`, `externalClient` y el filtro `externalClientId`. Solo en la agenda del dueño: `origin`, `bookingSource`, `internalNote`, `createdBy`. El teléfono de una cuenta que nunca reservó por sí misma llega vacío.
- `GET /owner/overview` añade `sources: [{source|null, count}]`, por fecha de la cita; suma lo mismo que `counts.reservations`. En `GET /owner/insights`, los `id` de `awayClients` son texto (`account-5`, `external-3`).
- Aviso nuevo: tipo `scheduled` («Cita agendada por el negocio»).

## Apariencia de la cuenta (2026-12-29)

- `PUT /api/v1/appearance` con `{ theme: "light" | "dark" | "system" }`. Requiere sesión y cambia solo la cuenta de la sesión. 400 con otro valor, 401 sin sesión.
- `GET /api/v1/auth/me` agrega `theme`, null si la persona nunca eligió.
- Requiere `prisma/proposals/0013_user-theme.sql` (aditivo) y `npm run db:generate`.

## Idioma de la cuenta (2026-12-29)

- `PUT /api/v1/language` con `{ locale: "es" | "en" }`. Requiere sesión y cambia solo la cuenta de la sesión. 400 con otro valor, 401 sin sesión.
- `GET /api/v1/auth/me` agrega `locale`, null si la persona nunca eligió.
- Los correos de citas y de contraseña salen en el idioma de cada destinatario; con null, en español. Las respuestas de la API no cambian.
- Las respuestas de la API siguen en español; la pantalla traduce los mensajes conocidos (`error-messages.ts`).
- Requiere `prisma/proposals/0014_user-locale.sql` (aditivo) y `npm run db:generate`.

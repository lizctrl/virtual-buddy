# Roadmap de implementación de Virtual Buddy

**Sprint frontend posterior:** FE-01 a FE-05 y su evidencia se registran en [FRONTEND_SPRINT.md](FRONTEND_SPRINT.md). La agenda grupal del dueño está implementada; los metadatos de grupos personales/históricos requieren coordinación en [SOLICITUD_BACKEND_FE_GRUPOS.md](SOLICITUD_BACKEND_FE_GRUPOS.md). No se acredita conformidad completa de accesibilidad ni despliegue.

**Estado posterior:** el sprint backend implementó y verificó localmente el alcance de P0-01 a P0-04. Diagnóstico inicial, archivos, aceptación y resultados en [BACKEND_SPRINT.md](BACKEND_SPRINT.md); contratos en [API_CONTRACTS.md](API_CONTRACTS.md). Este roadmap conserva el plan original. CI remota, staging, migraciones generales e infraestructura de producción siguen pendientes.

La propietaria autorizó comenzar los cambios no destructivos y eligió un piloto acompañado. El avance de los bloques está en [RELEASE_PLAN.md](RELEASE_PLAN.md). El rate limiting con tabla PostgreSQL permanece pendiente por decisión expresa. El resto de decisiones se registra en [DECISION_LOG.md](DECISION_LOG.md).

Fecha de referencia · 30 de noviembre de 2026  
Base del plan · [AUDITORIA_APP.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/AUDITORIA_APP.md)  
Estado · Propuesta para aprobación. La fase de auditoría preservó el código fuente.

## 1. Objetivo de la primera entrega

Publicar un MVP de autoagendamiento para un profesional por cuenta. Debe permitir crear negocios y servicios, configurar horarios y lugares, reservar sesiones individuales y eventos grupales, consultar la agenda, gestionar incidencias y confirmar reservas por correo.

El lanzamiento requiere corregir los hallazgos que afectan seguridad, confiabilidad y operación. La interfaz y el motor existentes constituyen la base de implementación. Las decisiones de negocio de esta propuesta se deben confirmar antes de cambiar sus reglas.

### Prioridades y complejidad

| Nivel | Uso |
| --- | --- |
| P0 | Condición para publicar el piloto y aceptar datos reales |
| P1 | Primera versión estable y autoservicio abierto |
| P2 | Mejoras posteriores al lanzamiento |
| P3 | Capacidades futuras sujetas a validación comercial |

| Tamaño | Orientación de esfuerzo por tarea |
| --- | --- |
| S | Hasta un día de desarrollo y verificación |
| M | Entre uno y tres días |
| L | Entre tres y cinco días |
| XL | Más de cinco días o dependencia externa importante |

Son estimaciones de planificación. Se revisan tras aprobar el alcance y disponer de credenciales, proveedores y entorno de staging. El tiempo de DNS, revisión de remitente o contratación de infraestructura se estima por separado.

## 2. Secuencia propuesta

| Etapa | Tareas | Condición de salida |
| --- | --- | --- |
| A. Consolidar y corregir riesgos | P0-01, P0-02, P0-03, P0-04 | Versión revisable, acceso público coherente y endpoints endurecidos |
| B. Preparar infraestructura | P0-05 y P0-06 | Base de staging, migraciones, backups y despliegue repetible |
| C. Activar comunicación y operación | P0-07 y P0-08 | Correos comprobados, soporte y alertas operativas |
| D. Aprobar piloto | P0-09 | Recorridos completos en HTTPS y todos los criterios P0 acreditados |
| E. Abrir autoservicio estable | P1-01 a P1-09 | Cancelación, recuperación y confiabilidad de primera versión resueltas |
| F. Optimizar y ampliar | P2 y P3 | Mejoras guiadas por uso y métricas reales |

Las tareas B y C pueden prepararse mientras se corrigen riesgos, siempre que los cambios de esquema tengan una versión conocida. El cierre de cada gate debe registrar el commit y la evidencia de ejecución.

## 3. P0 — Bloqueantes para publicar

### P0-01. Consolidar una versión reproducible

**Problema.** El árbol auditado contiene cambios de código, esquema y archivos nuevos que todavía no forman parte de HEAD. Publicar solo el commit actual omitiría funcionalidades auditadas. Node y la generación de Prisma carecen de un contrato de despliegue explícito.

**Solución propuesta.** Revisar y consolidar los cambios existentes después de aprobación. Fijar runtime LTS compatible, comandos de instalación y generación de Prisma. Crear una instalación limpia con npm ci y verificar el build usado por el proveedor. Excluir seed de producción y registrar versión de lanzamiento.

**Archivos afectados.** [package.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package.json), [package-lock.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package-lock.json), [README.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/README.md), [prisma/schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), nuevos archivos de versión del runtime y del pipeline según el proveedor.

**Complejidad.** M.  
**Dependencias.** Aprobación del árbol actual y elección del runtime.

**Criterios de aceptación**

- Un checkout del commit de release reproduce el conjunto de funciones aprobado.
- npm ci, generación de Prisma, tipos, lint, pruebas y build pasan en un runner limpio.
- El runtime de staging y producción queda fijado.
- Ninguna credencial ni cuenta de prueba se introduce en la versión de producción.

### P0-02. Resolver alertas de dependencias

**Problema.** npm audit reportó siete dependencias afectadas en producción y veinte en el árbol completo. Next 16.3.3 tiene alertas críticas. La explotabilidad específica debe valorarse según las rutas y el runtime usados.

**Solución propuesta.** Actualizar Next y sus paquetes asociados a una versión corregida compatible. El registro consultado propuso Next 16.4.6. Revisar también sharp, source-map-js, cadena de Prisma, Vitest y tinypool. Analizar por separado las actualizaciones mayores propuestas para Prisma y Vitest y ensayar su compatibilidad. Repetir el audit en la fecha de implementación.

**Archivos afectados.** [package.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package.json), [package-lock.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package-lock.json), [vitest.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/vitest.config.ts), [next.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/next.config.ts), [tests/isolation.test.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/isolation.test.ts), configuración Prisma si la versión elegida lo requiere.

**Complejidad.** M–L.  
**Dependencias.** P0-01 para comprobar instalación limpia y compatibilidad.

**Criterios de aceptación**

- Existe un inventario actualizado de advisories y de sus precondiciones.
- Las alertas críticas o altas aplicables al runtime se corrigen.
- Las alertas de tooling tienen corrección o una evaluación de riesgo explícita y aprobada para CI.
- Agenda, cuotas, autorización, build e instalación limpia pasan después de cada actualización.
- El lockfile coincide con las versiones verificadas.

### P0-03. Unificar la publicación de datos y los permisos de lectura

**Problema.** Un servicio de un negocio y catálogo desactivados puede consultarse anónimamente por GET /service. Los endpoints antiguos de horarios tienen políticas diferentes de las páginas públicas nuevas.

**Solución propuesta.** Definir qué lecturas son públicas y cuáles son privadas del dueño. Reutilizar la proyección y la condición de negocio público para respuestas públicas. Aplicar scope de sesión y dueño a consultas privadas. Acotar las relaciones expandidas y excluir datos desactivados de respuestas públicas.

**Archivos afectados.** [public-business.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/public-business.ts), [service/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/service/route.ts), [service/[serviceId]/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/service/[serviceId]/route.ts), [availability](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/availability/route.ts), [detalle de availability](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/availability/[availabilityId]/route.ts), [workingHours](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/workingHours/route.ts), [detalle de workingHours](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/workingHours/[workingHoursId]/route.ts), [tests/isolation.test.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/isolation.test.ts).

**Complejidad.** M.  
**Dependencias.** Confirmar el contrato público de compatibilidad.

**Criterios de aceptación**

- Anónimos y cuentas ajenas reciben exclusivamente información publicada.
- Desactivar dueño, negocio, catálogo o servicio retira su contenido de todos los contratos públicos.
- Una consulta state=false no permite enumerar contenido privado.
- Las pruebas incluyen colección, detalle y expansiones de relaciones.
- El dueño puede gestionar los registros necesarios desde sus endpoints autorizados.

### P0-04. Endurecer entradas, errores y límites de uso

**Problema.** Entradas malformadas de registro y un campo de ordenación permitido producen 500. Varias rutas carecen de validación de tipos y límites. No se encontró rate limiting en código.

**Solución propuesta.** Adoptar una validación compartida con tipos, longitudes, IDs, enums y JSON inválido. Devolver ApiResponse consistente y tratar errores de Prisma sin exponer detalles. Corregir la lista de sortBy de notificaciones. Incorporar límites distribuidos para login, registro, reservas y consulta intensiva de slots. Validar Origin o el mecanismo equivalente elegido para escrituras y probar condiciones CSRF.

**Archivos afectados.** [auth/register](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/register/route.ts), [auth/login](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/login/route.ts), [notification](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/notification/route.ts), [api/client.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/api/client.ts), [api/responses.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/api/responses.ts), CRUD de catálogo, servicio, inventario e ítem, [appointment](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/route.ts), utilidades nuevas de validación y límites, [tests](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/isolation.test.ts).

**Complejidad.** L.  
**Dependencias.** P0-03 y decisión de almacenamiento o servicio para límites distribuidos.

**Criterios de aceptación**

- JSON inválido, null, tipos incorrectos, cadenas sobredimensionadas y sortBy desconocido devuelven 4xx.
- Entradas incorrectas no crean registros parciales.
- El cliente muestra el mensaje de validación del servidor.
- Al superar umbrales documentados se devuelve 429 con una política de reintento.
- Los límites funcionan entre dos instancias de la aplicación.
- Se documenta y verifica la política ante solicitudes de escritura de otro origen.
- Los errores internos se correlacionan por identificador sin registrar contraseñas, cookies ni tokens.

### P0-05. Preparar migraciones y base de producción

**Problema.** Hay sincronización por db:push y SQL adicional para correo, pero falta un historial de migraciones y una base de producción acreditada.

**Solución propuesta.** Crear una estrategia de baseline para el estado actual y migraciones versionadas futuras. Comprobar datos existentes y restricciones antes de aplicar cambios. Configurar PostgreSQL gestionado con TLS, usuario de privilegios necesarios, pooling compatible y límites de conexiones. Separar entornos. Utilizar los datos sintéticos exclusivamente en pruebas.

**Archivos afectados.** [schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), nueva carpeta prisma/migrations, [SQL de correo](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/sql/users-email-lowercase.sql), [db.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/db.ts), [package.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package.json), configuración de despliegue y [README](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/README.md).

**Complejidad.** L.  
**Dependencias.** P0-01, proveedor de base y credenciales por entorno.

**Criterios de aceptación**

- Una base vacía recibe esquema y CHECK de correo por un proceso versionado.
- Una copia representativa de la base actual se actualiza preservando filas y relaciones.
- Se verifican duplicados antes de normalizar correos.
- El despliegue registra qué migraciones se aplicaron.
- Aplicación y cambios de esquema tienen credenciales y responsabilidades definidas.
- La concurrencia de reservas funciona con el mecanismo de conexión desplegado.

### P0-06. Acreditar backup y recuperación

**Problema.** No se pudo acreditar una política de backup ni una restauración. Una base accesible no verifica recuperación operativa.

**Solución propuesta.** Configurar backups automáticos y, cuando el proveedor lo permita, recuperación a un punto en el tiempo. Definir RPO, RTO, retención, acceso y responsable. Ensayar restauración a una base separada y comprobar usuarios, reservas y lugares.

**Archivos afectados.** Documentación operativa nueva, configuración externa del proveedor, pipeline o scripts de backup si el servicio elegido los requiere. Relación con [schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma) y el procedimiento de migración.

**Complejidad.** M, con dependencia externa.  
**Dependencias.** P0-05 y acceso al proveedor.

**Criterios de aceptación**

- RPO y RTO están aprobados para el piloto.
- Hay evidencia de backup automático y una alarma de fallo.
- Se restaura una copia independiente y se verifica integridad de una reserva individual y un grupo.
- Se registra el tiempo real de recuperación.
- La recuperación se ensaya sin reemplazar una base en uso.

### P0-07. Configurar y verificar confirmaciones de correo

**Problema.** La integración existe, pero faltan las variables locales y la entrega a ambas partes está NV. La promesa central incluye confirmación por correo.

**Solución propuesta.** Configurar Resend y un remitente verificado, variables por entorno y prueba con buzones autorizados. Diferenciar reserva confirmada, solicitud aceptada por Resend y entrega efectiva. Identificar fallos para poder recuperarlos durante el piloto.

**Archivos afectados.** [booking-email.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking-email.ts), [appointment/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/route.ts), [página de reserva](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/services/[id]/page.tsx), configuración externa de DNS y variables, documentación de operación.

**Complejidad.** M.  
**Dependencias.** Dominio, cuenta de correo, P0-05 y staging.

**Criterios de aceptación**

- Se recibe una confirmación real en cliente y dueño, incluidos fecha, hora, servicio y lugar.
- El remitente está verificado y sus registros DNS comprobados.
- Un fallo de correo conserva la reserva y muestra su estado correcto.
- Existe una consulta operativa de envíos fallidos y una forma controlada de reintento.
- La prueba de entrega registra fecha, reserva y resultado sin exponer credenciales.

### P0-08. Preparar seguridad HTTP, soporte y observabilidad mínima

**Problema.** La instancia local carece de cabeceras de protección comprobadas y solo utiliza console para errores. No hay páginas de soporte, privacidad o condiciones ni un procedimiento de incidencias.

**Solución propuesta.** Establecer HTTPS, cabeceras compatibles con los recursos usados, health y alerta externa, logs con identificador y redacción, responsables de incidentes y canal de soporte. Publicar las reglas de reservas, cancelación, privacidad y tratamiento de notas con aprobación del producto.

**Archivos afectados.** [next.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/next.config.ts), [api/health](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/health/route.ts), [auth.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/auth.ts), [layout](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/layout.tsx), nuevas páginas de soporte y políticas, configuración externa de monitoreo.

**Complejidad.** M–L.  
**Dependencias.** Dominio de staging, definición de políticas y responsables.

**Criterios de aceptación**

- Las cabeceras finales se comprueban en HTTPS y no bloquean recursos requeridos.
- Un fallo simulado genera una alerta con un responsable identificable.
- Los logs permiten localizar una operación con su request ID y excluyen secretos.
- Se puede consultar el estado de salud de aplicación y base.
- Hay una vía publicada para cancelación e incidencias del piloto.
- Los textos explican datos guardados, tratamiento de notas y condiciones antes de reservar.
- Se define qué hacer si se compromete el JWT_SECRET o un acceso de proveedor.

### P0-09. Establecer gates de release y aprobar el piloto

**Problema.** La verificación actual es local y no hay pipeline remoto ni prueba del destino real.

**Solución propuesta.** Configurar staging y pipeline, probar con datos sintéticos y repetir smoke tests en el dominio final. Incluir un procedimiento de rollback de aplicación y de recuperación de esquema compatible. Elegir un grupo limitado de negocios para el piloto.

**Archivos afectados.** Nuevo workflow CI, [package.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package.json), [vitest.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/vitest.config.ts), pruebas E2E nuevas, runbook de release, configuración Vercel y PostgreSQL externos.

**Complejidad.** L.  
**Dependencias.** Todos los P0 anteriores.

**Criterios de aceptación**

- Cada release pasa instalación limpia, tipos, lint, build, suite de integración y recorridos esenciales.
- Las pruebas de CI apuntan a una base exclusiva y no reciben credenciales de producción.
- Registro, login, configuración, reserva, concurrencia, moderación, cancelación del dueño y correo pasan en staging HTTPS.
- Se comprueban 390 píxeles, escritorio, teclado y al menos dos motores de navegador.
- Se verifica canónico público, health, alerta y restauración.
- El negocio aprueba las reglas de operación manual del piloto o pide adelantar P1-01 y P1-02.
- Hay un commit, checklist, responsable y decisión explícita de publicación.

## 4. P1 — Primera versión estable

### P1-01. Cancelación autónoma del cliente

**Problema.** El cliente recibe 404 al cancelar su propia cita y el calendario personal omite la acción.

**Solución propuesta.** Autorizar cancelación de la cita propia bajo una política definida de anticipación y estados. Mantener los poderes del dueño y el lock transaccional. Mostrar condiciones y confirmar la acción. Liberar cupos y generar avisos de cambio.

**Archivos afectados.** [appointment/[appointmentId]](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/[appointmentId]/route.ts), [AppointmentCalendar](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AppointmentCalendar.tsx), [AgendaDay](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx), [tests](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/isolation.test.ts).

**Complejidad.** M.  
**Dependencias.** Decisión sobre plazo, reservas pasadas y posible reembolso futuro. P0-04.

**Criterios de aceptación.** El cliente cancela una cita propia permitida, no cancela citas ajenas, ve la política y recibe el resultado. La cancelación repetida es segura y libera un solo cupo. Dos cancelaciones o una reserva concurrente mantienen capacidad consistente.

### P1-02. Recuperación y verificación de cuenta

**Problema.** Un usuario que pierde su contraseña carece de recuperación. El registro acepta correo sin verificación.

**Solución propuesta.** Implementar recuperación con tokens de uso único, expiración, almacenamiento seguro y respuesta que limite enumeración. Definir verificación de correo y cambio de credenciales. Aplicar límites y revocar sesiones cuando corresponda. Para apertura pública autónoma, esta tarea debe completarse antes de aceptar usuarios sin acompañamiento.

**Archivos afectados.** [auth.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/auth.ts), nuevas rutas y páginas de recuperación, [perfil](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/profile/page.tsx), [schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), migraciones, correo y pruebas.

**Complejidad.** L.  
**Dependencias.** P0-04, P0-05 y P0-07.

**Criterios de aceptación.** El enlace válido funciona una vez, el expirado o reutilizado falla, y no permite cambiar otra cuenta. Se verifica correo y límites de intentos. Las sesiones afectadas por un cambio de contraseña quedan revocadas según la política.

### P1-03. Entrega durable de correo y avisos de cambios

**Problema.** El servidor espera los intentos de Resend después del commit. No existe una cola durable ni registro de resultado de entrega. Cancelación y reprogramación no envían correo.

**Solución propuesta.** Guardar eventos de comunicación en la misma transacción de reserva, procesarlos mediante un worker o servicio compatible con el hosting, y utilizar idempotencia, reintentos y seguimiento de estado. Añadir cancelación y reprogramación.

**Archivos afectados.** [booking-email.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking-email.ts), rutas de cita, [schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), migraciones, nuevo procesador y webhook de entrega si se utiliza.

**Complejidad.** L.  
**Dependencias.** P0-05 y P0-07.

**Criterios de aceptación.** Reiniciar el servidor después del commit no pierde el aviso. Un reintento no duplica envíos. La UI distingue confirmación de reserva y estado de comunicación. Los webhooks verifican su autenticidad.

### P1-04. Reprogramación y reintento de reserva en UI

**Problema.** Hay una API de reprogramación del dueño, pero falta el recorrido completo en UI. Un cliente que pierde la respuesta de una reserva confirmada puede volver a intentar y recibir 409.

**Solución propuesta.** Añadir selección del turno de destino y confirmación de la operación. Definir reprogramación propia si se autoriza. Introducir un identificador de operación para recuperar el resultado de reintentos, conservando el conflicto cuando otra persona toma el turno.

**Archivos afectados.** [appointment](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/route.ts), [detalle de cita](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/[appointmentId]/route.ts), [motor](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts), [AgendaDay](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx), página pública y esquema si requiere persistencia de la clave.

**Complejidad.** M–L.  
**Dependencias.** P1-01, P0-04 y P1-03 para avisos.

**Criterios de aceptación.** Mover individual a individual o a un evento permitido libera origen y ocupa destino de forma atómica. El mismo reintento devuelve la misma operación. Los permisos y capacidades se comprueban nuevamente.

### P1-05. Completar gestión de negocios y servicios

**Problema.** El nombre y descripción del negocio no se editan desde UI. El servicio solo permite cambiar duración. Catálogo dispone de edición y baja por API, con UI limitada.

**Solución propuesta.** Añadir edición y archivo de las entidades que necesita el dueño. Preservar las referencias de reservas anteriores y advertir sobre efectos en publicación y disponibilidad. Mantener decisiones explícitas para mover o archivar recursos con citas.

**Archivos afectados.** [dashboard](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/dashboard/page.tsx), [CatalogsServices](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/CatalogsServices.tsx), rutas business, catalog y service, esquema y pruebas cuando corresponda.

**Complejidad.** M–L.  
**Dependencias.** P0-03 y políticas de conservación.

**Criterios de aceptación.** El dueño edita sus datos públicos, renombra servicios y retira ofertas. Las reservas anteriores mantienen información utilizable. El recurso archivado deja de publicarse en todos los endpoints.

### P1-06. Unificar idioma, entrada del cliente y errores

**Problema.** Landing, acceso y resumen mezclan idiomas. El registro dirige al onboarding empresarial aunque el usuario llegue para reservar. Errores de sesión y de red se comunican de forma desigual.

**Solución propuesta.** Homogeneizar español, conservar el servicio de origen entre login y registro y facilitar Explorar. Distinguir una sesión expirada de una caída de red. Mostrar errores de campo y un resultado recuperable para operaciones incompletas.

**Archivos afectados.** [landing](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/page.tsx), páginas login/register, formularios de auth, [AppLayout](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/layout/AppLayout.tsx), [cliente API](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/api/client.ts), [dashboard](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/dashboard/page.tsx).

**Complejidad.** M.  
**Dependencias.** P0-04 y decisión del recorrido inicial por tipo de uso.

**Criterios de aceptación.** Un cliente llega al servicio, se registra y vuelve a reservarlo. El dueño completa onboarding. El vocabulario y los errores están en español y una sesión vencida ofrece un camino para continuar.

### P1-07. Accesibilidad y calendario grupal

**Problema.** La auditoría observó etiquetas y controles accesibles, pero no certificó teclado, lector de pantalla ni contraste. En el timeline cada participante de un grupo ocupa una columna.

**Solución propuesta.** Verificar navegación por teclado, foco, nombres, mensajes y objetivos táctiles. Evaluar agrupación de participantes por evento y abrir su lista desde un detalle legible.

**Archivos afectados.** [Input](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/ui/Input.tsx), [Select](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/ui/Select.tsx), [AppointmentCalendar](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AppointmentCalendar.tsx), [AgendaDay](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx), [AvailabilityPlanner](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AvailabilityPlanner.tsx), pruebas E2E.

**Complejidad.** M.  
**Dependencias.** P1-01 y la política visual para eventos grupales.

**Criterios de aceptación.** Un flujo completo funciona con teclado y foco visible. Los errores se anuncian y se asocian al campo. Un evento con 15 participantes conserva controles legibles a 390 píxeles. Se registra una revisión con lector de pantalla y contraste.

### P1-08. Corregir conteos y paginación

**Problema.** Resumen cuenta las primeras 100 filas. Explore descarga el directorio completo para filtrar y el listado de clientes carece de paginación.

**Solución propuesta.** Calcular totales en servidor, aplicar búsqueda y filtros al endpoint y paginar negocios, servicios y clientes. Evitar cargar relaciones completas para obtener un número.

**Archivos afectados.** [Overview](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/dashboard/page.tsx:356), [Explore](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/explore/page.tsx:26), [directory](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/directory/route.ts), [clientes](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business/[businessId]/clients/route.ts), utilidades de paginación y pruebas.

**Complejidad.** M.  
**Dependencias.** P0-03 y definición del contrato de filtros.

**Criterios de aceptación.** Con más de 100 citas, los totales son exactos. Buscar o filtrar no exige descargar toda la base. La paginación es estable y conserva filtros.

### P1-09. Acreditar integridad y rendimiento bajo carga

**Problema.** Las pruebas concurrentes son pequeñas. Faltan índices seleccionados con planes reales, límites de espera y comprobación del pool.

**Solución propuesta.** Generar datos representativos en staging, medir consultas, esperas de locks y conexiones. Añadir índices justificados y constraints para invariantes apropiadas. Ensayar reservas individuales y grupales, cancelación y edición concurrente.

**Archivos afectados.** [schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), migraciones, [db.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/db.ts), [booking](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts), utilidades de agenda, scripts de carga y monitoreo.

**Complejidad.** L.  
**Dependencias.** P0-05, P0-08 y objetivos de tráfico del piloto.

**Criterios de aceptación.** Existe un objetivo aprobado de usuarios y latencia. La prueba no produce sobreventas ni solapamientos incompatibles. Pool, locks, timeout y consulta de disponibilidad se mantienen dentro de los límites definidos. Se conservan los planes y resultados comparables.

## 5. P2 — Mejoras posteriores

### P2-01. Identidad y localización de cada lugar

**Problema.** El directorio utiliza el cantón del negocio, mientras los lugares tienen dirección de texto. Un profesional con sedes en provincias distintas puede quedar mal representado al buscar.

**Solución propuesta.** Añadir localización estructurada por lugar y decidir cómo se muestran sus servicios y disponibilidad. Incorporar identidad pública como logo o imagen, con almacenamiento y validación definidos.

**Archivos afectados.** [schema](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), [venues](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business-schedule/venues/route.ts), directorio, [BusinessIdentity](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/directory/BusinessIdentity.tsx), formularios de lugar y ubicación.

**Complejidad.** L.  
**Dependencias.** P1-05 y P1-08.

**Criterios de aceptación.** Una búsqueda por provincia encuentra los servicios realmente ofertados allí. Se representa una sede sin atribuir todos los servicios a todos los lugares. Los archivos públicos tienen límites y una política de acceso.

### P2-02. Recordatorios y estado de notificaciones

**Problema.** La bandeja tiene eventos reales pero carece de leído/no leído y recordatorios.

**Solución propuesta.** Incorporar estado por destinatario y jobs de recordatorio con idempotencia y zona horaria.

**Archivos afectados.** [schema](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), rutas notification, [bandeja](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/notifications/page.tsx), procesador de comunicaciones.

**Complejidad.** M–L.  
**Dependencias.** P1-03.

**Criterios de aceptación.** Cada destinatario marca sus avisos y ve un contador propio. Un job repetido no duplica recordatorios y una cancelación retira el recordatorio pendiente.

### P2-03. Reglas avanzadas de agenda

**Problema.** La disponibilidad carece de buffers de traslado, antelación mínima y horizonte configurable.

**Solución propuesta.** Añadir reglas de negocio explícitas al motor compartido y mensajes comprensibles en UI.

**Archivos afectados.** [booking](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts), [calendar](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/calendar.ts), [schema](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), [editores](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/schedule-editors.tsx), pruebas.

**Complejidad.** L.  
**Dependencias.** P1-09 y definición de políticas por negocio.

**Criterios de aceptación.** Las reglas se aplican por igual a slots públicos y reserva transaccional. Los traslados entre lugares no crean citas físicamente incompatibles.

### P2-04. Observabilidad y privacidad ampliadas

**Problema.** Faltan trazabilidad de acciones, retención automatizada y exportación de datos.

**Solución propuesta.** Añadir auditoría de actor y cambios, métricas del recorrido, exportación autorizada y aplicación de la política de retención.

**Archivos afectados.** [schema](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), mutaciones de reserva y moderación, user/profile, procesadores de datos y documentación operativa.

**Complejidad.** L.  
**Dependencias.** P0-08 y políticas aprobadas.

**Criterios de aceptación.** Una modificación se atribuye a un actor y momento. Una exportación incluye solo datos autorizados y el proceso de retención es verificable.

### P2-05. SEO, landing y medición de adquisición

**Problema.** La metadata está implementada, pero el contenido principal se carga en cliente y la landing ofrece poca información sobre reservar.

**Solución propuesta.** Mejorar contenido público renderizado, propuesta de valor, enlaces a explorar y seguimiento de conversión compatible con la política de privacidad.

**Archivos afectados.** [landing](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/page.tsx), Explore, detalle de negocio/servicio, layouts de metadata, [sitemap](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/sitemap.ts) y [site](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/site.ts).

**Complejidad.** M.  
**Dependencias.** P0-09, dominio real y P1-08.

**Criterios de aceptación.** Las páginas públicas presentan contenido útil en su respuesta inicial, canónicos válidos y una medición comprobable del paso a reserva.

### P2-06. Decidir el alcance de inventario

**Problema.** Existe backend parcial para inventarios e ítems sin una pantalla y con edición limitada.

**Solución propuesta.** Validar si el módulo aporta al MVP comercial. Si se mantiene en alcance, completar validación, edición de campos y UI. Definir unidad monetaria y cantidades.

**Archivos afectados.** Rutas inventory/item, [schema](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma), pantallas nuevas y pruebas.

**Complejidad.** L.  
**Dependencias.** Validación comercial y P0-04.

**Criterios de aceptación.** Una decisión de producto documenta su alcance. Si se implementa, el dueño administra exclusivamente sus ítems y los valores inválidos se rechazan.

## 6. P3 — Funcionalidades futuras

| ID | Problema o necesidad | Solución propuesta | Archivos o módulos previstos | Complejidad | Dependencias | Criterio de aceptación |
| --- | --- | --- | --- | --- | --- | --- |
| P3-01 | Un negocio puede necesitar varios trabajadores simultáneos | Empleados, recursos, roles e invitaciones | schema, auth, permisos, booking, dashboard | XL | P1-09 y reglas de propiedad | Dos trabajadores pueden atender en paralelo con autorización y conflictos por recurso |
| P3-02 | Clientes podrían requerir pagos o anticipos | Proveedor de pagos, estados, webhook e idempotencia | schema, reservas, nuevas rutas de pago y UI | XL | Política comercial, cancelación y reembolsos | Pago, fallo y reembolso se reconcilian con la reserva |
| P3-03 | Calendarios externos pueden contener ocupaciones | Integración OAuth y sincronización de Google/Outlook, o ICS inicialmente | Integraciones nuevas, schema y booking | XL | P1-03, P1-09 y reglas de sincronización | Una ocupación externa bloquea correctamente y un reintento no duplica eventos |
| P3-04 | Usuarios pueden querer ayuda conversacional | Asistente conectado a las operaciones autorizadas de agenda | Integración IA nueva, permisos y UI | XL | API estable y controles de abuso | El asistente confirma operaciones con los mismos permisos y reglas que la UI |
| P3-05 | El producto podría comercializar planes | Suscripciones, cuotas y administración de plataforma | schema, billing, permisos y panel global | XL | Validación comercial y P3-02 | El plan limita solo capacidades pactadas y conserva las reservas existentes |

## 7. Decisiones para aprobar antes de implementar

1. Confirmar que cada cuenta dueña representa un profesional y que los bloqueos siguen siendo por negocio.
2. Confirmar el alcance de reemplazar un día completo y el tratamiento de horarios heredados cuando se retira un servicio del horario habitual.
3. Elegir la política de cancelación, reprogramación, anticipación y reservas pasadas.
4. Determinar si el primer lanzamiento será un piloto acompañado o una apertura de autoservicio. En apertura autónoma, adelantar P1-01 y P1-02 al gate de publicación.
5. Elegir proveedor de PostgreSQL, responsables, dominio, RPO/RTO y presupuesto operativo.
6. Aprobar remitente, manejo de fallos y datos que se permiten en notas de citas.
7. Validar qué datos de negocios y horarios deben ser públicos y cómo se retiran al desactivarlos.
8. Aprobar textos de privacidad, soporte y condiciones de servicio.

Estas decisiones no impiden preparar las correcciones técnicas ya identificadas una vez aprobado este plan. Las tareas que cambien reglas de negocio deben aplicar la decisión aceptada.

## 8. Registro de aceptación de la entrega

La aprobación puede referirse al bloque P0 completo o a una etapa concreta. Cada tarea deberá cerrar con archivos revisados, pruebas, evidencia y decisiones pendientes. El release requiere una comprobación final de todos los P0 y de las tareas P1 adelantadas por la modalidad de lanzamiento.

El diagnóstico actual permite conservar el núcleo construido y concentrar el trabajo inicial en publicación segura, comunicación confiable y operación recuperable. La implementación posterior debe partir del árbol auditado y respetar las funciones existentes.

# Archivo histórico — fase B aprobada

Plan previo a la ejecución. El resultado real se encuentra en JIRA_MAPPING.md e INFORME_JIRA_BACKLOG.md de la raíz.

# Jira mapping — plan de cambios para aprobación

Inspección de lectura: 2026-11-30. Proyecto [Virtual Buddy](https://lizmonram.atlassian.net/jira/software/projects/VB/boards/68), clave VB, ID **10067**, cloudId `d66b3ac4-f809-4679-be22-cae7c8c27e9a`. Fuente del plan: solicitud adjunta y código HEAD `3ff7a55`. **No se han creado, actualizado, cerrado ni eliminado tickets.**

## Inventario real y duplicidades

12 épicas + 14 elementos de trabajo = **26 tickets**, consulta `project = VB ORDER BY key ASC`, página completa, isLast=true. Todos estaban en **Por hacer**, independientemente del avance real. Sin subtareas ni Bugs en esa consulta; no se deduce ausencia de defectos.

| Épica real | Nombre | Acción |
| --- | --- | --- |
| [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Seguridad y autenticación | Conservar |
| [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Gestión de negocios | Conservar |
| [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Catálogo de servicios | Conservar |
| [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Disponibilidad y agenda | Conservar |
| [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Sesiones grupales | Conservar |
| [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Experiencia del cliente | Conservar |
| [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Notificaciones y comunicaciones | Conservar |
| [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | UX/UI y Design System | Conservar |
| [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Infraestructura y DevOps | Conservar |
| [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | QA y lanzamiento | Conservar |
| [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Administración de plataforma | Conservar |
| [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Comercialización y crecimiento | Conservar |

[VB-13](https://lizmonram.atlassian.net/browse/VB-13) y [VB-15](https://lizmonram.atlassian.net/browse/VB-15) describen actualizar dependencias y corregir vulnerabilidades. **VB-13 es el canónico propuesto de TECH-002; VB-15 se conserva**, sin cerrar ni borrar. Proponer relación de duplicidad solo tras verificar el tipo de enlace disponible y aprobarlo. Su descripción antigua de vulnerabilidades no equivale al audit actual de cero alertas.

VB-14 conserva su prioridad Highest y épica VB-9. VB-13/17/18 conservan VB-1 y QA-008 reutiliza VB-24 conservando VB-8: no se trasladan tareas técnicas existentes fuera de épicas adecuadas. VB-25 conserva VB-5 como coordinación adicional de contrato grupal. VB-26 es la Story HU-001 existente; se propone vincularla a VB-1.

## Responsables y restricciones confirmadas

Usuarios asignables consultados: **Lizbeth Montero** y **MAURICIO ENRIQUE PILLAJO TITUAÑA**. La usuaria rechazó la equivalencia propuesta con FE/BE y proporcionará responsables correctos. **No se asigna por inferencia.** Se conservan asignaciones actuales VB-19…VB-25 a Lizbeth; los demás elementos de trabajo están sin asignar en la instantánea. Los roles de la tabla son responsabilidad funcional propuesta, no un cambio de assignee.

Disponibilidad semanal y fecha de inicio de Sprint 1 sin confirmar. SP relativos propuestos, no horas; no se cargan sprints ni fechas sin capacidad acordada. Jira será el seguimiento oficial; este archivo se actualizará con claves reales solo tras verificar cada operación autorizada.

## Campos y permisos comprobados

- Tipos: Epic10076, Historia10077, Tarea10079, Error10078, Subtask10075.
- Estados: Backlog10143, Por hacer10140, En curso10141, Tareas por hacer10144 (columna To Do), Listo10142. **No existe Code Review**; no usar Listo como sustituto. Proponer configuración de revisión y verificar permisos antes de actuar.
- Board68 simple/team-managed. Lectura de sprints devuelve **400: “El tablero no admite sprints”**. Los cinco ciclos siguientes no son sprints creados. Requiere decisión/configuración autorizada para Scrum; no inventar sprintId.
- Versiones: lista vacía verificada. Crear solo v0.8/v0.9 si se aprueban y son necesarias; v1.0/v1.1/v1.2/v2.0 son etiquetas de planificación futura, no releases publicadas.
- Metadata completa de creación Story/Task: 17 campos. Disponibles summary, description, issuetype, parent, assignee, priority, labels, reporter, project y otros; **no expone Sprint, fixVersions, Story Points ni Original Estimate**. Guardar ciclo, versión y SP en descripción hasta verificar edición/configuración. No adivinar customfield IDs. Subtask no expone prioridad; heredar clasificación del padre en descripción/etiquetas.
- Prioridades nativas verificadas: Highest1, High2, Medium3, Low4, Lowest5. Propuesta p0→Highest1, p1→High2, p2→Medium3, p3→Low4; añadir etiqueta p0…p3. Cambiar las actuales solo tras aprobación.
- La consulta de metadata editable respondió que no está habilitada para esta cohorte. Seis conversiones Task→Story son propuestas por verificar, conservando clave e historial; si no se permiten, detener esa conversión, conservar el Task y acordar alternativa sin duplicarlo.
- OAuth anuncia acceso Jira **read-only** y allowlist local excluye executeWrite/executeDestructive. Consultas de proyectos con action=create/edit devuelven VB, pero **eso no prueba escritura con este token ni todos los permisos de campos**. Tras aprobar el plan, habilitar OAuth/herramientas mínimas de escritura y comprobar metadata antes de ejecutar. No se ensayan mutaciones para probar permisos.

## Tabla completa de cambios propuestos

I=implementada localmente/revisión pendiente; A=parcial; P=pendiente; N=no verificada externamente. Todos los valores de prioridad/ciclo/versión/SP siguientes son propuestas. “Actualizar” completa descripción y metadata, no da por terminado el trabajo. Detalle de alcance, evidencias, pruebas y criterios por ID en PRODUCT_BACKLOG.md.

| ID | Jira existente | Título | Épica | Tipo propuesto | Responsable funcional | Prioridad | Ciclo | Versión | SP | Implementación | Acción |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HU-001 | [VB-26](https://lizmonram.atlassian.net/browse/VB-26) | Registro de usuarios | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | BE | p0 | S1 | v0.8 | 2 | I | Actualizar/verificar |
| HU-002 | — | Inicio y cierre de sesión seguro | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | BE | p0 | S1 | v0.8 | 2 | I | Crear tras aprobación |
| HU-003 | — | Recuperación de contraseña | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | FS | p1 | S3 | v1.0 | 8 | P | Crear tras aprobación |
| HU-004 | — | Verificación de correo electrónico | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | FS | p1 | S3 | v1.0 | 5 | P | Crear tras aprobación |
| HU-005 | [VB-16](https://lizmonram.atlassian.net/browse/VB-16) | Protección de información privada y aislamiento entre negocios | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | BE | p0 | S1 | v0.8 | 3 | I | Actualizar; verificar conversión Task→Story |
| HU-006 | — | Crear y administrar múltiples negocios | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | FE | p1 | S2 | v0.9 | 2 | I | Crear tras aprobación |
| HU-007 | — | Editar información del negocio | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | FS | p1 | S2 | v0.9 | 5 | A | Crear tras aprobación |
| HU-008 | — | Personalizar identidad comercial, logo y fotografías | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | FS | p1 | S2 | v1.0 | 8 | P | Crear tras aprobación |
| HU-009 | — | Gestionar lugares de atención presencial y virtual | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | FS | p1 | S2 | v1.0 | 5 | A | Crear tras aprobación |
| HU-010 | — | Publicar, desactivar y reactivar negocios | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | FS | p1 | S2 | v0.9 | 5 | A | Crear tras aprobación |
| HU-011 | — | Crear servicios individuales y grupales | [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Story | BE | p1 | S2 | v0.9 | 2 | I | Crear tras aprobación |
| HU-012 | — | Configurar precios y moneda por servicio | [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Story | FS | p1 | S2 | v1.0 | 5 | P | Crear tras aprobación |
| HU-013 | — | Editar servicios | [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Story | FS | p1 | S2 | v0.9 | 5 | A | Crear tras aprobación |
| HU-014 | — | Archivar y reactivar servicios y catálogos | [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Story | FS | p1 | S2 | v0.9 | 5 | A | Crear tras aprobación |
| HU-015 | — | Configurar horarios habituales | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | FE | p1 | S1 | v0.8 | 2 | I | Crear tras aprobación |
| HU-016 | — | Configurar disponibilidad por fechas específicas | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | FE | p1 | S1 | v0.8 | 2 | I | Crear tras aprobación |
| HU-017 | — | Bloquear horarios, días y vacaciones | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | FE | p1 | S1 | v0.8 | 2 | I | Crear tras aprobación |
| HU-018 | — | Visualizar citas en el calendario | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | FE | p1 | S1 | v0.8 | 2 | I | Crear tras aprobación |
| HU-019 | — | Crear reservas manualmente | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | FS | p1 | S2 | v1.0 | 8 | P | Crear tras aprobación |
| HU-020 | — | Configurar reglas avanzadas de disponibilidad, anticipación, descansos y traslados | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | FS | p2 | Futuro | v1.1 | 13 | P | Crear tras aprobación |
| HU-021 | [VB-19](https://lizmonram.atlassian.net/browse/VB-19) | Crear sesiones grupales con fecha, hora, duración y capacidad máxima | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | FE | p1 | S1 | v0.8 | 2 | I | Actualizar; verificar conversión Task→Story |
| HU-022 | — | Reservar un cupo dentro de una sesión grupal | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | BE | p0 | S1 | v0.8 | 3 | I | Crear tras aprobación |
| HU-023 | [VB-20](https://lizmonram.atlassian.net/browse/VB-20) | Visualizar una sesión grupal como un único evento en el calendario | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | FS | p1 | S1 | v0.8 | 5 | A | Actualizar; verificar conversión Task→Story |
| HU-024 | — | Consultar y gestionar participantes | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | FE | p1 | S2 | v0.9 | 2 | I | Crear tras aprobación |
| HU-025 | — | Modificar capacidad máxima de una sesión | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | FS | p1 | S2 | v1.0 | 5 | A | Crear tras aprobación |
| HU-026 | — | Cancelar una sesión grupal completa | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | FS | p1 | S3 | v1.0 | 8 | P | Crear tras aprobación |
| HU-027 | — | Registrar asistencia e inasistencia | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | FS | p2 | Futuro | v1.1 | 5 | P | Crear tras aprobación |
| HU-028 | — | Configurar tipos de participantes con capacidades y precios independientes | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | FS | p2 | Futuro | v1.1 | 13 | P | Crear tras aprobación |
| HU-029 | — | Programar sesiones grupales recurrentes | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | FS | p2 | Futuro | v1.1 | 13 | P | Crear tras aprobación |
| HU-030 | — | Explorar negocios y servicios | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | FE | p1 | S1 | v0.8 | 2 | I | Crear tras aprobación |
| HU-031 | — | Reservar una cita individual | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | FE | p1 | S1 | v0.8 | 2 | I | Crear tras aprobación |
| HU-032 | [VB-21](https://lizmonram.atlassian.net/browse/VB-21) | Conservar el contexto de reserva durante registro e inicio de sesión | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | FE | p1 | S1 | v0.8 | 2 | I | Actualizar; verificar conversión Task→Story |
| HU-033 | — | Consultar citas próximas y anteriores | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | FE | p1 | S1 | v0.8 | 2 | I | Crear tras aprobación |
| HU-034 | — | Cancelar una cita propia | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | FS | p1 | S3 | v1.0 | 8 | P | Crear tras aprobación |
| HU-035 | — | Reprogramar una cita | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | FS | p1 | S3 | v1.0 | 8 | A | Crear tras aprobación |
| HU-036 | — | Inscribirse en una lista de espera | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | FS | p2 | Futuro | v1.1 | 13 | P | Crear tras aprobación |
| HU-037 | — | Recibir confirmaciones de reserva por correo electrónico | [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Story | FS | p0 | S3 | v0.9 | 5 | A | Crear tras aprobación |
| HU-038 | — | Recibir notificaciones de cancelaciones y reprogramaciones | [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Story | FS | p1 | S3 | v0.9 | 8 | A | Crear tras aprobación |
| HU-039 | — | Recibir recordatorios automáticos | [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Story | FS | p2 | Futuro | v1.1 | 8 | P | Crear tras aprobación |
| HU-040 | — | Consultar notificaciones y marcarlas como leídas | [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Story | FS | p1 | S3 | v1.0 | 5 | A | Crear tras aprobación |
| HU-041 | — | Utilizar la aplicación desde dispositivos móviles, tablets y escritorio | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Story | FE | p1 | S4 | v0.9 | 5 | A | Crear tras aprobación |
| HU-042 | [VB-22](https://lizmonram.atlassian.net/browse/VB-22) | Utilizar toda la aplicación en español | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Story | FS | p1 | S1 | v0.8 | 3 | A | Actualizar; verificar conversión Task→Story |
| HU-043 | [VB-23](https://lizmonram.atlassian.net/browse/VB-23) | Visualizar estados de carga, errores, estados vacíos y confirmaciones | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Story | FE | p1 | S1 | v0.8 | 3 | A | Actualizar; verificar conversión Task→Story |
| HU-044 | — | Navegar mediante una interfaz accesible | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Story | FE | p1 | S4 | v0.9 | 5 | A | Crear tras aprobación |
| HU-045 | — | Disponer de un canal de soporte | [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Story | FE | p0 | S4 | v0.9 | 2 | P | Crear tras aprobación |
| HU-046 | — | Bloquear y desbloquear clientes de un negocio | [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Story | BE | p1 | S2 | v0.9 | 2 | I | Crear tras aprobación |
| HU-047 | — | Administrar usuarios y negocios como super admin | [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Story | FS | p2 | Futuro | v1.1 | 13 | P | Crear tras aprobación |
| HU-048 | — | Gestionar privacidad y tratamiento de datos personales | [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Story | FS | p0 | S4 | v0.9 | 8 | P | Crear tras aprobación |
| HU-049 | — | Consultar una landing comercial | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FE | p1 | S4 | v0.9 | 3 | A | Crear tras aprobación |
| HU-050 | — | Compartir enlaces de reservas por WhatsApp y redes sociales | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FE | p1 | S4 | v0.9 | 3 | A | Crear tras aprobación |
| HU-051 | — | Generar códigos QR de reserva | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FE | p2 | Futuro | v1.1 | 3 | P | Crear tras aprobación |
| HU-052 | — | Consultar estadísticas y métricas del negocio | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FS | p1 | S2 | v1.0 | 8 | A | Crear tras aprobación |
| HU-053 | — | Contratar y administrar planes y suscripciones | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FS | p3 | Futuro | v1.2 | 21 | P | Crear tras aprobación |
| HU-054 | — | Pagar reservas en línea | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FS | p3 | Futuro | v1.2 | 21 | P | Crear tras aprobación |
| HU-055 | — | Sincronizar calendarios externos | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FS | p2 | Futuro | v1.1 | 13 | P | Crear tras aprobación |
| HU-056 | — | Administrar colaboradores y agendas independientes | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FS | p3 | Futuro | v2.0 | 21 | P | Crear tras aprobación |
| HU-057 | — | Utilizar un asistente inteligente para gestionar reservas | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | FS | p3 | Futuro | v2.0 | 21 | P | Crear tras aprobación |
| TECH-001 | [VB-14](https://lizmonram.atlassian.net/browse/VB-14) | Consolidar una versión reproducible del repositorio | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S1 | v0.8 | 3 | A | Actualizar/verificar |
| TECH-002 | [VB-13](https://lizmonram.atlassian.net/browse/VB-13) | Actualizar dependencias y corregir vulnerabilidades | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Task | BE | p0 | S1 | v0.8 | 2 | I | Actualizar/verificar |
| TECH-003 | [VB-17](https://lizmonram.atlassian.net/browse/VB-17) | Implementar validaciones de API | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Task | BE | p0 | S1 | v0.8 | 3 | I | Actualizar/verificar |
| TECH-004 | [VB-18](https://lizmonram.atlassian.net/browse/VB-18) | Implementar rate limiting y protección CSRF | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Task | BE | p0 | S1 | v0.8 | 5 | A | Actualizar/verificar |
| TECH-005 | — | Configurar Neon PostgreSQL | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S2 | v0.9 | 5 | N | Crear tras aprobación |
| TECH-006 | — | Implementar migraciones versionadas de Prisma | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S2 | v0.9 | 8 | P | Crear tras aprobación |
| TECH-007 | — | Configurar backups y comprobar restauración | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S2 | v0.9 | 5 | N | Crear tras aprobación |
| TECH-008 | — | Configurar Vercel | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S4 | v0.9 | 5 | N | Crear tras aprobación |
| TECH-009 | — | Separar desarrollo, staging y producción | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S2 | v0.9 | 3 | A | Crear tras aprobación |
| TECH-010 | — | Implementar CI/CD | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S4 | v0.9 | 5 | A | Crear tras aprobación |
| TECH-011 | — | Configurar Resend | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S3 | v0.9 | 5 | A | Crear tras aprobación |
| TECH-012 | — | Configurar HTTPS y cabeceras de seguridad | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S4 | v0.9 | 3 | A | Crear tras aprobación |
| TECH-013 | — | Implementar monitoreo, logs y alertas | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S4 | v0.9 | 5 | A | Crear tras aprobación |
| TECH-014 | — | Preparar procedimiento de rollback | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S4 | v0.9 | 3 | A | Crear tras aprobación |
| TECH-015 | — | Optimizar consultas y paginación | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p1 | S4 | v0.9 | 5 | A | Crear tras aprobación |
| TECH-016 | — | Validar concurrencia, transacciones y pooling en Neon | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | BE | p0 | S4 | v0.9 | 5 | A | Crear tras aprobación |
| QA-001 | — | Pruebas de autenticación y autorización | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | BE | p0 | S5 | v0.9 | 3 | A | Crear tras aprobación |
| QA-002 | — | Pruebas de aislamiento entre negocios | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | BE | p0 | S5 | v0.9 | 3 | A | Crear tras aprobación |
| QA-003 | — | Pruebas de reservas individuales | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | BE | p0 | S5 | v0.9 | 3 | A | Crear tras aprobación |
| QA-004 | — | Pruebas de concurrencia y capacidad grupal | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | BE | p0 | S1 | v0.8 | 3 | A | Crear tras aprobación |
| QA-005 | — | Pruebas end-to-end del owner | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | FE | p0 | S5 | v0.9 | 5 | A | Crear tras aprobación |
| QA-006 | — | Pruebas end-to-end del cliente | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | FE | p0 | S5 | v0.9 | 5 | A | Crear tras aprobación |
| QA-007 | — | Pruebas de rendimiento | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | BE | p0 | S4 | v0.9 | 5 | N | Crear tras aprobación |
| QA-008 | [VB-24](https://lizmonram.atlassian.net/browse/VB-24) | Pruebas responsive y accesibilidad | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Task | FE | p1 | S4 | v0.9 | 5 | A | Actualizar/verificar |
| QA-009 | — | Validar entrega real de correos | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | BE | p0 | S3 | v0.9 | 3 | N | Crear tras aprobación |
| QA-010 | — | Validar backups y recuperación | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | BE | p0 | S5 | v0.9 | 3 | N | Crear tras aprobación |
| QA-011 | — | Validar políticas y privacidad | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | FE | p0 | S4 | v0.9 | 3 | P | Crear tras aprobación |
| QA-012 | — | Aprobar release de beta privada | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | FE | p0 | S5 | v0.9 | 2 | P | Crear tras aprobación |
| QA-013 | — | Incorporar los primeros cinco profesionales | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | FE | p1 | S5 | v0.9 | 5 | P | Crear tras aprobación |
| QA-014 | — | Recopilar feedback y registrar bugs | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | FE | p1 | S5 | v0.9 | 3 | P | Crear tras aprobación |

## Elementos existentes complementarios

| Jira | Tratamiento | Responsable / estado actual | Resultado propuesto |
| --- | --- | --- | --- |
| [VB-15](https://lizmonram.atlassian.net/browse/VB-15) | Conservar | Sin asignar / Por hacer | Mantener historial y proponer enlace a canónico VB-13; no cerrarlo |
| [VB-25](https://lizmonram.atlassian.net/browse/VB-25) | Actualizar/verificar | Lizbeth / Por hacer | Contrato mínimo de grupos personales/históricos, ocupación y privacidad; coordinación FE/BE, no duplicar HU-023 |

## Subtareas de historias compartidas

FE y BE son roles pendientes de identidad, cada subtarea tendrá **un único assignee** confirmado. Para no duplicar implementación, el trabajo local existente se revisa, no se reconstruye. QA-001…014 son tareas transversales enlazadas, no nuevas subtareas QA por defecto. Las historias futuras quedan descompuestas como propuesta mínima y **fuera de los cinco ciclos**; refinar estimación/contrato antes de comprometerlas. Si una parte resulta innecesaria en refinamiento, retirarla del plan antes de crear, nunca inventar trabajo para rellenar cupo.

Cada pareja hereda el alcance, error/límite, permisos y pruebas específicos de su HU. BE debe entregar contrato y evidencia de permisos/integridad; FE debe consumirlo con api client y verificar éxito/error/teclado. La aceptación de la pareja requiere ambos resultados y revisión cruzada. No duplicar SP: el tamaño del padre engloba ambas partes.

| Padre lógico | Clave padre actual | Subtarea BE propuesta | Subtarea FE propuesta | Dependencia | Ciclo |
| --- | --- | --- | --- | --- | --- |
| HU-003 | pendiente de creación | BE: contrato, permisos y reglas de recuperación de contraseña | FE: flujo, estados e integración de recuperación de contraseña | FE depende de contrato BE acordado; integración con datos reales | S3 |
| HU-004 | pendiente de creación | BE: contrato, permisos y reglas de verificación de correo electrónico | FE: flujo, estados e integración de verificación de correo electrónico | FE depende de contrato BE acordado; integración con datos reales | S3 |
| HU-007 | pendiente de creación | BE: contrato, permisos y reglas de editar información del negocio | FE: flujo, estados e integración de editar información del negocio | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-008 | pendiente de creación | BE: contrato, permisos y reglas de personalizar identidad comercial, logo y fotografías | FE: flujo, estados e integración de personalizar identidad comercial, logo y fotografías | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-009 | pendiente de creación | BE: contrato, permisos y reglas de gestionar lugares de atención presencial y virtual | FE: flujo, estados e integración de gestionar lugares de atención presencial y virtual | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-010 | pendiente de creación | BE: contrato, permisos y reglas de publicar, desactivar y reactivar negocios | FE: flujo, estados e integración de publicar, desactivar y reactivar negocios | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-012 | pendiente de creación | BE: contrato, permisos y reglas de configurar precios y moneda por servicio | FE: flujo, estados e integración de configurar precios y moneda por servicio | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-013 | pendiente de creación | BE: contrato, permisos y reglas de editar servicios | FE: flujo, estados e integración de editar servicios | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-014 | pendiente de creación | BE: contrato, permisos y reglas de archivar y reactivar servicios y catálogos | FE: flujo, estados e integración de archivar y reactivar servicios y catálogos | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-019 | pendiente de creación | BE: contrato, permisos y reglas de crear reservas manualmente | FE: flujo, estados e integración de crear reservas manualmente | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-020 | pendiente de creación | BE: contrato, permisos y reglas de configurar reglas avanzadas de disponibilidad, anticipación, descansos y traslados | FE: flujo, estados e integración de configurar reglas avanzadas de disponibilidad, anticipación, descansos y traslados | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-023 | [VB-20](https://lizmonram.atlassian.net/browse/VB-20) | BE: contrato, permisos y reglas de visualizar una sesión grupal como un único evento en el calendario | FE: flujo, estados e integración de visualizar una sesión grupal como un único evento en el calendario | FE depende de contrato BE acordado; integración con datos reales | S1 |
| HU-025 | pendiente de creación | BE: contrato, permisos y reglas de modificar capacidad máxima de una sesión | FE: flujo, estados e integración de modificar capacidad máxima de una sesión | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-026 | pendiente de creación | BE: contrato, permisos y reglas de cancelar una sesión grupal completa | FE: flujo, estados e integración de cancelar una sesión grupal completa | FE depende de contrato BE acordado; integración con datos reales | S3 |
| HU-027 | pendiente de creación | BE: contrato, permisos y reglas de registrar asistencia e inasistencia | FE: flujo, estados e integración de registrar asistencia e inasistencia | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-028 | pendiente de creación | BE: contrato, permisos y reglas de configurar tipos de participantes con capacidades y precios independientes | FE: flujo, estados e integración de configurar tipos de participantes con capacidades y precios independientes | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-029 | pendiente de creación | BE: contrato, permisos y reglas de programar sesiones grupales recurrentes | FE: flujo, estados e integración de programar sesiones grupales recurrentes | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-034 | pendiente de creación | BE: contrato, permisos y reglas de cancelar una cita propia | FE: flujo, estados e integración de cancelar una cita propia | FE depende de contrato BE acordado; integración con datos reales | S3 |
| HU-035 | pendiente de creación | BE: contrato, permisos y reglas de reprogramar una cita | FE: flujo, estados e integración de reprogramar una cita | FE depende de contrato BE acordado; integración con datos reales | S3 |
| HU-036 | pendiente de creación | BE: contrato, permisos y reglas de inscribirse en una lista de espera | FE: flujo, estados e integración de inscribirse en una lista de espera | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-037 | pendiente de creación | BE: contrato, permisos y reglas de recibir confirmaciones de reserva por correo electrónico | FE: flujo, estados e integración de recibir confirmaciones de reserva por correo electrónico | FE depende de contrato BE acordado; integración con datos reales | S3 |
| HU-038 | pendiente de creación | BE: contrato, permisos y reglas de recibir notificaciones de cancelaciones y reprogramaciones | FE: flujo, estados e integración de recibir notificaciones de cancelaciones y reprogramaciones | FE depende de contrato BE acordado; integración con datos reales | S3 |
| HU-039 | pendiente de creación | BE: contrato, permisos y reglas de recibir recordatorios automáticos | FE: flujo, estados e integración de recibir recordatorios automáticos | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-040 | pendiente de creación | BE: contrato, permisos y reglas de consultar notificaciones y marcarlas como leídas | FE: flujo, estados e integración de consultar notificaciones y marcarlas como leídas | FE depende de contrato BE acordado; integración con datos reales | S3 |
| HU-042 | [VB-22](https://lizmonram.atlassian.net/browse/VB-22) | BE: contrato, permisos y reglas de utilizar toda la aplicación en español | FE: flujo, estados e integración de utilizar toda la aplicación en español | FE depende de contrato BE acordado; integración con datos reales | S1 |
| HU-047 | pendiente de creación | BE: contrato, permisos y reglas de administrar usuarios y negocios como super admin | FE: flujo, estados e integración de administrar usuarios y negocios como super admin | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-048 | pendiente de creación | BE: contrato, permisos y reglas de gestionar privacidad y tratamiento de datos personales | FE: flujo, estados e integración de gestionar privacidad y tratamiento de datos personales | FE depende de contrato BE acordado; integración con datos reales | S4 |
| HU-052 | pendiente de creación | BE: contrato, permisos y reglas de consultar estadísticas y métricas del negocio | FE: flujo, estados e integración de consultar estadísticas y métricas del negocio | FE depende de contrato BE acordado; integración con datos reales | S2 |
| HU-053 | pendiente de creación | BE: contrato, permisos y reglas de contratar y administrar planes y suscripciones | FE: flujo, estados e integración de contratar y administrar planes y suscripciones | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-054 | pendiente de creación | BE: contrato, permisos y reglas de pagar reservas en línea | FE: flujo, estados e integración de pagar reservas en línea | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-055 | pendiente de creación | BE: contrato, permisos y reglas de sincronizar calendarios externos | FE: flujo, estados e integración de sincronizar calendarios externos | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-056 | pendiente de creación | BE: contrato, permisos y reglas de administrar colaboradores y agendas independientes | FE: flujo, estados e integración de administrar colaboradores y agendas independientes | FE depende de contrato BE acordado; integración con datos reales | Futuro |
| HU-057 | pendiente de creación | BE: contrato, permisos y reglas de utilizar un asistente inteligente para gestionar reservas | FE: flujo, estados e integración de utilizar un asistente inteligente para gestionar reservas | FE depende de contrato BE acordado; integración con datos reales | Futuro |

## Conteos comprobables de la propuesta

- Catálogo: **87 padres** = 57 Stories + 16 TECH Tasks + 14 QA Tasks.
- Reutilizar **12 tickets canónicos** del catálogo; actualizar además VB-25: **13 actualizaciones propuestas**. Seis requieren validar conversión de tipo.
- Crear **75 padres**: 50 Stories + 12 TECH + 13 QA. No crear nuevas épicas ni Bugs no reproducidos.
- Conservar **13 existentes sin reemplazar**: 12 épicas + VB-15. VB-25 y VB-15 quedan además del catálogo; no se cuentan como TECH/QA nuevos.
- Historias compartidas: **33**, con **66 subtareas propuestas** (una BE y una FE por historia). Ninguna existe hoy.
- Total propuesto de creaciones: **141** (75 padres + 66 subtareas). Total futuro, si se aprueba íntegro: **167 tickets** = 12 épicas + 87 padres canónicos + 2 tareas complementarias preservadas + 66 subtareas.
- Distribución de padres: **25 FE**, **29 BE**, **33 compartidos**. Son responsabilidades funcionales propuestas; no asignaciones personales ni capacidad comprometida. Los dos responsables revisan QA y releases.
- Prioridades: 33 P0, 41 P1, 9 P2, 4 P3. Código/evidencia: 19 implementadas localmente, 35 parciales, 27 pendientes, 6 no verificadas externamente.
- Ejecutado en esta fase: **0 tickets creados, 0 actualizados, 0 eliminados, 0 transiciones, 0 sprints/versiones creados**.

## Ejecución posterior a aprobación

1. Releer Jira y comparar JQL por ID lógico, título y objetivo para detectar cambios desde esta instantánea. Comparar comentarios/adjuntos/descripcion y preservar información previa; añadir sección revisada con fecha en vez de borrado ciego.
2. Confirmar personas/roles y autorización de asignación/prioridad, alcance de subtareas futuras y versiones; ajustar capacidad. Configurar revisión/sprints solo si se autoriza y con operación soportada.
3. Habilitar acceso MCP mínimo de escritura autorizado; verificar tipo/campos/enlaces admitidos. Mantener borrados deshabilitados. Si conversión no soportada, conservar clave y solicitar resolución puntual.
4. Actualizar canónicos preservando claves, padres adecuados e historial. Crear solo padres sin equivalente, por épica, con descripciones de PRODUCT_BACKLOG.md. Sin claves futuras inventadas.
5. Crear parejas BE/FE bajo claves devueltas, un responsable por subtarea; vincular las dependencias declaradas entre claves reales. Consultar tipos de enlace antes de usarlos; no asumir “blocks” disponible ni invertir su dirección.
6. Guardar ciclo/versión/SP en descripción si no se dispone de campo nativo. No iniciar/cerrar sprints, publicar versiones ni pasar a Listo. No mover implementación local a revisión hasta evidencia/revisión humana y transición aprobada.
7. Leer cada resultado y reconsultar inventario completo: parent, assignee, prioridad, etiquetas, descripción/criterios, enlaces y duplicados. Registrar clave real y fallo parcial para reanudar idempotentemente, sin recrear tickets exitosos.

## Decisiones que bloquean la fase C

Aprobación explícita de esta tabla y cantidades; identidades FE/BE correctas; capacidad/fecha de inicio; mantener tablero actual o habilitar sprints y Code Review; alcance beta acompañada vs apertura autónoma; políticas de cancelación/reprogramación, capacidad con reservas, verificación de correo, precios, privacidad y canal de soporte. Acceso actual es de lectura. Ninguna espera autoriza asignaciones ni cambios por defecto.


## Validación documental de fase B

Se comprobaron por script: 87 identificadores únicos (57 HU/16 TECH/14 QA), 12 reusos distintos y existentes en la instantánea de 26 tickets, 33 parejas FE/BE (66 subtareas), referencias de dependencias válidas y grafo sin ciclos, enlaces locales existentes y archivos de evidencia presentes. Se corrigió una dependencia recíproca de verificación antes de entregar el plan. `git diff --check` pasa. El archivo histórico conserva íntegro el contenido anterior de PRODUCT_BACKLOG.md.

No se ejecutó npm test ni se tocó una base de datos en esta actividad documental. Los resultados de 42 pruebas/webpack citados son del sprint anterior, no una ejecución nueva. Los archivos de aplicación, Prisma, dependencias y configuración de infraestructura no se modificaron. La prueba nueva de dependencias fue npm audit --json: cero alertas, exit 0. Las consultas MCP fueron lecturas; esta validación no prueba escritura ni aprobación del plan.

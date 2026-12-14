# Jira mapping — ejecución verificada

**Actualización posterior — Sprint 1 nativo (2026-11-30):** se habilitaron Sprints en Funciones de Virtual Buddy. Jira creó automáticamente **VB Sprint 1, ID35, board68**; se reutilizó sin duplicarlo. Se añadieron los nueve padres preparados: VB-13, VB-14, VB-16, VB-17, VB-19, VB-20, VB-21, VB-25 y VB-92. VB-20 conserva sus subtareas VB-124/125. Estado verificado **future**, sin fechas ni inicio; responsables y estados Por hacer conservados. [Abrir backlog](https://lizmonram.atlassian.net/jira/software/projects/VB/boards/68/backlog). Evidencia: [SPRINT_1_2026-11-30.json](docs/jira/SPRINT_1_2026-11-30.json). Las menciones anteriores al error «no admite sprints» describen el estado previo a esta habilitación, ya resuelta.

2026-11-30. Proyecto **Virtual Buddy / VB / ID10067**, sitio lizmonram.atlassian.net. Organización aprobada por la propietaria y ejecutada mediante Atlassian MCP oficial/OAuth. Jira sigue siendo la fuente oficial; este archivo es una instantánea, no un tablero paralelo.

**Resultado:** 167 tickets: 12 épicas conservadas, 57 Stories, 16 TECH Tasks, 14 QA Tasks, 2 Tasks complementarias conservadas y 66 subtareas. Se crearon 141 tickets (75 padres +66 subtareas), se completaron los campos/descripciones de 13 existentes y se preservó VB-15 con enlace de duplicidad a VB-13. Seis Tasks se convirtieron en Stories sin cambiar clave. Se verificaron 184 enlaces. Todos permanecen en Por hacer; sin transiciones, borrados, inicio/cierre de sprint, merge, despliegue ni publicación de versión.

## Responsables confirmados

- Lizbeth Montero: Frontend Lead/Product Owner. Cuenta `712020:e352c4bb-716a-44db-bc21-92411ad0e14e`.
- German Alonso: Backend Lead; cuenta Jira **alonso montero**, `557058:c87bdf86-d13e-4f4f-b962-97ff5be3b90c`, confirmada explícitamente por la usuaria.
- Historias compartidas: Lizbeth responsable del padre como PO; cada subtarea tiene una sola persona. QA y aprobación de releases requieren revisión de ambos.

## Mapeo real de los 87 padres

La implementación es evidencia del código, no estado Jira. Se preserva su clasificación I/A/P/N del análisis y no se declara una función terminada por organizar el backlog. Las columnas ciclo/SP son planificación, no capacidad comprometida.

| ID lógico | Ticket Jira real | Título | Épica real | Tipo | Responsable | Prioridad/etiqueta | Ciclo candidato | Versión objetivo | SP relativos | Implementación |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HU-001 | [VB-26](https://lizmonram.atlassian.net/browse/VB-26) | Registro de usuarios | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | German Alonso (alonso montero) | p0 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-002 | [VB-27](https://lizmonram.atlassian.net/browse/VB-27) | Inicio y cierre de sesión seguro | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | German Alonso (alonso montero) | p0 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-003 | [VB-28](https://lizmonram.atlassian.net/browse/VB-28) | Recuperación de contraseña | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S3 | v1.0 | 8 | Pendiente |
| HU-004 | [VB-29](https://lizmonram.atlassian.net/browse/VB-29) | Verificación de correo electrónico | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S3 | v1.0 | 5 | Pendiente |
| HU-005 | [VB-16](https://lizmonram.atlassian.net/browse/VB-16) | Protección de información privada y aislamiento entre negocios | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Story | German Alonso (alonso montero) | p0 | S1 | v0.8 | 3 | Implementada localmente; revisión pendiente |
| HU-006 | [VB-30](https://lizmonram.atlassian.net/browse/VB-30) | Crear y administrar múltiples negocios | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | Lizbeth Montero (FE/PO) | p1 | S2 | v0.9 | 2 | Implementada localmente; revisión pendiente |
| HU-007 | [VB-31](https://lizmonram.atlassian.net/browse/VB-31) | Editar información del negocio | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v0.9 | 5 | Parcial |
| HU-008 | [VB-32](https://lizmonram.atlassian.net/browse/VB-32) | Personalizar identidad comercial, logo y fotografías | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v1.0 | 8 | Pendiente |
| HU-009 | [VB-33](https://lizmonram.atlassian.net/browse/VB-33) | Gestionar lugares de atención presencial y virtual | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v1.0 | 5 | Parcial |
| HU-010 | [VB-34](https://lizmonram.atlassian.net/browse/VB-34) | Publicar, desactivar y reactivar negocios | [VB-2](https://lizmonram.atlassian.net/browse/VB-2) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v0.9 | 5 | Parcial |
| HU-011 | [VB-35](https://lizmonram.atlassian.net/browse/VB-35) | Crear servicios individuales y grupales | [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Story | German Alonso (alonso montero) | p1 | S2 | v0.9 | 2 | Implementada localmente; revisión pendiente |
| HU-012 | [VB-36](https://lizmonram.atlassian.net/browse/VB-36) | Configurar precios y moneda por servicio | [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v1.0 | 5 | Pendiente |
| HU-013 | [VB-37](https://lizmonram.atlassian.net/browse/VB-37) | Editar servicios | [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v0.9 | 5 | Parcial |
| HU-014 | [VB-38](https://lizmonram.atlassian.net/browse/VB-38) | Archivar y reactivar servicios y catálogos | [VB-3](https://lizmonram.atlassian.net/browse/VB-3) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v0.9 | 5 | Parcial |
| HU-015 | [VB-39](https://lizmonram.atlassian.net/browse/VB-39) | Configurar horarios habituales | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-016 | [VB-40](https://lizmonram.atlassian.net/browse/VB-40) | Configurar disponibilidad por fechas específicas | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-017 | [VB-41](https://lizmonram.atlassian.net/browse/VB-41) | Bloquear horarios, días y vacaciones | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-018 | [VB-42](https://lizmonram.atlassian.net/browse/VB-42) | Visualizar citas en el calendario | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-019 | [VB-43](https://lizmonram.atlassian.net/browse/VB-43) | Crear reservas manualmente | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v1.0 | 8 | Pendiente |
| HU-020 | [VB-44](https://lizmonram.atlassian.net/browse/VB-44) | Configurar reglas avanzadas de disponibilidad, anticipación, descansos y traslados | [VB-4](https://lizmonram.atlassian.net/browse/VB-4) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p2 | Futuro | v1.1 | 13 | Pendiente |
| HU-021 | [VB-19](https://lizmonram.atlassian.net/browse/VB-19) | Crear sesiones grupales con fecha, hora, duración y capacidad máxima | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-022 | [VB-45](https://lizmonram.atlassian.net/browse/VB-45) | Reservar un cupo dentro de una sesión grupal | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | German Alonso (alonso montero) | p0 | S1 | v0.8 | 3 | Implementada localmente; revisión pendiente |
| HU-023 | [VB-20](https://lizmonram.atlassian.net/browse/VB-20) | Visualizar una sesión grupal como un único evento en el calendario | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S1 | v0.8 | 5 | Parcial |
| HU-024 | [VB-46](https://lizmonram.atlassian.net/browse/VB-46) | Consultar y gestionar participantes | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | Lizbeth Montero (FE/PO) | p1 | S2 | v0.9 | 2 | Implementada localmente; revisión pendiente |
| HU-025 | [VB-47](https://lizmonram.atlassian.net/browse/VB-47) | Modificar capacidad máxima de una sesión | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v1.0 | 5 | Parcial |
| HU-026 | [VB-48](https://lizmonram.atlassian.net/browse/VB-48) | Cancelar una sesión grupal completa | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S3 | v1.0 | 8 | Pendiente |
| HU-027 | [VB-49](https://lizmonram.atlassian.net/browse/VB-49) | Registrar asistencia e inasistencia | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p2 | Futuro | v1.1 | 5 | Pendiente |
| HU-028 | [VB-50](https://lizmonram.atlassian.net/browse/VB-50) | Configurar tipos de participantes con capacidades y precios independientes | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p2 | Futuro | v1.1 | 13 | Pendiente |
| HU-029 | [VB-51](https://lizmonram.atlassian.net/browse/VB-51) | Programar sesiones grupales recurrentes | [VB-5](https://lizmonram.atlassian.net/browse/VB-5) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p2 | Futuro | v1.1 | 13 | Pendiente |
| HU-030 | [VB-52](https://lizmonram.atlassian.net/browse/VB-52) | Explorar negocios y servicios | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-031 | [VB-53](https://lizmonram.atlassian.net/browse/VB-53) | Reservar una cita individual | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-032 | [VB-21](https://lizmonram.atlassian.net/browse/VB-21) | Conservar el contexto de reserva durante registro e inicio de sesión | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-033 | [VB-54](https://lizmonram.atlassian.net/browse/VB-54) | Consultar citas próximas y anteriores | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| HU-034 | [VB-55](https://lizmonram.atlassian.net/browse/VB-55) | Cancelar una cita propia | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S3 | v1.0 | 8 | Pendiente |
| HU-035 | [VB-56](https://lizmonram.atlassian.net/browse/VB-56) | Reprogramar una cita | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S3 | v1.0 | 8 | Parcial |
| HU-036 | [VB-57](https://lizmonram.atlassian.net/browse/VB-57) | Inscribirse en una lista de espera | [VB-6](https://lizmonram.atlassian.net/browse/VB-6) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p2 | Futuro | v1.1 | 13 | Pendiente |
| HU-037 | [VB-58](https://lizmonram.atlassian.net/browse/VB-58) | Recibir confirmaciones de reserva por correo electrónico | [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p0 | S3 | v0.9 | 5 | Parcial |
| HU-038 | [VB-59](https://lizmonram.atlassian.net/browse/VB-59) | Recibir notificaciones de cancelaciones y reprogramaciones | [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S3 | v0.9 | 8 | Parcial |
| HU-039 | [VB-60](https://lizmonram.atlassian.net/browse/VB-60) | Recibir recordatorios automáticos | [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p2 | Futuro | v1.1 | 8 | Pendiente |
| HU-040 | [VB-61](https://lizmonram.atlassian.net/browse/VB-61) | Consultar notificaciones y marcarlas como leídas | [VB-7](https://lizmonram.atlassian.net/browse/VB-7) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S3 | v1.0 | 5 | Parcial |
| HU-041 | [VB-62](https://lizmonram.atlassian.net/browse/VB-62) | Utilizar la aplicación desde dispositivos móviles, tablets y escritorio | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Story | Lizbeth Montero (FE/PO) | p1 | S4 | v0.9 | 5 | Parcial |
| HU-042 | [VB-22](https://lizmonram.atlassian.net/browse/VB-22) | Utilizar toda la aplicación en español | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S1 | v0.8 | 3 | Parcial |
| HU-043 | [VB-23](https://lizmonram.atlassian.net/browse/VB-23) | Visualizar estados de carga, errores, estados vacíos y confirmaciones | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Story | Lizbeth Montero (FE/PO) | p1 | S1 | v0.8 | 3 | Parcial |
| HU-044 | [VB-63](https://lizmonram.atlassian.net/browse/VB-63) | Navegar mediante una interfaz accesible | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Story | Lizbeth Montero (FE/PO) | p1 | S4 | v0.9 | 5 | Parcial |
| HU-045 | [VB-64](https://lizmonram.atlassian.net/browse/VB-64) | Disponer de un canal de soporte | [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Story | Lizbeth Montero (FE/PO) | p0 | S4 | v0.9 | 2 | Pendiente |
| HU-046 | [VB-65](https://lizmonram.atlassian.net/browse/VB-65) | Bloquear y desbloquear clientes de un negocio | [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Story | German Alonso (alonso montero) | p1 | S2 | v0.9 | 2 | Implementada localmente; revisión pendiente |
| HU-047 | [VB-66](https://lizmonram.atlassian.net/browse/VB-66) | Administrar usuarios y negocios como super admin | [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p2 | Futuro | v1.1 | 13 | Pendiente |
| HU-048 | [VB-67](https://lizmonram.atlassian.net/browse/VB-67) | Gestionar privacidad y tratamiento de datos personales | [VB-11](https://lizmonram.atlassian.net/browse/VB-11) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p0 | S4 | v0.9 | 8 | Pendiente |
| HU-049 | [VB-68](https://lizmonram.atlassian.net/browse/VB-68) | Consultar una landing comercial | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth Montero (FE/PO) | p1 | S4 | v0.9 | 3 | Parcial |
| HU-050 | [VB-69](https://lizmonram.atlassian.net/browse/VB-69) | Compartir enlaces de reservas por WhatsApp y redes sociales | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth Montero (FE/PO) | p1 | S4 | v0.9 | 3 | Parcial |
| HU-051 | [VB-70](https://lizmonram.atlassian.net/browse/VB-70) | Generar códigos QR de reserva | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth Montero (FE/PO) | p2 | Futuro | v1.1 | 3 | Pendiente |
| HU-052 | [VB-71](https://lizmonram.atlassian.net/browse/VB-71) | Consultar estadísticas y métricas del negocio | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p1 | S2 | v1.0 | 8 | Parcial |
| HU-053 | [VB-72](https://lizmonram.atlassian.net/browse/VB-72) | Contratar y administrar planes y suscripciones | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p3 | Futuro | v1.2 | 21 | Pendiente |
| HU-054 | [VB-73](https://lizmonram.atlassian.net/browse/VB-73) | Pagar reservas en línea | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p3 | Futuro | v1.2 | 21 | Pendiente |
| HU-055 | [VB-74](https://lizmonram.atlassian.net/browse/VB-74) | Sincronizar calendarios externos | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p2 | Futuro | v1.1 | 13 | Pendiente |
| HU-056 | [VB-75](https://lizmonram.atlassian.net/browse/VB-75) | Administrar colaboradores y agendas independientes | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p3 | Futuro | v2.0 | 21 | Pendiente |
| HU-057 | [VB-76](https://lizmonram.atlassian.net/browse/VB-76) | Utilizar un asistente inteligente para gestionar reservas | [VB-12](https://lizmonram.atlassian.net/browse/VB-12) | Story | Lizbeth PO; subtareas FE Lizbeth / BE German | p3 | Futuro | v2.0 | 21 | Pendiente |
| TECH-001 | [VB-14](https://lizmonram.atlassian.net/browse/VB-14) | Consolidar una versión reproducible del repositorio | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S1 | v0.8 | 3 | Parcial |
| TECH-002 | [VB-13](https://lizmonram.atlassian.net/browse/VB-13) | Actualizar dependencias y corregir vulnerabilidades | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Task | German Alonso (alonso montero) | p0 | S1 | v0.8 | 2 | Implementada localmente; revisión pendiente |
| TECH-003 | [VB-17](https://lizmonram.atlassian.net/browse/VB-17) | Implementar validaciones de API | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Task | German Alonso (alonso montero) | p0 | S1 | v0.8 | 3 | Implementada localmente; revisión pendiente |
| TECH-004 | [VB-18](https://lizmonram.atlassian.net/browse/VB-18) | Implementar rate limiting y protección CSRF | [VB-1](https://lizmonram.atlassian.net/browse/VB-1) | Task | German Alonso (alonso montero) | p0 | S1 | v0.8 | 5 | Parcial |
| TECH-005 | [VB-77](https://lizmonram.atlassian.net/browse/VB-77) | Configurar Neon PostgreSQL | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S2 | v0.9 | 5 | No verificada externamente |
| TECH-006 | [VB-78](https://lizmonram.atlassian.net/browse/VB-78) | Implementar migraciones versionadas de Prisma | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S2 | v0.9 | 8 | Pendiente |
| TECH-007 | [VB-79](https://lizmonram.atlassian.net/browse/VB-79) | Configurar backups y comprobar restauración | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S2 | v0.9 | 5 | No verificada externamente |
| TECH-008 | [VB-80](https://lizmonram.atlassian.net/browse/VB-80) | Configurar Vercel | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S4 | v0.9 | 5 | No verificada externamente |
| TECH-009 | [VB-81](https://lizmonram.atlassian.net/browse/VB-81) | Separar desarrollo, staging y producción | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S2 | v0.9 | 3 | Parcial |
| TECH-010 | [VB-82](https://lizmonram.atlassian.net/browse/VB-82) | Implementar CI/CD | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S4 | v0.9 | 5 | Parcial |
| TECH-011 | [VB-83](https://lizmonram.atlassian.net/browse/VB-83) | Configurar Resend | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S3 | v0.9 | 5 | Parcial |
| TECH-012 | [VB-84](https://lizmonram.atlassian.net/browse/VB-84) | Configurar HTTPS y cabeceras de seguridad | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S4 | v0.9 | 3 | Parcial |
| TECH-013 | [VB-85](https://lizmonram.atlassian.net/browse/VB-85) | Implementar monitoreo, logs y alertas | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S4 | v0.9 | 5 | Parcial |
| TECH-014 | [VB-86](https://lizmonram.atlassian.net/browse/VB-86) | Preparar procedimiento de rollback | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S4 | v0.9 | 3 | Parcial |
| TECH-015 | [VB-87](https://lizmonram.atlassian.net/browse/VB-87) | Optimizar consultas y paginación | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p1 | S4 | v0.9 | 5 | Parcial |
| TECH-016 | [VB-88](https://lizmonram.atlassian.net/browse/VB-88) | Validar concurrencia, transacciones y pooling en Neon | [VB-9](https://lizmonram.atlassian.net/browse/VB-9) | Task | German Alonso (alonso montero) | p0 | S4 | v0.9 | 5 | Parcial |
| QA-001 | [VB-89](https://lizmonram.atlassian.net/browse/VB-89) | Pruebas de autenticación y autorización | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | German Alonso (alonso montero) | p0 | S5 | v0.9 | 3 | Parcial |
| QA-002 | [VB-90](https://lizmonram.atlassian.net/browse/VB-90) | Pruebas de aislamiento entre negocios | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | German Alonso (alonso montero) | p0 | S5 | v0.9 | 3 | Parcial |
| QA-003 | [VB-91](https://lizmonram.atlassian.net/browse/VB-91) | Pruebas de reservas individuales | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | German Alonso (alonso montero) | p0 | S5 | v0.9 | 3 | Parcial |
| QA-004 | [VB-92](https://lizmonram.atlassian.net/browse/VB-92) | Pruebas de concurrencia y capacidad grupal | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | German Alonso (alonso montero) | p0 | S1 | v0.8 | 3 | Parcial |
| QA-005 | [VB-93](https://lizmonram.atlassian.net/browse/VB-93) | Pruebas end-to-end del owner | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | Lizbeth Montero (FE/PO) | p0 | S5 | v0.9 | 5 | Parcial |
| QA-006 | [VB-94](https://lizmonram.atlassian.net/browse/VB-94) | Pruebas end-to-end del cliente | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | Lizbeth Montero (FE/PO) | p0 | S5 | v0.9 | 5 | Parcial |
| QA-007 | [VB-95](https://lizmonram.atlassian.net/browse/VB-95) | Pruebas de rendimiento | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | German Alonso (alonso montero) | p0 | S4 | v0.9 | 5 | No verificada externamente |
| QA-008 | [VB-24](https://lizmonram.atlassian.net/browse/VB-24) | Pruebas responsive y accesibilidad | [VB-8](https://lizmonram.atlassian.net/browse/VB-8) | Task | Lizbeth Montero (FE/PO) | p1 | S4 | v0.9 | 5 | Parcial |
| QA-009 | [VB-96](https://lizmonram.atlassian.net/browse/VB-96) | Validar entrega real de correos | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | German Alonso (alonso montero) | p0 | S3 | v0.9 | 3 | No verificada externamente |
| QA-010 | [VB-97](https://lizmonram.atlassian.net/browse/VB-97) | Validar backups y recuperación | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | German Alonso (alonso montero) | p0 | S5 | v0.9 | 3 | No verificada externamente |
| QA-011 | [VB-98](https://lizmonram.atlassian.net/browse/VB-98) | Validar políticas y privacidad | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | Lizbeth Montero (FE/PO) | p0 | S4 | v0.9 | 3 | Pendiente |
| QA-012 | [VB-99](https://lizmonram.atlassian.net/browse/VB-99) | Aprobar release de beta privada | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | Lizbeth Montero (FE/PO) | p0 | S5 | v0.9 | 2 | Pendiente |
| QA-013 | [VB-100](https://lizmonram.atlassian.net/browse/VB-100) | Incorporar los primeros cinco profesionales | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | Lizbeth Montero (FE/PO) | p1 | S5 | v0.9 | 5 | Pendiente |
| QA-014 | [VB-101](https://lizmonram.atlassian.net/browse/VB-101) | Recopilar feedback y registrar bugs | [VB-10](https://lizmonram.atlassian.net/browse/VB-10) | Task | Lizbeth Montero (FE/PO) | p1 | S5 | v0.9 | 3 | Pendiente |

## Subtareas reales

Cada pareja está bajo su Story; BE bloquea FE para integración tras contrato acordado. P2/P3 permanecen fuera de la selección inicial. La estimación del padre engloba las dos subtareas; no sumarla otra vez.

| HU | Padre real | BE — German Alonso | FE — Lizbeth | Prioridad | Ciclo candidato |
| --- | --- | --- | --- | --- | --- |
| HU-003 | [VB-28](https://lizmonram.atlassian.net/browse/VB-28) | [VB-102](https://lizmonram.atlassian.net/browse/VB-102) | [VB-103](https://lizmonram.atlassian.net/browse/VB-103) | p1 | S3 |
| HU-004 | [VB-29](https://lizmonram.atlassian.net/browse/VB-29) | [VB-104](https://lizmonram.atlassian.net/browse/VB-104) | [VB-105](https://lizmonram.atlassian.net/browse/VB-105) | p1 | S3 |
| HU-007 | [VB-31](https://lizmonram.atlassian.net/browse/VB-31) | [VB-106](https://lizmonram.atlassian.net/browse/VB-106) | [VB-107](https://lizmonram.atlassian.net/browse/VB-107) | p1 | S2 |
| HU-008 | [VB-32](https://lizmonram.atlassian.net/browse/VB-32) | [VB-108](https://lizmonram.atlassian.net/browse/VB-108) | [VB-109](https://lizmonram.atlassian.net/browse/VB-109) | p1 | S2 |
| HU-009 | [VB-33](https://lizmonram.atlassian.net/browse/VB-33) | [VB-110](https://lizmonram.atlassian.net/browse/VB-110) | [VB-111](https://lizmonram.atlassian.net/browse/VB-111) | p1 | S2 |
| HU-010 | [VB-34](https://lizmonram.atlassian.net/browse/VB-34) | [VB-112](https://lizmonram.atlassian.net/browse/VB-112) | [VB-113](https://lizmonram.atlassian.net/browse/VB-113) | p1 | S2 |
| HU-012 | [VB-36](https://lizmonram.atlassian.net/browse/VB-36) | [VB-114](https://lizmonram.atlassian.net/browse/VB-114) | [VB-115](https://lizmonram.atlassian.net/browse/VB-115) | p1 | S2 |
| HU-013 | [VB-37](https://lizmonram.atlassian.net/browse/VB-37) | [VB-116](https://lizmonram.atlassian.net/browse/VB-116) | [VB-117](https://lizmonram.atlassian.net/browse/VB-117) | p1 | S2 |
| HU-014 | [VB-38](https://lizmonram.atlassian.net/browse/VB-38) | [VB-118](https://lizmonram.atlassian.net/browse/VB-118) | [VB-119](https://lizmonram.atlassian.net/browse/VB-119) | p1 | S2 |
| HU-019 | [VB-43](https://lizmonram.atlassian.net/browse/VB-43) | [VB-120](https://lizmonram.atlassian.net/browse/VB-120) | [VB-121](https://lizmonram.atlassian.net/browse/VB-121) | p1 | S2 |
| HU-020 | [VB-44](https://lizmonram.atlassian.net/browse/VB-44) | [VB-122](https://lizmonram.atlassian.net/browse/VB-122) | [VB-123](https://lizmonram.atlassian.net/browse/VB-123) | p2 | Futuro |
| HU-023 | [VB-20](https://lizmonram.atlassian.net/browse/VB-20) | [VB-124](https://lizmonram.atlassian.net/browse/VB-124) | [VB-125](https://lizmonram.atlassian.net/browse/VB-125) | p1 | S1 |
| HU-025 | [VB-47](https://lizmonram.atlassian.net/browse/VB-47) | [VB-126](https://lizmonram.atlassian.net/browse/VB-126) | [VB-127](https://lizmonram.atlassian.net/browse/VB-127) | p1 | S2 |
| HU-026 | [VB-48](https://lizmonram.atlassian.net/browse/VB-48) | [VB-128](https://lizmonram.atlassian.net/browse/VB-128) | [VB-129](https://lizmonram.atlassian.net/browse/VB-129) | p1 | S3 |
| HU-027 | [VB-49](https://lizmonram.atlassian.net/browse/VB-49) | [VB-130](https://lizmonram.atlassian.net/browse/VB-130) | [VB-131](https://lizmonram.atlassian.net/browse/VB-131) | p2 | Futuro |
| HU-028 | [VB-50](https://lizmonram.atlassian.net/browse/VB-50) | [VB-132](https://lizmonram.atlassian.net/browse/VB-132) | [VB-133](https://lizmonram.atlassian.net/browse/VB-133) | p2 | Futuro |
| HU-029 | [VB-51](https://lizmonram.atlassian.net/browse/VB-51) | [VB-134](https://lizmonram.atlassian.net/browse/VB-134) | [VB-135](https://lizmonram.atlassian.net/browse/VB-135) | p2 | Futuro |
| HU-034 | [VB-55](https://lizmonram.atlassian.net/browse/VB-55) | [VB-136](https://lizmonram.atlassian.net/browse/VB-136) | [VB-137](https://lizmonram.atlassian.net/browse/VB-137) | p1 | S3 |
| HU-035 | [VB-56](https://lizmonram.atlassian.net/browse/VB-56) | [VB-138](https://lizmonram.atlassian.net/browse/VB-138) | [VB-139](https://lizmonram.atlassian.net/browse/VB-139) | p1 | S3 |
| HU-036 | [VB-57](https://lizmonram.atlassian.net/browse/VB-57) | [VB-140](https://lizmonram.atlassian.net/browse/VB-140) | [VB-141](https://lizmonram.atlassian.net/browse/VB-141) | p2 | Futuro |
| HU-037 | [VB-58](https://lizmonram.atlassian.net/browse/VB-58) | [VB-142](https://lizmonram.atlassian.net/browse/VB-142) | [VB-143](https://lizmonram.atlassian.net/browse/VB-143) | p0 | S3 |
| HU-038 | [VB-59](https://lizmonram.atlassian.net/browse/VB-59) | [VB-144](https://lizmonram.atlassian.net/browse/VB-144) | [VB-145](https://lizmonram.atlassian.net/browse/VB-145) | p1 | S3 |
| HU-039 | [VB-60](https://lizmonram.atlassian.net/browse/VB-60) | [VB-146](https://lizmonram.atlassian.net/browse/VB-146) | [VB-147](https://lizmonram.atlassian.net/browse/VB-147) | p2 | Futuro |
| HU-040 | [VB-61](https://lizmonram.atlassian.net/browse/VB-61) | [VB-148](https://lizmonram.atlassian.net/browse/VB-148) | [VB-149](https://lizmonram.atlassian.net/browse/VB-149) | p1 | S3 |
| HU-042 | [VB-22](https://lizmonram.atlassian.net/browse/VB-22) | [VB-150](https://lizmonram.atlassian.net/browse/VB-150) | [VB-151](https://lizmonram.atlassian.net/browse/VB-151) | p1 | S1 |
| HU-047 | [VB-66](https://lizmonram.atlassian.net/browse/VB-66) | [VB-152](https://lizmonram.atlassian.net/browse/VB-152) | [VB-153](https://lizmonram.atlassian.net/browse/VB-153) | p2 | Futuro |
| HU-048 | [VB-67](https://lizmonram.atlassian.net/browse/VB-67) | [VB-154](https://lizmonram.atlassian.net/browse/VB-154) | [VB-155](https://lizmonram.atlassian.net/browse/VB-155) | p0 | S4 |
| HU-052 | [VB-71](https://lizmonram.atlassian.net/browse/VB-71) | [VB-156](https://lizmonram.atlassian.net/browse/VB-156) | [VB-157](https://lizmonram.atlassian.net/browse/VB-157) | p1 | S2 |
| HU-053 | [VB-72](https://lizmonram.atlassian.net/browse/VB-72) | [VB-158](https://lizmonram.atlassian.net/browse/VB-158) | [VB-159](https://lizmonram.atlassian.net/browse/VB-159) | p3 | Futuro |
| HU-054 | [VB-73](https://lizmonram.atlassian.net/browse/VB-73) | [VB-160](https://lizmonram.atlassian.net/browse/VB-160) | [VB-161](https://lizmonram.atlassian.net/browse/VB-161) | p3 | Futuro |
| HU-055 | [VB-74](https://lizmonram.atlassian.net/browse/VB-74) | [VB-162](https://lizmonram.atlassian.net/browse/VB-162) | [VB-163](https://lizmonram.atlassian.net/browse/VB-163) | p2 | Futuro |
| HU-056 | [VB-75](https://lizmonram.atlassian.net/browse/VB-75) | [VB-164](https://lizmonram.atlassian.net/browse/VB-164) | [VB-165](https://lizmonram.atlassian.net/browse/VB-165) | p3 | Futuro |
| HU-057 | [VB-76](https://lizmonram.atlassian.net/browse/VB-76) | [VB-166](https://lizmonram.atlassian.net/browse/VB-166) | [VB-167](https://lizmonram.atlassian.net/browse/VB-167) | p3 | Futuro |

## Tickets complementarios y preservación

- [VB-13](https://lizmonram.atlassian.net/browse/VB-13) es TECH-002 canónico. [VB-15](https://lizmonram.atlassian.net/browse/VB-15) se conserva íntegro con relación **Duplicate → VB-13**, sin cierre ni reasignación. No se creó otro duplicado.
- [VB-25](https://lizmonram.atlassian.net/browse/VB-25) mantiene su clave, tipo y épica VB-5; coordina contrato de grupos y la cola mínima Sprint 1. Responsable Lizbeth, contraparte German Alonso. La implementación corresponde a HU-023/VB-20 y sus dos subtareas.
- VB-1…VB-12 conservaron nombre, descripción, estado, prioridad y responsables. Todos los tickets iniciales VB-1…VB-26 siguen presentes.
- Las descripciones anteriores de los 13 canónicos/coordinación se conservaron como sección histórica HTML y se añadieron criterios actuales. No se escribieron comentarios ni adjuntos. El contenido anterior se comparó por texto contra la lectura final.

## Sprint 1 preparado, sin inicio

El board68 devuelve 400 «El tablero no admite sprints». **No existe un sprint nativo creado por esta actividad ni se inventa sprintId.** Se preparó en Jira la cola mínima con `sprint-1-ready`: nueve padres y dos subtareas de HU-023. VB-25 contiene la lista y el objetivo; SPRINT_PLAN.md identifica claves reales. Habilitar sprints en la configuración del proyecto requiere una acción posterior de administración; no se cambió el tablero ni se inició otro. `sprint-1-candidate` incluye extras y recorridos de regresión, no compromiso.

No hay fechas ni capacidad semanal confirmadas. No iniciar trabajo de todos los candidatos como si cupieran en dos semanas.

## Campos nativos y limitaciones comprobadas

- Prioridades Highest/High/Medium/Low para p0/p1/p2/p3 verificadas en los 87 padres y 66 subtareas; etiquetas conservan la clasificación. Aunque la metadata de creación no exponía prioridad de subtarea, **la edición nativa posterior sí funcionó** y se comprobó por lectura.
- Versiones **v0.8 ID10000** y **v0.9 ID10001**, ambas released=false/archived=false y sin fechas. **fixVersions sí fue editable** pese a no aparecer en metadata de creación: aplicado y verificado a los 62 padres destinados a v0.8/v0.9 y sus subtareas correspondientes. Objetivos v1.0/v1.1/v1.2/v2.0 permanecen en descripción; no se crearon ni publicaron esas versiones.
- Story Points/Original Estimate no expuestos en metadata consultada; tamaños relativos en descripción, sin inventar customfield IDs ni crear campos. Sin compromiso de capacidad.
- No existe Code Review; no se cambió workflow ni se usó Listo para representar revisión. No se ejecutó ninguna transición.
- OAuth autorizado con write:jira:agent-interface además de lectura/búsqueda. Las herramientas de escritura se habilitaron solo en el cliente temporal; la allowlist persistente personal no se amplió. El runner local restringió operaciones al proyecto VB; executeDestructive se utilizó únicamente para **crear versiones sin publicar**, pues así clasifica Atlassian esa operación. No se solicitaron scopes delete/manage, ni se llamaron operaciones de borrado/release/start/close.

## Evidencias y trazabilidad

[Informe final](INFORME_JIRA_BACKLOG.md), [snapshot mínimo posterior](docs/jira/JIRA_RESULTADOS_2026-11-30.json), [propuesta aprobada](docs/archive/JIRA_MAPPING_FASE_B.md), [snapshot anterior](docs/jira/JIRA_INVENTARIO_2026-11-30.json). El JSON de resultados incluye claves reales, jerarquía, responsables, estados, prioridades, versiones, etiquetas, enlaces y hash de descripción, sin correos ni credenciales. Jira contiene los criterios completos.

Validación: lectura inmediata tras cada creación/edición; lectura de la relación y dirección tras cada enlace; reconsulta global paginada al terminar; unicidad de IDs lógicos, conteos, épicas, responsables, prioridades, versiones, criterios, preservación y cola inicial comprobados por script. No se ejecutaron pruebas de aplicación ni se tocó una base de datos.


## Corrección de trazabilidad PR #11 (2026-12-14)

- Por la revisión de German y la autorización de la propietaria, la implementación de recuperación de reservas del commit `a4eaa13` se asocia a **VB-23 / HU-043** (estados, errores y recuperación). Incluye `app/(app)/services/[id]/page.tsx`, `BookingAvailabilityFeedback.tsx` y `tests/public-recovery.test.ts`.
- **VB-94 / QA-006** mantiene el recorrido y su evidencia de pruebas; no es el ticket de implementación de esa recuperación.
- El SHA y el mensaje publicados se conservan. La correspondencia correcta se registra aquí y en el informe de correcciones, sin rebase, cambios a Jira ni modificación remota del PR en esta fase.
- La PO aprobó expresamente el 2026-12-14 el alcance frontend de **Lista**, **Ir a fecha** y **rangos inclusivos de hasta 62 días**. No cambia los contratos de API, límites ni criterios de release.

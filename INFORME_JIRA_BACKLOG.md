# Informe final — organización del Product Backlog en Jira

**Actualización posterior — Sprint 1 nativo (2026-11-30):** se habilitaron Sprints en Funciones de Virtual Buddy. Jira creó automáticamente **VB Sprint 1, ID35, board68**; se reutilizó sin duplicarlo. Se añadieron los nueve padres preparados: VB-13, VB-14, VB-16, VB-17, VB-19, VB-20, VB-21, VB-25 y VB-92. VB-20 conserva sus subtareas VB-124/125. Estado verificado **future**, sin fechas ni inicio; responsables y estados Por hacer conservados. [Abrir backlog](https://lizmonram.atlassian.net/jira/software/projects/VB/boards/68/backlog). Evidencia: [SPRINT_1_2026-11-30.json](docs/jira/SPRINT_1_2026-11-30.json). Las menciones anteriores al error «no admite sprints» describen el estado previo a esta habilitación, ya resuelta.

Fecha: 2026-11-30, Costa Rica. Proyecto [Virtual Buddy / VB](https://lizmonram.atlassian.net/jira/software/projects/VB/boards/68), ID10067. Plan aprobado expresamente por la propietaria; fase C ejecutada y fase D verificada mediante Atlassian MCP oficial/OAuth. Sin cambios de código, base de datos o despliegues.

## Resultado real

| Elemento | Antes | Después |
| --- | ---: | ---: |
| Épicas | 12 | 12 |
| Stories | 1 | 57 |
| TECH canónicas | objetivos mezclados en Tasks existentes | 16 |
| QA canónicas | objetivo de QA-008 en VB-24 | 14 |
| Tasks complementarias preservadas | VB-15 y VB-25 | 2 |
| Subtareas | 0 | 66 |
| Total tickets | 26 | 167 |

**141 tickets creados:** 50 Stories +12 TECH +13 QA +66 subtareas. **12 canónicos reutilizados**, más VB-25: **13 existentes con campos/descripciones completados**. VB-15 conservó sus campos íntegros y recibió solo relación Duplicate hacia VB-13. Las 12 épicas conservaron sus campos. Seis conversiones Task→Story conservaron clave/historial. **184 relaciones verificadas:** 182 Blocks, una Duplicate y una Relates. Ningún duplicado lógico nuevo: 87 IDs canónicos únicos, uno por padre.

Los 167 tickets permanecen en Por hacer; no se ejecutaron transiciones. No hay tickets marcados Done por confundir implementación local con revisión/aceptación. No se escribieron comentarios ni adjuntos; descripciones previas preservadas y comparadas por contenido. Jira sigue siendo la fuente oficial de seguimiento.

## Responsables

Lizbeth Montero: FE/Product Owner; cuenta 712020:e352c4bb-716a-44db-bc21-92411ad0e14e. German Alonso: BE; cuenta Jira alonso montero, 557058:c87bdf86-d13e-4f4f-b962-97ff5be3b90c, confirmada explícitamente por la propietaria.

Distribución funcional de padres: 25 FE, 29 BE, 33 compartidos. En los compartidos, padre asignado a Lizbeth como PO y parejas FE/BE con una persona por subtarea. Distribución real del inventario completo: **92 Lizbeth, 63 German Alonso, 12 sin asignación** (las 12 épicas preservadas; VB-15 ya estaba asignado a German en la lectura previa y se conservó). Ambos revisan QA y releases; esto no concede roles nuevos en la aplicación.

## Sprint 1 preparado sin iniciar



[Abrir selección en Jira](https://lizmonram.atlassian.net/issues/?jql=project%20%3D%20VB%20AND%20labels%20%3D%20%22sprint-1-ready%22%20ORDER%20BY%20priority%20DESC%2C%20key%20ASC). Nueve padres y dos subtareas; selección revisable, sin sprintId, fechas ni inicio.

| ID | Ticket real | Responsable |
| --- | --- | --- |
| TECH-001 | [VB-14](https://lizmonram.atlassian.net/browse/VB-14) | German Alonso (alonso montero) |
| TECH-002 | [VB-13](https://lizmonram.atlassian.net/browse/VB-13) | German Alonso (alonso montero) |
| HU-005 | [VB-16](https://lizmonram.atlassian.net/browse/VB-16) | German Alonso (alonso montero) |
| TECH-003 | [VB-17](https://lizmonram.atlassian.net/browse/VB-17) | German Alonso (alonso montero) |
| HU-021 | [VB-19](https://lizmonram.atlassian.net/browse/VB-19) | Lizbeth Montero (FE/PO) |
| HU-032 | [VB-21](https://lizmonram.atlassian.net/browse/VB-21) | Lizbeth Montero (FE/PO) |
| HU-023 | [VB-20](https://lizmonram.atlassian.net/browse/VB-20) | Lizbeth PO; subtareas FE Lizbeth / BE German |
| QA-004 | [VB-92](https://lizmonram.atlassian.net/browse/VB-92) | German Alonso (alonso montero) |
| Coordinación | [VB-25](https://lizmonram.atlassian.net/browse/VB-25) | Lizbeth PO/FE con German BE |

Subtareas de HU-023: [VB-124](https://lizmonram.atlassian.net/browse/VB-124) (BE) y [VB-125](https://lizmonram.atlassian.net/browse/VB-125) (FE). La etiqueta no inicia un sprint.


El tablero actual no admite sprints (respuesta 400 verificada de nuevo). Por ello se preparó selección mediante etiquetas y descripción VB-25, **sin crear sprint nativo**. Para convertirla en sprint de Jira debe habilitarse esa función del proyecto por administración; no se alteró board/workflow. Capacidad e inicio siguen sin confirmar. Extras sprint-1-candidate son candidatos, no trabajo comprometido. P2/P3 permanecen fuera de la selección inicial.

## Dependencias y coordinación

Se crearon los 149 enlaces Blocks entre padres de la propuesta, 33 BE→FE, Relates VB-25↔VB-20 y Duplicate VB-15→VB-13. Acordar contrato BE antes de integrar UI; no reconstruir motor ni inferir participantes/capacidad. Cadena operativa: entornos→Neon→migraciones→backup/restore; correo real→confirmaciones→QA entrega; infraestructura/pool→concurrencia/carga; QA crítica→aprobación beta→cinco profesionales→feedback.

Los enlaces representan dependencias de aceptación/verificación además de implementación: los módulos ya construidos se revisan, no se rehacen. El estado Jira no se movió durante esta organización.

## P0 y bloqueantes de lanzamiento

33 padres clasificados P0. Esto **no significa 33 fallos abiertos**: algunos están implementados localmente y necesitan revisión/validación del release. Prioridades nativas y etiquetas comprobadas; no se confunde planificación con resultado operativo.

| ID | Jira real | Objetivo | Evidencia de implementación |
| --- | --- | --- | --- |
| HU-001 | [VB-26](https://lizmonram.atlassian.net/browse/VB-26) | Registro de usuarios | Implementada localmente; revisión pendiente |
| HU-002 | [VB-27](https://lizmonram.atlassian.net/browse/VB-27) | Inicio y cierre de sesión seguro | Implementada localmente; revisión pendiente |
| HU-005 | [VB-16](https://lizmonram.atlassian.net/browse/VB-16) | Protección de información privada y aislamiento entre negocios | Implementada localmente; revisión pendiente |
| HU-022 | [VB-45](https://lizmonram.atlassian.net/browse/VB-45) | Reservar un cupo dentro de una sesión grupal | Implementada localmente; revisión pendiente |
| HU-037 | [VB-58](https://lizmonram.atlassian.net/browse/VB-58) | Recibir confirmaciones de reserva por correo electrónico | Parcial |
| HU-045 | [VB-64](https://lizmonram.atlassian.net/browse/VB-64) | Disponer de un canal de soporte | Pendiente |
| HU-048 | [VB-67](https://lizmonram.atlassian.net/browse/VB-67) | Gestionar privacidad y tratamiento de datos personales | Pendiente |
| TECH-001 | [VB-14](https://lizmonram.atlassian.net/browse/VB-14) | Consolidar una versión reproducible del repositorio | Parcial |
| TECH-002 | [VB-13](https://lizmonram.atlassian.net/browse/VB-13) | Actualizar dependencias y corregir vulnerabilidades | Implementada localmente; revisión pendiente |
| TECH-003 | [VB-17](https://lizmonram.atlassian.net/browse/VB-17) | Implementar validaciones de API | Implementada localmente; revisión pendiente |
| TECH-004 | [VB-18](https://lizmonram.atlassian.net/browse/VB-18) | Implementar rate limiting y protección CSRF | Parcial |
| TECH-005 | [VB-77](https://lizmonram.atlassian.net/browse/VB-77) | Configurar Neon PostgreSQL | No verificada externamente |
| TECH-006 | [VB-78](https://lizmonram.atlassian.net/browse/VB-78) | Implementar migraciones versionadas de Prisma | Pendiente |
| TECH-007 | [VB-79](https://lizmonram.atlassian.net/browse/VB-79) | Configurar backups y comprobar restauración | No verificada externamente |
| TECH-008 | [VB-80](https://lizmonram.atlassian.net/browse/VB-80) | Configurar Vercel | No verificada externamente |
| TECH-009 | [VB-81](https://lizmonram.atlassian.net/browse/VB-81) | Separar desarrollo, staging y producción | Parcial |
| TECH-010 | [VB-82](https://lizmonram.atlassian.net/browse/VB-82) | Implementar CI/CD | Parcial |
| TECH-011 | [VB-83](https://lizmonram.atlassian.net/browse/VB-83) | Configurar Resend | Parcial |
| TECH-012 | [VB-84](https://lizmonram.atlassian.net/browse/VB-84) | Configurar HTTPS y cabeceras de seguridad | Parcial |
| TECH-013 | [VB-85](https://lizmonram.atlassian.net/browse/VB-85) | Implementar monitoreo, logs y alertas | Parcial |
| TECH-014 | [VB-86](https://lizmonram.atlassian.net/browse/VB-86) | Preparar procedimiento de rollback | Parcial |
| TECH-016 | [VB-88](https://lizmonram.atlassian.net/browse/VB-88) | Validar concurrencia, transacciones y pooling en Neon | Parcial |
| QA-001 | [VB-89](https://lizmonram.atlassian.net/browse/VB-89) | Pruebas de autenticación y autorización | Parcial |
| QA-002 | [VB-90](https://lizmonram.atlassian.net/browse/VB-90) | Pruebas de aislamiento entre negocios | Parcial |
| QA-003 | [VB-91](https://lizmonram.atlassian.net/browse/VB-91) | Pruebas de reservas individuales | Parcial |
| QA-004 | [VB-92](https://lizmonram.atlassian.net/browse/VB-92) | Pruebas de concurrencia y capacidad grupal | Parcial |
| QA-005 | [VB-93](https://lizmonram.atlassian.net/browse/VB-93) | Pruebas end-to-end del owner | Parcial |
| QA-006 | [VB-94](https://lizmonram.atlassian.net/browse/VB-94) | Pruebas end-to-end del cliente | Parcial |
| QA-007 | [VB-95](https://lizmonram.atlassian.net/browse/VB-95) | Pruebas de rendimiento | No verificada externamente |
| QA-009 | [VB-96](https://lizmonram.atlassian.net/browse/VB-96) | Validar entrega real de correos | No verificada externamente |
| QA-010 | [VB-97](https://lizmonram.atlassian.net/browse/VB-97) | Validar backups y recuperación | No verificada externamente |
| QA-011 | [VB-98](https://lizmonram.atlassian.net/browse/VB-98) | Validar políticas y privacidad | Pendiente |
| QA-012 | [VB-99](https://lizmonram.atlassian.net/browse/VB-99) | Aprobar release de beta privada | Pendiente |

Los bloqueantes restantes principales son infraestructura real, migraciones actualizadas, restauración, entrega real de correo, proxy/HTTPS/rate limiting del destino, monitoreo/rollback, privacidad/soporte y QA final. Recuperación/cancelación propia deben completarse antes de apertura sin acompañamiento; piloto con proceso manual solo por decisión de producto explícita.

## Versiones, campos y limitaciones MCP

- v0.8 ID10000 y v0.9 ID10001 creadas **sin publicar**, sin archivar y sin fechas. Se releyeron ambas; no se crearon versiones futuras. fixVersions nativo aplicado a 62 padres v0.8/v0.9 y sus subtareas correspondientes. Otros objetivos se conservan en descripción.
- Metadata inicial no exponía fixVersions o prioridad de subtarea, pero la edición posterior sí los admitió y fueron verificados. No confundir metadata de creación con permisos de edición.
- Story Points/Original Estimate no expuestos: SP relativos en descripción, sin campos inventados ni estimaciones horarias falsas. Sprint 1 carece de objeto nativo por configuración del board. No existe Code Review y no se modificó workflow.
- OAuth añadió escritura de Jira; no scopes delete/manage. El cliente temporal restringió mutaciones a VB y a operaciones aprobadas. Atlassian clasifica gestión de versiones como executeDestructive; se utilizó **solo action=create, released=false**. No hubo borrados, release, start ni close. La allowlist persistente personal de Codex no fue ampliada.

## Verificación y archivos

Lectura inmediata de cada ticket tras creación/edición; comprobación de cada enlace con su dirección; reconsulta global paginada al terminar. Script verificó conteos, unicidad, tipo, épica/padre, responsables, prioridad, etiquetas, fixVersions, criterios de aceptación y preservación de contenido. Lectura anterior mínima en [snapshot previo a ejecución](docs/jira/JIRA_ANTES_EJECUCION_2026-11-30.json). Datos actuales mínimos y hashes en [snapshot posterior](docs/jira/JIRA_RESULTADOS_2026-11-30.json); mapeo completo de 87 padres y 66 subtareas con enlaces reales en [JIRA_MAPPING.md](JIRA_MAPPING.md).

Documentos actualizados: PRODUCT_BACKLOG.md, SPRINT_PLAN.md, JIRA_MAPPING.md, JIRA_INTEGRACION.md, RELEASE_PLAN.md, DEFINITION_OF_DONE.md, AGENTS.md y MEMORY.md local. La propuesta aprobada se conserva en docs/archive/JIRA_MAPPING_FASE_B.md. BUSINESS_RULES.md y API_CONTRACTS.md mantienen reglas/contratos efectivos: esta organización no implementa sus propuestas ni autoriza cambiar negocio.

No se ejecutaron tests de aplicación ni se modificó fuente, Prisma, dependencias, infraestructura o bases. Validaciones documentales y git diff --check corresponden a esta actividad. Los resultados previos de 42 tests/audit/build permanecen históricos; no se presentan como nueva ejecución.

## Pendientes operativos

Habilitar sprints si se desea objeto nativo; acordar fechas y capacidad antes de compromiso; configurar revisión con aprobación; resolver decisiones comerciales indicadas en BUSINESS_RULES.md antes de implementarlas; ejecutar cada ticket por su alcance y no publicar beta sin gates y autorización. No se requiere crear manualmente el backlog: sus tickets y relaciones ya existen en Jira.

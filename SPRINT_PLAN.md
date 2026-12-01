# Plan de cinco ciclos — organización aprobada, capacidad por acordar

**Actualización posterior — Sprint 1 nativo (2026-11-30):** se habilitaron Sprints en Funciones de Virtual Buddy. Jira creó automáticamente **VB Sprint 1, ID35, board68**; se reutilizó sin duplicarlo. Se añadieron los nueve padres preparados: VB-13, VB-14, VB-16, VB-17, VB-19, VB-20, VB-21, VB-25 y VB-92. VB-20 conserva sus subtareas VB-124/125. Estado verificado **future**, sin fechas ni inicio; responsables y estados Por hacer conservados. [Abrir backlog](https://lizmonram.atlassian.net/jira/software/projects/VB/boards/68/backlog). Evidencia: [SPRINT_1_2026-11-30.json](docs/jira/SPRINT_1_2026-11-30.json). Las menciones anteriores al error «no admite sprints» describen el estado previo a esta habilitación, ya resuelta.

**Resultado de organización en Jira (2026-11-30):** responsables confirmados Lizbeth FE/PO y German Alonso (alonso montero) BE. Cola mínima identificada con sprint-1-ready, sin inicio; La limitación de board68 se resolvió posteriormente: Sprint1 nativo ID35, estado future. Claves de la selección en el bloque siguiente. La planificación de cinco ciclos permanece candidata, sin fechas/capacidad comprometidas. Las menciones históricas a identidad pendiente en el texto original quedan sustituidas por esta confirmación.

Fecha: 2026-11-30. Fuente oficial futura de seguimiento: Jira VB. Este documento conserva la planificación aprobada y las claves reales; **Sprint 1 ya existe nativamente (ID35) y no está iniciado**, sin fechas ni capacidad comprometida. S2…S5 permanecen ciclos lógicos propuestos de dos semanas, sin sprintId.

## Capacidad y selección

Identidades confirmadas: Lizbeth Montero FE/PO y German Alonso, cuenta alonso montero, BE. Las asignaciones aprobadas ya se aplicaron. Siguen pendientes horas semanales disponibles y fecha de inicio. Ambos revisan código y QA; cada subtarea tiene una sola persona responsable una vez confirmada.

La tabla completa de JIRA_MAPPING.md muestra **ventanas candidatas**, no todo lo que cabe en diez semanas. SP del backlog miden tamaño relativo del padre, incluyen FE+BE y no se suman otra vez por subtareas. Antes de cada ciclo, estimar trabajo restante y reservar tiempo real para revisión, coordinación y regresión; no equiparar experiencia con velocidad. Un elemento activo por desarrollador; tomar el siguiente solo al terminar/revisar el anterior. Si la capacidad no alcanza, desplazar extras; nunca reducir las verificaciones P0 para encajar fechas.

## S1 — Estabilización del MVP / candidato v0.8

**Objetivo:** confirmar los commits existentes y cerrar las brechas restantes; el motor no se reconstruye.

| Rol | Cola mínima a dimensionar primero | Extras solo tras cierre y capacidad |
| --- | --- | --- |
| BE | TECH-001/VB-14: reproducir SHA en Node24 y CI; TECH-002/VB-13: verificar audit actual; HU-005/VB-16 y TECH-003/VB-17: revisar evidencia y regresión | TECH-004/VB-18: preparar verificación proxy/limpieza en staging; no volver a implementar contador |
| FE | Revisar HU-021/VB-19, HU-032/VB-21 y calendario owner existente de HU-023/VB-20; acordar qué metadatos faltan | HU-042/VB-22 y HU-043/VB-23: revisar mensajes restantes; muestras responsive de QA-008/VB-24 |
| Ambos | VB-25: cerrar contrato mínimo personal/histórico, privacidad y reglas; QA-004: verificar capacidad dos/tercer intento/duplicados | Integrar metadatos HU-023 únicamente después de contrato BE y estimación residual |

Ya existen formulario de grupo, ocupación, participantes owner y agrupación en un evento. Cierre de S1: SHA y check reproducibles, cero alertas altas/críticas aplicables, matriz de aislamiento y entradas inválidas aprobada, grupo sin sobreventa, contrato documentado. No declarar resuelto staging si solo hubo pruebas locales. HU-015…018/030/031/033 son recorridos de regresión existentes, no nuevas implementaciones simultáneas. Resultado de audit de esta inspección: cero vulnerabilidades; todavía debe comprobarse el gate CI del SHA seleccionado.

## S2 — Gestión esencial e infraestructura / candidatos v0.9 y v1.0

**Cola mínima BE:** TECH-009→TECH-005→TECH-006→TECH-007: entornos separados, Neon autorizado, migraciones ensayadas y backup/restore aislado. El baseline propuesto está desactualizado; regenerar sin reset de datos existentes. Dimensionar esta cadena antes de comprometer APIs adicionales.

**Cola mínima FE:** validar edición actual, especificar HU-007/HU-013 con el contrato BE; integrar edición cuando esté disponible. Revalidar gestión de participantes HU-024 y bloqueo HU-046 ya existentes.

**Extras, sin compromiso beta:** HU-008 branding, HU-009 virtualidad estructurada, HU-010 publicación completa, HU-012 precios informativos, HU-014 ciclo de archivo/reactivación, HU-019 reserva manual, HU-025 cambio de capacidad con reservas y HU-052 agregados. Cada uno exige decisión y/o trabajo BE; no tratarlos como ocho desarrollos simultáneos de FE. Si el piloto usa negocio/servicio preconfigurado y lugar físico actual, algunos pueden desplazarse a v1.0 con aceptación explícita del producto.

**Gate:** integridad de datos, secretos y restore antes de permitir datos reales, aun si otras mejoras comerciales se posponen. No contratar servicios ni ejecutar migración remota por este plan documental.

## S3 — Autoservicio del cliente y comunicaciones

**Cola mínima beta:** TECH-011→HU-037→QA-009: remitente verificado y entrega real a ambas partes; recuperar fallos de correo según mecanismo durable acordado. HU-038: cubrir avisos de cambios sin confundir confirmación de cita con envío.

**Cola de apertura pública:** HU-003 recuperación, HU-004 verificación (efecto por decidir), HU-034 cancelación propia y HU-035 reprogramación autónoma. BE diseña tokens/expiración, permisos, idempotencia y lock; FE integra flujos, confirmación, recuperación de conflicto y errores. No cambiar owner-only por un parámetro confiado del cliente. HU-026 cancelación completa de grupo y HU-040 leído son extras dimensionables después.

**Gate:** piloto acompañado puede posponer recuperación/cancelación autónoma solo con soporte manual y política visibles aprobados; ambas deben completarse antes del autoservicio abierto. Ninguna excepción al correo, integridad, privacidad o acceso seguro. No fijar plazos comerciales de cancelación sin decisión.

## S4 — Preparación de producción, sin publicación automática

**BE:** TECH-008 staging protegido tras autorización; TECH-010 checks remotos y promoción manual; TECH-012 HTTPS/origen/proxy; TECH-013 alertas; TECH-014 simulacro de rollback; TECH-016 pool/concurrencia y QA-007 carga acordada. TECH-015 optimización según medición, no cambios especulativos al motor.

**FE/producto:** HU-041/HU-044/QA-008 matriz responsive y accesibilidad, HU-045 soporte real, HU-048/QA-011 políticas y tratamiento de datos aprobados. HU-049 landing y HU-050 compartir enlaces completan presentación comercial, no sustituyen los gates de seguridad.

**Gate:** dominio canónico/cookies/origen correctos, prueba última plaza con pool real, soporte y privacidad publicados tras aprobación, alertas y rollback probados. Ninguna publicación pública sin autorización separada.

## S5 — QA y beta privada acompañada / candidato v0.9

QA-001…006 revalidan el SHA de release en staging, sin repetir implementación. QA-009/010 comprueban entrega/restore reales; QA-011 políticas. QA-012 exige aprobación humana conjunta con enlace a evidencias y riesgos aceptados; **ningún P0 abierto**. Después de aprobar y autorizar el lanzamiento: QA-013 incorporar hasta cinco profesionales con acompañamiento y QA-014 feedback/bugs reproducibles.

No empezar altas para «cumplir el sprint» si faltan gates. Un hallazgo confirmado crea Bug con reproducción y severidad; una función ausente permanece HU/Task. No usar Listo para revisión de código: falta Code Review y debe acordarse su configuración.

## Dependencias y coordinación

| Entrega | Productor → consumidor | Condición de integración |
| --- | --- | --- |
| Metadatos grupales personales/históricos (VB-25/HU-023) | BE → FE | Payload mínimo acordado, sin participantes ajenos; contrato y pruebas antes del calendario personal |
| Negocio/servicio/precio/lugar | BE → FE | Reusar modelos y endpoints; nuevas propiedades solo por contrato aprobado |
| Cancelar/reprogramar | Producto → BE → FE | Plazo, sesión, idempotencia, lock y errores acordados; contrato owner actual se conserva hasta implementación |
| Tokens de cuenta y comunicaciones | BE → FE | Respuestas neutrales, un solo uso, caducidad y resultado de envío documentados |
| Despliegue | BE → ambos | Migración/backup/secretos/correo/CI completos; revisión y autorización humana |
| Accesibilidad y privacidad | FE/producto → BE/ambos | Campos, mensajes y retención acordados, validación real y responsable de soporte |

Cadena operativa: TECH-009→005→006→007; TECH-008→012/013; TECH-005/006+HU-022→TECH-016; TECH-011→HU-037→QA-009; QA críticas→QA-012→QA-013→QA-014. Las dependencias de validación son gates y no obligan a rehacer código implementado.

## Fuera de los cinco ciclos

P2 (9 padres): reglas avanzadas, asistencia, tipos/tarifas, recurrencia, espera, recordatorios, superadmin, QR y calendarios externos. P3 (4): suscripciones, pagos, colaboradores e IA. Mantenerlos en backlog futuro; no cargar sus subtareas en S1…S5. v1.1/v1.2/v2.0 son propuestas sin fecha y sin publicación. Cualquier P1 no seleccionado tras dimensionar capacidad también puede permanecer en backlog.

## Cola mínima Sprint 1 — claves reales preparadas

[Abrir selección en Jira](https://lizmonram.atlassian.net/issues/?jql=project%20%3D%20VB%20AND%20labels%20%3D%20%22sprint-1-ready%22%20ORDER%20BY%20priority%20DESC%2C%20key%20ASC). Nueve padres y dos subtareas; selección revisable, con sprintId35, sin fechas ni inicio.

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

## Ejecución de habilitación y Sprint 1

La propietaria autorizó habilitar sprints y preparar Sprint 1 sin iniciarlo. El cambio de función se hizo en la interfaz de configuración (checkbox Activar sprints=1); Atlassian MCP confirmó después que board68 admite lecturas de sprints. Al activarlo, Jira creó el único sprint futuro VB Sprint 1 (35), inicialmente vacío. Se reutilizó y se añadieron nueve padres mediante manageJiraSprint action=addIssues; no se llamó start, close ni se hicieron transiciones. Las subtareas se mantienen dentro de VB-20, no se asignan de forma independiente.

MCP verificó sprint/state y JQL `project = VB AND sprint = 35`: exactamente nueve padres. La UI muestra nueve actividades pendientes, cero en curso/hechas, el botón Iniciar sprint y las dos subtareas dentro de VB-20. Sin fechas, sin alterar prioridades, asignaciones, contenido de tickets ni releases. No hay otro sprint duplicado.

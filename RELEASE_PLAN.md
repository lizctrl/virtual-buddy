# Plan de release — gates vigentes y registro histórico

**Organización Jira ejecutada tras aprobación (2026-11-30):** versiones v0.8/10000 y v0.9/10001 creadas sin publicar ni archivar; fixVersions aplicado a su alcance. No se aprobaron ni ejecutaron despliegues/releases. Los gates de producto siguen pendientes de implementación/verificación según cada ticket. Resultados reales en INFORME_JIRA_BACKLOG.md y JIRA_MAPPING.md.

Actualización 2026-11-30: organización Jira ejecutada; versiones de planificación v0.8 y v0.9 creadas sin publicar. **No se ha desplegado ni aprobado un release de la aplicación en esta actividad.** Base de código inspeccionada `3ff7a55`; los bloques previos de este archivo se preservan abajo como historia. Para propuestas actuales: [JIRA_MAPPING.md](JIRA_MAPPING.md), [SPRINT_PLAN.md](SPRINT_PLAN.md), [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md).

## Candidatos de versión, no publicaciones

| Versión propuesta | Alcance | Gate |
| --- | --- | --- |
| v0.8 | Estabilización técnica ya implementada localmente y verificación residual | SHA reproducible, audit/CI, validación/aislamiento/concurrencia revisados; no equivale a producción |
| v0.9 | Beta privada acompañada | Todos los P0 de release verificados, QA-012 aprobado por ambos y permiso de publicación separado |
| v1.0 | Apertura comercial autónoma | Recuperación y cancelación propias, reprogramación acordada y operación estable; completar P1 seleccionado por producto |
| v1.1 | Automatización | Recordatorios, espera, recurrencia y otras mejoras refinadas, sin fecha comprometida |
| v1.2 | Monetización | Oferta/proveedor/cobros aprobados y probados, sin contratación por este plan |
| v2.0 | Expansión | Staff/IA y alcance posterior aprobado |

Jira contiene v0.8/10000 y v0.9/10001, creadas tras aprobación y sin publicar; fixVersions se pudo editar y fue verificado. Las otras cuatro versiones de la tabla siguen siendo objetivos en descripción, sin crear ni publicar.

## Bloqueantes reales del piloto acompañado

1. Reproducción y revisión del SHA final, cero alertas altas/críticas aplicables, validación y aislamiento. El código actual ya resuelve la mayor parte; falta aceptación de release remoto, no rehacerlo.
2. PostgreSQL del entorno elegido, migraciones versionadas actualizadas, separación de secretos, backup/restauración ensayados y rollback compatible sin pérdida de reservas.
3. Confirmación real por correo a cliente y dueño, remitente verificado y operación/reintento acordados. El estado de la reserva no depende del éxito del correo.
4. HTTPS/origen/proxy y límite multiinstancia verificados en destino; limpieza de contadores programada y monitorizada. No aceptar cabeceras de IP arbitrarias.
5. Alertas y responsable de incidentes, soporte publicado y procedimiento de privacidad/retención aprobado. No inferir cumplimiento legal del código.
6. Concurrencia de última plaza en Neon/pool, E2E owner/cliente, responsive/accesibilidad crítica y carga con presupuesto acordado; acta go/no-go de QA-012. No admitir P0 abierto.

Para beta acompañada se puede proponer atención manual de recuperación y cancelación mientras se implementa autoservicio. Requiere aprobación explícita, límites visibles y persona responsable; no es una excepción a seguridad ni respaldo. Antes de apertura autónoma, HU-003 y HU-034 deben estar completos y la reprogramación disponible según política aprobada.

## Publicación y operación

Preparar staging con datos sintéticos y recursos autorizados. No sembrar fixtures en producción. Fijar responsable/turno, contacto, métricas y procedimiento de incidente. Practicar recuperación y preservar evidencias del SHA. Publicar solo tras autorización; posteriormente QA-013 acompaña a cinco profesionales y QA-014 registra feedback/bugs. Rollback de código no revierte correos ni datos: ensayar compatibilidad antes de promover.

## Registro histórico conservado

El bloque siguiente documenta etapas anteriores; sus frases «rate limiting pendiente», «34 pruebas» y «dependencias con alertas» **no son el estado actual**. Rate limiting está implementado; el sprint frontend posterior registra 42 pruebas. Audit nuevo de esta actividad: cero vulnerabilidades. CI remoto, nube, correo real, carga y restore no verificados por esta inspección. Ver los informes de sprint para límites de cada prueba.


**Actualización posterior del sprint backend:** el bloque inicial que sigue es histórico. El estado vigente y los resultados están en [BACKEND_SPRINT.md](BACKEND_SPRINT.md). D-02 quedó autorizado por la nueva instrucción; rate limiting distribuido implementado y probado, audit completo cero, validación común y grupos ampliados. Node 24 y 34 pruebas locales verificados; CI remota y producción pendientes. Contratos para frontend en [API_CONTRACTS.md](API_CONTRACTS.md).

## Estado y alcance del bloque inicial

La base del repositorio quedó consolidada por la propietaria en a2292d8.
Este bloque organiza el producto y corrige riesgos técnicos compatibles con
el esquema actual. El primer lanzamiento será un piloto acompañado, aprobado
por la propietaria.

Los resultados históricos permanecen en la auditoría. El estado de historias
y criterios vive en [PRODUCT_BACKLOG.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/PRODUCT_BACKLOG.md).

## Registro del bloque

| Entrega | Qué se reutilizó | Archivos principales | Resultado y límites |
| --- | --- | --- | --- |
| Publicación y permisos | publicBusinessWhere, ownedService, sesión y cliente API | Rutas service, availability y workingHours | Regresiones de aislamiento pasan. Se conserva contrato catalogs de la colección antigua |
| Autenticación | bcryptjs, JWT, ApiResponse, Prisma | auth-input.ts, login/register y api/client.ts | Tipos y JSON inválido devuelven 400. P2002 gestionado. Validación de otros CRUD sigue abierta |
| Seguridad HTTP | Next Proxy y headers | proxy.ts, next.config.ts | Origen, request ID y cabeceras probados localmente. Rate limiting pendiente |
| Dependencias | Arquitectura Next/Prisma y suite existente | package.json, package-lock.json | Next 16.4.6 y Vitest 4.1.12. Cero críticas y cuatro altas en audit sin dev |
| Calidad | Vitest y PostgreSQL | production-security.test.ts, .github/workflows/ci.yml | 22 pruebas locales. CI remota pendiente |
| Producto y operación | Auditoría y roadmap originales | Ocho documentos de producto, README y .env.example | Backlog consolidado y decisiones trazables |
| Migraciones | Esquema actual y CHECK de correo | prisma/proposals/0001_baseline.sql | Propuesta revisable. No aplicada |

### Estado de los P0 originales

| P0 | Estado al terminar el bloque |
| --- | --- |
| P0-01 Consolidación | Parcial. Código previo en commit y workflow preparado. Instalación limpia y runtime objetivo pendientes |
| P0-02 Dependencias | Parcial. Next y Vitest actualizados. Cadena de Prisma pendiente D-05 |
| P0-03 Publicación | Corrección implementada y regresiones locales. Falta aceptación de versión final en staging |
| P0-04 Validación y abuso | Parcial. Autenticación, ordenación y origen corregidos. Otros CRUD, límites y rate limiting pendientes |
| P0-05 Base y migraciones | Propuesta, pendiente aprobación e infraestructura |
| P0-06 Backups | No verificado |
| P0-07 Correo | Integración existente, entrega real no verificada |
| P0-08 Seguridad y operación | Parcial. Cabeceras y correlación preparadas. Alertas, soporte y políticas pendientes |
| P0-09 Gates y piloto | Workflow preparado. Staging, ejecución remota y aprobación de publicación pendientes |

## Secuencia de ejecución

1. Aprobar los contratos y decisiones pendientes del bloque.
2. Completar validación restante y decidir remediación de Prisma.
3. Aprobar y ensayar baseline y controles distribuidos cuando corresponda.
4. Configurar proveedores y secretos con intervención de la propietaria.
5. Ensayar migración, backup y restauración en entornos separados.
6. Ejecutar CI y E2E en staging HTTPS con datos sintéticos.
7. Verificar correo, alertas, accesibilidad y carga.
8. Aprobar operación manual del piloto y obtener permiso de publicación.
9. Incorporar pocos negocios, revisar métricas e incidencias y decidir apertura posterior.

## Staging propuesto

Base y secretos exclusivos. Remitente de prueba y destinatarios autorizados.
Datos sintéticos con identificación visible y sin información real de clientes.
La URL y el proveedor requieren credenciales y eventual aprobación de coste.
No se creó un entorno remoto.

## Manual mínimo de operación propuesto

| Situación | Acción del operador autorizado | Evidencia necesaria |
| --- | --- | --- |
| Caída de aplicación o base | Revisar health, proveedor y despliegue. Escalar al responsable | Hora, versión y request ID cuando exista |
| Reserva confirmada con correo fallido | Consultar reserva y estado de comunicación. Reintento controlado | Reserva y resultado del proveedor |
| Cliente solicita cancelación | Identificarlo por el procedimiento aprobado y pedir al dueño la acción | Referencia de reserva, autorización y resultado |
| Cuenta sin acceso | Aplicar proceso de soporte aprobado. Escalar recuperación | Incidencia y validación de identidad |
| Fuga de secreto | Revocar y rotar acceso afectado, evaluar sesiones y alcance | Cronología y responsable |
| Conflicto de agenda | Preservar evidencias, revisar turno y transacciones | Citas y request IDs redactados |

El request ID actual se devuelve y propaga desde Proxy. Falta una solución
completa de logging centralizado para correlacionar todas las mutaciones.
La propuesta de soporte no concede acceso global a notas ni contactos.

## Rollback propuesto

Conservar el último artefacto aprobado y su configuración. Antes de promover,
comprobar compatibilidad con el esquema y practicar reversión de aplicación.
Un cambio de datos requiere estrategia de recuperación propia y backup probado.
No asumir que revertir el commit revierte datos o efectos de correo.
La restauración debe ensayarse en una base independiente y contar con
autorización antes de reemplazar datos reales.

## Próxima tarea

Revisar D-04 y D-05. Completar la validación de CRUD y ejecutar el workflow
en un runner limpio. D-02 permanece pendiente conforme a la decisión de la
propietaria. Ver [DECISION_LOG.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/DECISION_LOG.md).

## Archivos del bloque para revisión

- .env.example
- .github/workflows/ci.yml
- .gitignore
- AGENTS.md
- AUDITORIA_APP.md
- BUSINESS_RULES.md
- DECISION_LOG.md
- PRODUCTION_CHECKLIST.md
- PRODUCT_BACKLOG.md
- PRODUCT_VISION.md
- README.md
- RELEASE_PLAN.md
- ROADMAP_IMPLEMENTACION.md
- TEST_PLAN.md
- USER_ROLES_PERMISSIONS.md
- app/api/v1/auth/login/route.ts
- app/api/v1/auth/register/route.ts
- app/api/v1/availability/[availabilityId]/route.ts
- app/api/v1/availability/route.ts
- app/api/v1/notification/route.ts
- app/api/v1/service/[serviceId]/route.ts
- app/api/v1/service/route.ts
- app/api/v1/workingHours/[workingHoursId]/route.ts
- app/api/v1/workingHours/route.ts
- app/lib/api/auth-input.ts
- app/lib/api/client.ts
- next.config.ts
- package-lock.json
- package.json
- prisma/proposals/0001_baseline.sql
- proxy.ts
- tests/production-security.test.ts

MEMORY.md se actualizó como nota local ignorada por Git.

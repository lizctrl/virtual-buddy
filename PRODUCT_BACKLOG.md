# Product Backlog — catálogo reconciliado con Jira

Fecha: 2026-11-30. Organización aprobada y ejecutada; resultado y claves reales verificados en JIRA_MAPPING.md.
Base inspeccionada: HEAD `3ff7a55` (incluye sprints backend y frontend); árbol de aplicación sin cambios en esta actividad.

Jira es la fuente oficial del seguimiento. Este documento conserva el catálogo y sus criterios aprobados para organizar Jira; no es otro tablero. Las reglas comerciales nuevas aún necesitan la decisión indicada en cada historia. Los estados siguientes describen código/evidencia, **no cambian los estados de Jira**. La inspección inicial tenía 26 tickets en Por hacer; la verificación posterior de ejecución contiene 167, todos en Por hacer. Implementación local no equivale a Done, despliegue ni aprobación de producto.

El catálogo contiene 57 HU, 16 TECH y 14 QA. Claves reales y responsables confirmados, prioridades configuradas y ciclos candidatos: [JIRA_MAPPING.md](JIRA_MAPPING.md). Las antiguas 42 entradas locales VB-001…VB-042 se preservan en [archivo histórico](docs/archive/PRODUCT_BACKLOG_PRE_JIRA.md); nunca se usarán como claves Jira.

## Evidencia y alcance de la inspección

Se contrastaron auditoría, roadmap, README, schema Prisma, rutas v1, helpers de autenticación/disponibilidad/reservas/correo, pantallas y componentes principales, cuatro suites y workflow CI. El motor individual/grupal se reutiliza. Servicios inactivos, validación común y contadores distribuidos ya fueron corregidos en commits existentes; no planificar su reconstrucción.

Evidencia histórica del mismo código: [BACKEND_SPRINT.md](BACKEND_SPRINT.md), [FRONTEND_SPRINT.md](FRONTEND_SPRINT.md), [TEST_PLAN.md](TEST_PLAN.md). La suite final previa registra 42 pruebas; esta actividad documental no volvió a truncar bases ni repitió las pruebas. **Comprobación nueva:** npm audit --json, exit 0, cero vulnerabilidades al consultar el registro el 2026-11-30. No garantiza ausencia futura. Webpack y tipos pasaron en el sprint anterior; Turbopack falló por permisos de puerto del entorno, sin demostrar un bug del producto. No hay prueba de despliegue, entrega real de correo, restauración o carga del proveedor.

El perfil personal ya permite editar nombre/apellido/teléfono/foto; no se inventa HU adicional. Inventario/items existen como módulos auxiliares; no ampliar su alcance comercial sin ticket. Resend es integración HTTP real, no un mock; aceptación por proveedor no prueba entrega. Las pruebas usan fixtures y base aislada, no clientes reales.

## Convenciones de aceptación

Los escenarios siguientes son **propuestas** cuando describen funciones ausentes o reglas nuevas. Para funciones ya implementadas son regresión/revisión. Aprobar antes los cambios de política señalados en BUSINESS_RULES.md. Los SP son relativos de tamaño total por padre, no horas ni compromiso; no sumar puntos de subtareas otra vez. 13/21 implica refinamiento antes de comprometer.

Regla transversal: solo la cuenta autorizada accede a datos privados; recursos ajenos 404 según contrato actual, operaciones de otra cuenta 403; contenido público usa proyección activa segura. Nunca exponer hashes/tokens/contactos de terceros. Sesión en cookie httpOnly y escrituras con protección de origen. Usar cliente API existente y el mismo motor/lock en creación, cambios y cancelaciones.

## HU-001 — Registro de usuarios

**Tipo:** Story · **Épica:** [VB-1](https://lizmonram.atlassian.net/browse/VB-1) · **Jira:** [VB-26](https://lizmonram.atlassian.net/browse/VB-26)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como cliente, quiero registro de usuarios, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Registro normaliza correo, valida entradas y crea cookie sin exponer hash.

**Evidencia y archivos a revisar:** `app/lib/auth.ts`, `app/lib/api/auth-input.ts`, `app/api/v1/auth/register/route.ts`, `app/api/v1/auth/login/route.ts`, `app/api/v1/auth/logout/route.ts`, `prisma/schema.prisma`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar registro válido y sesión con email normalizado. No ampliar a otras funciones del catálogo.

**Reglas:** Email duplicado y cuerpo inválido producen 4xx sin hash ni 500. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-001, entonces se debe verificar registro válido y sesión con email normalizado, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe email duplicado y cuerpo inválido producen 4xx sin hash ni 500, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-003. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, authentication, security, release-blocker.

## HU-002 — Inicio y cierre de sesión seguro

**Tipo:** Story · **Épica:** [VB-1](https://lizmonram.atlassian.net/browse/VB-1) · **Jira:** [VB-27](https://lizmonram.atlassian.net/browse/VB-27)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como cliente, quiero inicio y cierre de sesión seguro, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Login/logout y cookie httpOnly implementados; no existe revocación global de sesiones.

**Evidencia y archivos a revisar:** `app/lib/auth.ts`, `app/lib/api/auth-input.ts`, `app/api/v1/auth/register/route.ts`, `app/api/v1/auth/login/route.ts`, `app/api/v1/auth/logout/route.ts`, `prisma/schema.prisma`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar contraseña, cookie segura en HTTPS y cierre de sesión. No ampliar a otras funciones del catálogo.

**Reglas:** Contraseña incorrecta no autentica y JWT inválido no concede acceso. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-002, entonces se debe verificar contraseña, cookie segura en HTTPS y cierre de sesión, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe contraseña incorrecta no autentica y JWT inválido no concede acceso, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-004. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, authentication, security, release-blocker.

## HU-003 — Recuperación de contraseña

**Tipo:** Story · **Épica:** [VB-1](https://lizmonram.atlassian.net/browse/VB-1) · **Jira:** [VB-28](https://lizmonram.atlassian.net/browse/VB-28)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S3 · **Versión objetivo:** v1.0 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como cliente, quiero recuperación de contraseña, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay token ni endpoints de recuperación.

**Evidencia y archivos a revisar:** `app/lib/auth.ts`, `app/lib/api/auth-input.ts`, `app/api/v1/auth/register/route.ts`, `app/api/v1/auth/login/route.ts`, `app/api/v1/auth/logout/route.ts`, `prisma/schema.prisma`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Solicitar recuperación y cambiar contraseña con token de un solo uso y caducidad propuesta. No ampliar a otras funciones del catálogo.

**Reglas:** Respuesta no revela cuentas; token vencido, reutilizado o manipulado falla. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-003, entonces se debe solicitar recuperación y cambiar contraseña con token de un solo uso y caducidad propuesta, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe respuesta no revela cuentas; token vencido, reutilizado o manipulado falla, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-011,HU-002. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, authentication, security.

## HU-004 — Verificación de correo electrónico

**Tipo:** Story · **Épica:** [VB-1](https://lizmonram.atlassian.net/browse/VB-1) · **Jira:** [VB-29](https://lizmonram.atlassian.net/browse/VB-29)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S3 · **Versión objetivo:** v1.0 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como cliente, quiero verificación de correo electrónico, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay emailVerified ni flujo de verificación.

**Evidencia y archivos a revisar:** `app/lib/auth.ts`, `app/lib/api/auth-input.ts`, `app/api/v1/auth/register/route.ts`, `app/api/v1/auth/login/route.ts`, `app/api/v1/auth/logout/route.ts`, `prisma/schema.prisma`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar correo mediante enlace y reenviar con límites; decidir efecto sobre reservas. No ampliar a otras funciones del catálogo.

**Reglas:** Token vencido o reutilizado falla; no bloquear reservas actuales sin política aprobada. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-004, entonces se debe verificar correo mediante enlace y reenviar con límites; decidir efecto sobre reservas, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe token vencido o reutilizado falla; no bloquear reservas actuales sin política aprobada, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-011,HU-001. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, authentication, security.

## HU-005 — Protección de información privada y aislamiento entre negocios

**Tipo:** Story · **Épica:** [VB-1](https://lizmonram.atlassian.net/browse/VB-1) · **Jira:** [VB-16](https://lizmonram.atlassian.net/browse/VB-16)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como dueño de negocio, quiero protección de información privada y aislamiento entre negocios, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Filtros de sesión, padres activos y proyección pública corregidos y probados.

**Evidencia y archivos a revisar:** `app/lib/public-business.ts`, `app/api/v1/business/route.ts`, `app/api/v1/catalog/route.ts`, `app/api/v1/appointment/route.ts`, `tests/isolation.test.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar lecturas y escrituras entre dos owners y una cuenta owner/cliente. No ampliar a otras funciones del catálogo.

**Reglas:** IDs ajenos y padres desactivados no permiten acceso, ni a participantes. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-005, entonces se debe verificar lecturas y escrituras entre dos owners y una cuenta owner/cliente, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe IDs ajenos y padres desactivados no permiten acceso, ni a participantes, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-003. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, security, release-blocker.

## HU-006 — Crear y administrar múltiples negocios

**Tipo:** Story · **Épica:** [VB-2](https://lizmonram.atlassian.net/browse/VB-2) · **Jira:** [VB-30](https://lizmonram.atlassian.net/browse/VB-30)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero crear y administrar múltiples negocios, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Crear y seleccionar varios negocios funciona; la misma cuenta reserva personalmente.

**Evidencia y archivos a revisar:** `app/dashboard/page.tsx`, `app/api/v1/business/route.ts`, `app/api/v1/business/[businessId]/route.ts`, `app/components/dashboard/BusinessLocation.tsx`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar selección persistente durante gestión y separación de Mis citas. No ampliar a otras funciones del catálogo.

**Reglas:** Cambio de negocio no deja registros ni acciones del anterior. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-006, entonces se debe verificar selección persistente durante gestión y separación de Mis citas, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cambio de negocio no deja registros ni acciones del anterior, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend.

## HU-007 — Editar información del negocio

**Tipo:** Story · **Épica:** [VB-2](https://lizmonram.atlassian.net/browse/VB-2) · **Jira:** [VB-31](https://lizmonram.atlassian.net/browse/VB-31)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero editar información del negocio, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** PATCH de negocio permite cantonCode; nombre y descripción solo se crean.

**Evidencia y archivos a revisar:** `app/dashboard/page.tsx`, `app/api/v1/business/route.ts`, `app/api/v1/business/[businessId]/route.ts`, `app/components/dashboard/BusinessLocation.tsx`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Editar identidad y ubicación del negocio con validación compartida. No ampliar a otras funciones del catálogo.

**Reglas:** Rechazar nombre vacío, exceso de longitud y edición por otro owner. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-007, entonces se debe editar identidad y ubicación del negocio con validación compartida, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe rechazar nombre vacío, exceso de longitud y edición por otro owner, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack.

## HU-008 — Personalizar identidad comercial, logo y fotografías

**Tipo:** Story · **Épica:** [VB-2](https://lizmonram.atlassian.net/browse/VB-2) · **Jira:** [VB-32](https://lizmonram.atlassian.net/browse/VB-32)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v1.0 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como dueño de negocio, quiero personalizar identidad comercial, logo y fotografías, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No existen logo/fotos de negocio persistidos; foto personal no equivale a branding.

**Evidencia y archivos a revisar:** `app/dashboard/page.tsx`, `app/api/v1/business/route.ts`, `app/api/v1/business/[businessId]/route.ts`, `app/components/dashboard/BusinessLocation.tsx`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Acordar almacenamiento y mostrar logo/fotos con alternativa accesible. No ampliar a otras funciones del catálogo.

**Reglas:** Rechazar tipo/tamaño no permitido y cambios de imágenes de otro negocio. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-008, entonces se debe acordar almacenamiento y mostrar logo/fotos con alternativa accesible, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe rechazar tipo/tamaño no permitido y cambios de imágenes de otro negocio, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-007,HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack.

## HU-009 — Gestionar lugares de atención presencial y virtual

**Tipo:** Story · **Épica:** [VB-2](https://lizmonram.atlassian.net/browse/VB-2) · **Jira:** [VB-33](https://lizmonram.atlassian.net/browse/VB-33)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v1.0 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero gestionar lugares de atención presencial y virtual, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Venue admite nombre/dirección/información; protege lugares con reservas; no modela virtualidad estructurada.

**Evidencia y archivos a revisar:** `app/api/v1/business-schedule/venues/route.ts`, `app/components/dashboard/AvailabilityPlanner.tsx`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Gestionar lugar físico y modalidad virtual conforme a contrato acordado. No ampliar a otras funciones del catálogo.

**Reglas:** No publicar enlace privado de videollamada; proteger cambios con citas futuras. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-009, entonces se debe gestionar lugar físico y modalidad virtual conforme a contrato acordado, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe no publicar enlace privado de videollamada; proteger cambios con citas futuras, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-007. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack.

## HU-010 — Publicar, desactivar y reactivar negocios

**Tipo:** Story · **Épica:** [VB-2](https://lizmonram.atlassian.net/browse/VB-2) · **Jira:** [VB-34](https://lizmonram.atlassian.net/browse/VB-34)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero publicar, desactivar y reactivar negocios, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Filtro público de estados existe; no hay flujo completo de publicación y reactivación.

**Evidencia y archivos a revisar:** `app/dashboard/page.tsx`, `app/api/v1/business/route.ts`, `app/api/v1/business/[businessId]/route.ts`, `app/components/dashboard/BusinessLocation.tsx`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Publicar, retirar y reactivar negocio propio preservando historial. No ampliar a otras funciones del catálogo.

**Reglas:** Retirar impide nuevas reservas sin borrar las existentes; padre inactivo sigue oculto. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-010, entonces se debe publicar, retirar y reactivar negocio propio preservando historial, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe retirar impide nuevas reservas sin borrar las existentes; padre inactivo sigue oculto, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack.

## HU-011 — Crear servicios individuales y grupales

**Tipo:** Story · **Épica:** [VB-3](https://lizmonram.atlassian.net/browse/VB-3) · **Jira:** [VB-35](https://lizmonram.atlassian.net/browse/VB-35)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero crear servicios individuales y grupales, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Servicio y duración existen; modalidad grupal se configura por slot, no por Service.kind.

**Evidencia y archivos a revisar:** `app/components/dashboard/CatalogsServices.tsx`, `app/api/v1/service/route.ts`, `app/api/v1/service/[serviceId]/route.ts`, `app/api/v1/catalog/[catalogId]/route.ts`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar creación de servicio y uso individual o grupal mediante disponibilidad. No ampliar a otras funciones del catálogo.

**Reglas:** Catálogo ajeno, inactivo o duración inválida no crean servicio. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-011, entonces se debe verificar creación de servicio y uso individual o grupal mediante disponibilidad, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe catálogo ajeno, inactivo o duración inválida no crean servicio, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, backend.

## HU-012 — Configurar precios y moneda por servicio

**Tipo:** Story · **Épica:** [VB-3](https://lizmonram.atlassian.net/browse/VB-3) · **Jira:** [VB-36](https://lizmonram.atlassian.net/browse/VB-36)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v1.0 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero configurar precios y moneda por servicio, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Service no tiene precio ni moneda.

**Evidencia y archivos a revisar:** `app/components/dashboard/CatalogsServices.tsx`, `app/api/v1/service/route.ts`, `app/api/v1/service/[serviceId]/route.ts`, `app/api/v1/catalog/[catalogId]/route.ts`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Acordar precio informativo y moneda y mostrarlos sin cobrar. No ampliar a otras funciones del catálogo.

**Reglas:** Rechazar negativos y moneda inválida; no alterar precios históricos ni inventar impuestos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-012, entonces se debe acordar precio informativo y moneda y mostrarlos sin cobrar, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe rechazar negativos y moneda inválida; no alterar precios históricos ni inventar impuestos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-013. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack.

## HU-013 — Editar servicios

**Tipo:** Story · **Épica:** [VB-3](https://lizmonram.atlassian.net/browse/VB-3) · **Jira:** [VB-37](https://lizmonram.atlassian.net/browse/VB-37)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero editar servicios, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** PUT de servicio solo modifica duración.

**Evidencia y archivos a revisar:** `app/components/dashboard/CatalogsServices.tsx`, `app/api/v1/service/route.ts`, `app/api/v1/service/[serviceId]/route.ts`, `app/api/v1/catalog/[catalogId]/route.ts`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Editar nombre y duración según contrato coordinado sin romper reservas guardadas. No ampliar a otras funciones del catálogo.

**Reglas:** Cambios ajenos fallan y la duración histórica de la cita se conserva. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-013, entonces se debe editar nombre y duración según contrato coordinado sin romper reservas guardadas, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cambios ajenos fallan y la duración histórica de la cita se conserva, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack.

## HU-014 — Archivar y reactivar servicios y catálogos

**Tipo:** Story · **Épica:** [VB-3](https://lizmonram.atlassian.net/browse/VB-3) · **Jira:** [VB-38](https://lizmonram.atlassian.net/browse/VB-38)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero archivar y reactivar servicios y catálogos, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Catálogo tiene baja lógica; falta ciclo completo de servicio y reactivación en UI.

**Evidencia y archivos a revisar:** `app/components/dashboard/CatalogsServices.tsx`, `app/api/v1/service/route.ts`, `app/api/v1/service/[serviceId]/route.ts`, `app/api/v1/catalog/[catalogId]/route.ts`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Archivar/reactivar catálogo y servicio propios sin borrar historial. No ampliar a otras funciones del catálogo.

**Reglas:** Archivar oculta oferta pública y no anula citas; catálogo inactivo impide publicación. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-014, entonces se debe archivar/reactivar catálogo y servicio propios sin borrar historial, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe archivar oculta oferta pública y no anula citas; catálogo inactivo impide publicación, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-010,HU-013. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack.

## HU-015 — Configurar horarios habituales

**Tipo:** Story · **Épica:** [VB-4](https://lizmonram.atlassian.net/browse/VB-4) · **Jira:** [VB-39](https://lizmonram.atlassian.net/browse/VB-39)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero configurar horarios habituales, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Horario compartido de días, intervalos, servicios y lugar ya funciona.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/lib/calendar.ts`, `app/lib/calendar-conflicts.ts`, `app/components/dashboard/AvailabilityPlanner.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/business-schedule/weekly/route.ts`, `app/api/v1/schedule-block/route.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar horario habitual en Costa Rica y oferta pública resultante. No ampliar a otras funciones del catálogo.

**Reglas:** Intervalos invertidos, solapados o lugar ajeno se rechazan. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-015, entonces se debe verificar horario habitual en Costa Rica y oferta pública resultante, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe intervalos invertidos, solapados o lugar ajeno se rechazan, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, booking.

## HU-016 — Configurar disponibilidad por fechas específicas

**Tipo:** Story · **Épica:** [VB-4](https://lizmonram.atlassian.net/browse/VB-4) · **Jira:** [VB-40](https://lizmonram.atlassian.net/browse/VB-40)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero configurar disponibilidad por fechas específicas, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Fechas flexibles y reemplazo de semanal implementados.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/lib/calendar.ts`, `app/lib/calendar-conflicts.ts`, `app/components/dashboard/AvailabilityPlanner.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/business-schedule/weekly/route.ts`, `app/api/v1/schedule-block/route.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar aperturas por fecha y precedencia sobre semanal. No ampliar a otras funciones del catálogo.

**Reglas:** Con reservas activas la edición/eliminación responde 409 y conserva datos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-016, entonces se debe verificar aperturas por fecha y precedencia sobre semanal, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe con reservas activas la edición/eliminación responde 409 y conserva datos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-015. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, booking.

## HU-017 — Bloquear horarios, días y vacaciones

**Tipo:** Story · **Épica:** [VB-4](https://lizmonram.atlassian.net/browse/VB-4) · **Jira:** [VB-41](https://lizmonram.atlassian.net/browse/VB-41)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero bloquear horarios, días y vacaciones, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Bloqueos por negocio e intervalos existen; no cancelan citas.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/lib/calendar.ts`, `app/lib/calendar-conflicts.ts`, `app/components/dashboard/AvailabilityPlanner.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/business-schedule/weekly/route.ts`, `app/api/v1/schedule-block/route.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar bloqueo horario y rango de días con final inclusivo en formulario. No ampliar a otras funciones del catálogo.

**Reglas:** Rango invertido se rechaza y no elimina citas previamente confirmadas. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-017, entonces se debe verificar bloqueo horario y rango de días con final inclusivo en formulario, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe rango invertido se rechaza y no elimina citas previamente confirmadas, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-015. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, booking.

## HU-018 — Visualizar citas en el calendario

**Tipo:** Story · **Épica:** [VB-4](https://lizmonram.atlassian.net/browse/VB-4) · **Jira:** [VB-42](https://lizmonram.atlassian.net/browse/VB-42)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero visualizar citas en el calendario, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Calendario mes/día compartido con detalle y retorno al mes funciona.

**Evidencia y archivos a revisar:** `app/components/dashboard/AppointmentCalendar.tsx`, `app/components/dashboard/AgendaDay.tsx`, `app/components/dashboard/agenda-events.ts`, `app/my-appointments/page.tsx`, `SOLICITUD_BACKEND_FE_GRUPOS.md`, `tests/frontend-ui.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar rango completo paginado y detalle horario de Costa Rica. No ampliar a otras funciones del catálogo.

**Reglas:** Cambio de zona del navegador no desplaza citas y retorno restaura foco. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-018, entonces se debe verificar rango completo paginado y detalle horario de Costa Rica, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cambio de zona del navegador no desplaza citas y retorno restaura foco, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-016. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, booking, ux-ui.

## HU-019 — Crear reservas manualmente

**Tipo:** Story · **Épica:** [VB-4](https://lizmonram.atlassian.net/browse/VB-4) · **Jira:** [VB-43](https://lizmonram.atlassian.net/browse/VB-43)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v1.0 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como dueño de negocio, quiero crear reservas manualmente, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** POST de reserva usa usuario de sesión; no permite al owner elegir cliente.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/api/v1/service/[serviceId]/slots/route.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `app/services/[id]/page.tsx`, `tests/isolation.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Owner crea reserva para cliente relacionado mediante contrato con consentimiento definido. No ampliar a otras funciones del catálogo.

**Reglas:** Rechazar cliente ajeno/no habilitado y sobreventa concurrente; no suplantar sesión. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-019, entonces se debe owner crea reserva para cliente relacionado mediante contrato con consentimiento definido, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe rechazar cliente ajeno/no habilitado y sobreventa concurrente; no suplantar sesión, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-031,HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, booking.

## HU-020 — Configurar reglas avanzadas de disponibilidad, anticipación, descansos y traslados

**Tipo:** Story · **Épica:** [VB-4](https://lizmonram.atlassian.net/browse/VB-4) · **Jira:** [VB-44](https://lizmonram.atlassian.net/browse/VB-44)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 13 SP.

**Historia / objetivo:** Como dueño de negocio, quiero configurar reglas avanzadas de disponibilidad, anticipación, descansos y traslados, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Anticipación, descansos y traslados configurables no existen.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/lib/calendar.ts`, `app/lib/calendar-conflicts.ts`, `app/components/dashboard/AvailabilityPlanner.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/business-schedule/weekly/route.ts`, `app/api/v1/schedule-block/route.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir reglas avanzadas sin duplicar availableSlots. No ampliar a otras funciones del catálogo.

**Reglas:** Rechazar reglas contradictorias y aplicar la misma regla al reservar. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-020, entonces se debe definir reglas avanzadas sin duplicar availableSlots, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe rechazar reglas contradictorias y aplicar la misma regla al reservar, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-015,HU-016. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, fullstack, booking.

## HU-021 — Crear sesiones grupales con fecha, hora, duración y capacidad máxima

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-19](https://lizmonram.atlassian.net/browse/VB-19)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero crear sesiones grupales con fecha, hora, duración y capacidad máxima, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Formulario fecha/hora/duración/capacidad y cupos ya mejorado; FlexibleSlot persiste grupo.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar sesión de constelaciones y vista de cupos derivados del servidor. No ampliar a otras funciones del catálogo.

**Reglas:** Capacidad inválida y fecha ocupada no publican sesión; no editar cupos manualmente. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-021, entonces se debe verificar sesión de constelaciones y vista de cupos derivados del servidor, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe capacidad inválida y fecha ocupada no publican sesión; no editar cupos manualmente, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-016. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, booking, group-session.

## HU-022 — Reservar un cupo dentro de una sesión grupal

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-45](https://lizmonram.atlassian.net/browse/VB-45)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como dueño de negocio, quiero reservar un cupo dentro de una sesión grupal, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Una reserva por participante con lock y capacidad compartida ya implementada.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar dos plazas: dos aceptaciones de tres peticiones simultáneas. No ampliar a otras funciones del catálogo.

**Reglas:** Cliente duplicado y tercer participante reciben 409; cancelación libera una plaza. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-022, entonces se debe verificar dos plazas: dos aceptaciones de tres peticiones simultáneas, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cliente duplicado y tercer participante reciben 409; cancelación libera una plaza, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-021. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, booking, group-session, release-blocker.

## HU-023 — Visualizar una sesión grupal como un único evento en el calendario

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-20](https://lizmonram.atlassian.net/browse/VB-20)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero visualizar una sesión grupal como un único evento en el calendario, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Agenda owner agrupa y lista participantes; API personal/histórica carece de metadatos de grupo.

**Evidencia y archivos a revisar:** `app/components/dashboard/AppointmentCalendar.tsx`, `app/components/dashboard/AgendaDay.tsx`, `app/components/dashboard/agenda-events.ts`, `app/my-appointments/page.tsx`, `SOLICITUD_BACKEND_FE_GRUPOS.md`, `tests/frontend-ui.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Completar metadatos mínimos y conservar un único evento por slot en agenda owner. No ampliar a otras funciones del catálogo.

**Reglas:** Cliente solo ve datos propios; grupo vacío y lleno siguen siendo un evento owner. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-023, entonces se debe completar metadatos mínimos y conservar un único evento por slot en agenda owner, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cliente solo ve datos propios; grupo vacío y lleno siguen siendo un evento owner, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** VB-25,HU-022. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, booking, ux-ui.

## HU-024 — Consultar y gestionar participantes

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-46](https://lizmonram.atlassian.net/browse/VB-46)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero consultar y gestionar participantes, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Detalle owner muestra contactos/notas y acciones individuales por participante.

**Evidencia y archivos a revisar:** `app/components/dashboard/AppointmentCalendar.tsx`, `app/components/dashboard/AgendaDay.tsx`, `app/components/dashboard/agenda-events.ts`, `app/my-appointments/page.tsx`, `SOLICITUD_BACKEND_FE_GRUPOS.md`, `tests/frontend-ui.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar participantes autorizados, ocupación y cancelación individual. No ampliar a otras funciones del catálogo.

**Reglas:** Usuario no dueño no consulta lista de participantes y cancelación no elimina grupo. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-024, entonces se debe verificar participantes autorizados, ocupación y cancelación individual, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe usuario no dueño no consulta lista de participantes y cancelación no elimina grupo, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-023,HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, booking, ux-ui.

## HU-025 — Modificar capacidad máxima de una sesión

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-47](https://lizmonram.atlassian.net/browse/VB-47)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v1.0 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero modificar capacidad máxima de una sesión, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Capacidad editable solo sin reservas; con activas se rechaza toda edición.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir si se conserva restricción o se permite aumento bajo lock; implementar solo lo aprobado. No ampliar a otras funciones del catálogo.

**Reglas:** Jamás reducir por debajo de ocupación ni sobrevender ante reserva concurrente. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-025, entonces se debe definir si se conserva restricción o se permite aumento bajo lock; implementar solo lo aprobado, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe jamás reducir por debajo de ocupación ni sobrevender ante reserva concurrente, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-021,HU-022. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, booking, group-session.

## HU-026 — Cancelar una sesión grupal completa

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-48](https://lizmonram.atlassian.net/browse/VB-48)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S3 · **Versión objetivo:** v1.0 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como dueño de negocio, quiero cancelar una sesión grupal completa, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Solo cancelación individual por owner; no cancelación atómica de toda sesión.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Cancelar sesión propia completa con confirmación y avisos sin carreras. No ampliar a otras funciones del catálogo.

**Reglas:** Reserva concurrente no sobrevive a sesión cancelada y repetición no duplica avisos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-026, entonces se debe cancelar sesión propia completa con confirmación y avisos sin carreras, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe reserva concurrente no sobrevive a sesión cancelada y repetición no duplica avisos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-024,HU-038. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, booking, group-session.

## HU-027 — Registrar asistencia e inasistencia

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-49](https://lizmonram.atlassian.net/browse/VB-49)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como dueño de negocio, quiero registrar asistencia e inasistencia, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay estado de asistencia separado de reserva.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Registrar asistencia/ausencia sin confundirlo con confirmed/cancelled. No ampliar a otras funciones del catálogo.

**Reglas:** Solo owner modifica asistencia y se preservan cupos/registros históricos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-027, entonces se debe registrar asistencia/ausencia sin confundirlo con confirmed/cancelled, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe solo owner modifica asistencia y se preservan cupos/registros históricos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-024,HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, fullstack, booking, group-session.

## HU-028 — Configurar tipos de participantes con capacidades y precios independientes

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-50](https://lizmonram.atlassian.net/browse/VB-50)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 13 SP.

**Historia / objetivo:** Como dueño de negocio, quiero configurar tipos de participantes con capacidades y precios independientes, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay tipos de participantes ni precios/capacidades diferenciados.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir cuotas por tipo conservando capacidad total y tarifas explícitas. No ampliar a otras funciones del catálogo.

**Reglas:** Ningún tipo ni suma total sobrevende; no cambiar reservas previas implícitamente. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-028, entonces se debe definir cuotas por tipo conservando capacidad total y tarifas explícitas, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe ningún tipo ni suma total sobrevende; no cambiar reservas previas implícitamente, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-012,HU-022. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, fullstack, booking, group-session.

## HU-029 — Programar sesiones grupales recurrentes

**Tipo:** Story · **Épica:** [VB-5](https://lizmonram.atlassian.net/browse/VB-5) · **Jira:** [VB-51](https://lizmonram.atlassian.net/browse/VB-51)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 13 SP.

**Historia / objetivo:** Como dueño de negocio, quiero programar sesiones grupales recurrentes, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Fechas independientes existen; no serie recurrente avanzada.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Generar sesiones recurrentes con excepciones y alcance de edición explícito. No ampliar a otras funciones del catálogo.

**Reglas:** Colisiones y zona horaria no crean sesiones duplicadas ni alteran reservadas. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-029, entonces se debe generar sesiones recurrentes con excepciones y alcance de edición explícito, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe colisiones y zona horaria no crean sesiones duplicadas ni alteran reservadas, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-021. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, fullstack, booking, group-session.

## HU-030 — Explorar negocios y servicios

**Tipo:** Story · **Épica:** [VB-6](https://lizmonram.atlassian.net/browse/VB-6) · **Jira:** [VB-52](https://lizmonram.atlassian.net/browse/VB-52)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como cliente, quiero explorar negocios y servicios, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Directorio activo paginado con búsqueda y filtros provincia/cantón existe.

**Evidencia y archivos a revisar:** `app/explore/page.tsx`, `app/businesses/[id]/page.tsx`, `app/api/v1/directory/route.ts`, `app/lib/public-business.ts`, `app/lib/costa-rica-locations.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar descubrimiento y enlace al servicio de cualquier negocio público. No ampliar a otras funciones del catálogo.

**Reglas:** Combinación sin resultados muestra vacío y entidades inactivas no aparecen. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-030, entonces se debe verificar descubrimiento y enlace al servicio de cualquier negocio público, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe combinación sin resultados muestra vacío y entidades inactivas no aparecen, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend.

## HU-031 — Reservar una cita individual

**Tipo:** Story · **Épica:** [VB-6](https://lizmonram.atlassian.net/browse/VB-6) · **Jira:** [VB-53](https://lizmonram.atlassian.net/browse/VB-53)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como cliente, quiero reservar una cita individual, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Slots públicos y POST con revalidación transaccional confirman automáticamente.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/api/v1/service/[serviceId]/slots/route.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `app/services/[id]/page.tsx`, `tests/isolation.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar reserva individual con timestamp devuelto por slots. No ampliar a otras funciones del catálogo.

**Reglas:** Turno ya ocupado devuelve 409 sin crear cita ni aviso duplicado. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-031, entonces se debe verificar reserva individual con timestamp devuelto por slots, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe turno ya ocupado devuelve 409 sin crear cita ni aviso duplicado, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005,TECH-003. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, booking.

## HU-032 — Conservar el contexto de reserva durante registro e inicio de sesión

**Tipo:** Story · **Épica:** [VB-6](https://lizmonram.atlassian.net/browse/VB-6) · **Jira:** [VB-21](https://lizmonram.atlassian.net/browse/VB-21)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como cliente, quiero conservar el contexto de reserva durante registro e inicio de sesión, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Registro/login preservan servicio next e intención negocio/reserva; no retienen cupo.

**Evidencia y archivos a revisar:** `app/lib/auth-navigation.ts`, `app/components/auth/RegisterForm.tsx`, `app/components/auth/LoginForm.tsx`, `app/dashboard/page.tsx`, `tests/frontend-ui.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar retorno al servicio seleccionado y cuenta con ambos usos. No ampliar a otras funciones del catálogo.

**Reglas:** Next externo no redirige fuera y turno ocupado durante login se refresca. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-032, entonces se debe verificar retorno al servicio seleccionado y cuenta con ambos usos, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe next externo no redirige fuera y turno ocupado durante login se refresca, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-001,HU-002. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend.

## HU-033 — Consultar citas próximas y anteriores

**Tipo:** Story · **Épica:** [VB-6](https://lizmonram.atlassian.net/browse/VB-6) · **Jira:** [VB-54](https://lizmonram.atlassian.net/browse/VB-54)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como cliente, quiero consultar citas próximas y anteriores, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Mis citas reutiliza calendario y filtra por cliente autenticado.

**Evidencia y archivos a revisar:** `app/components/dashboard/AppointmentCalendar.tsx`, `app/components/dashboard/AgendaDay.tsx`, `app/components/dashboard/agenda-events.ts`, `app/my-appointments/page.tsx`, `SOLICITUD_BACKEND_FE_GRUPOS.md`, `tests/frontend-ui.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar historial/futuro con nombre de negocio y servicio. No ampliar a otras funciones del catálogo.

**Reglas:** Owner en Mis citas no recibe agenda ajena ni contactos de otros clientes. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-033, entonces se debe verificar historial/futuro con nombre de negocio y servicio, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe owner en Mis citas no recibe agenda ajena ni contactos de otros clientes, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-002. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, booking, ux-ui.

## HU-034 — Cancelar una cita propia

**Tipo:** Story · **Épica:** [VB-6](https://lizmonram.atlassian.net/browse/VB-6) · **Jira:** [VB-55](https://lizmonram.atlassian.net/browse/VB-55)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S3 · **Versión objetivo:** v1.0 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como cliente, quiero cancelar una cita propia, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Cancelación propia no existe: handler requiere owner y devuelve 404 al cliente.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/api/v1/service/[serviceId]/slots/route.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `app/services/[id]/page.tsx`, `tests/isolation.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Cliente cancela solo su cita según plazo acordado y libera plaza bajo lock. No ampliar a otras funciones del catálogo.

**Reglas:** Cita ajena, pasada o fuera de política no se cancela; reintento es idempotente. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-034, entonces se debe cliente cancela solo su cita según plazo acordado y libera plaza bajo lock, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cita ajena, pasada o fuera de política no se cancela; reintento es idempotente, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-033,HU-038. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, booking.

## HU-035 — Reprogramar una cita

**Tipo:** Story · **Épica:** [VB-6](https://lizmonram.atlassian.net/browse/VB-6) · **Jira:** [VB-56](https://lizmonram.atlassian.net/browse/VB-56)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S3 · **Versión objetivo:** v1.0 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como cliente, quiero reprogramar una cita, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Reprogramación owner en API existe; falta experiencia completa y permiso autónomo cliente.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/api/v1/service/[serviceId]/slots/route.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `app/services/[id]/page.tsx`, `tests/isolation.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Coordinar política y UI para reprogramar conservando reserva anterior si falla. No ampliar a otras funciones del catálogo.

**Reglas:** Conflicto concurrente deja intacto turno anterior y no toma dos plazas. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-035, entonces se debe coordinar política y UI para reprogramar conservando reserva anterior si falla, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe conflicto concurrente deja intacto turno anterior y no toma dos plazas, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-031,HU-038. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, booking.

## HU-036 — Inscribirse en una lista de espera

**Tipo:** Story · **Épica:** [VB-6](https://lizmonram.atlassian.net/browse/VB-6) · **Jira:** [VB-57](https://lizmonram.atlassian.net/browse/VB-57)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 13 SP.

**Historia / objetivo:** Como cliente, quiero inscribirse en una lista de espera, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No existe lista de espera ni oferta temporal de plaza.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/api/v1/service/[serviceId]/slots/route.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `app/services/[id]/page.tsx`, `tests/isolation.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Acordar orden, expiración y consentimiento para lista de espera. No ampliar a otras funciones del catálogo.

**Reglas:** Dos clientes no pueden consumir la misma oferta ni revelar datos de la lista. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-036, entonces se debe acordar orden, expiración y consentimiento para lista de espera, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe dos clientes no pueden consumir la misma oferta ni revelar datos de la lista, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-034,HU-039. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, fullstack, booking.

## HU-037 — Recibir confirmaciones de reserva por correo electrónico

**Tipo:** Story · **Épica:** [VB-7](https://lizmonram.atlassian.net/browse/VB-7) · **Jira:** [VB-58](https://lizmonram.atlassian.net/browse/VB-58)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S3 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como cliente, quiero recibir confirmaciones de reserva por correo electrónico, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Resend real envía tras commit a ambas partes; falta entrega real y recuperación durable.

**Evidencia y archivos a revisar:** `app/lib/booking-email.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `.env.example`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar recepción por ambos y definir reintentos sin duplicar reserva. No ampliar a otras funciones del catálogo.

**Reglas:** Fallo de proveedor no revierte cita confirmada; UI informa resultado sin prometer entrega. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-037, entonces se debe verificar recepción por ambos y definir reintentos sin duplicar reserva, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe fallo de proveedor no revierte cita confirmada; UI informa resultado sin prometer entrega, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-011. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, fullstack, notification, release-blocker.

## HU-038 — Recibir notificaciones de cancelaciones y reprogramaciones

**Tipo:** Story · **Épica:** [VB-7](https://lizmonram.atlassian.net/browse/VB-7) · **Jira:** [VB-59](https://lizmonram.atlassian.net/browse/VB-59)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S3 · **Versión objetivo:** v0.9 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como cliente, quiero recibir notificaciones de cancelaciones y reprogramaciones, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Cancelación/reprogramación generan avisos internos; no sus correos externos.

**Evidencia y archivos a revisar:** `app/lib/booking-email.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `.env.example`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Notificar cambios a ambas partes con contexto y evento identificable. No ampliar a otras funciones del catálogo.

**Reglas:** Reintento no duplica cambio ni expone contactos a terceros. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-038, entonces se debe notificar cambios a ambas partes con contexto y evento identificable, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe reintento no duplica cambio ni expone contactos a terceros, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-037. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, notification.

## HU-039 — Recibir recordatorios automáticos

**Tipo:** Story · **Épica:** [VB-7](https://lizmonram.atlassian.net/browse/VB-7) · **Jira:** [VB-60](https://lizmonram.atlassian.net/browse/VB-60)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como cliente, quiero recibir recordatorios automáticos, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay recordatorios ni job programado.

**Evidencia y archivos a revisar:** `app/lib/booking-email.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `.env.example`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Programar recordatorios consentidos e idempotentes en Costa Rica. No ampliar a otras funciones del catálogo.

**Reglas:** Citas canceladas/reprogramadas no reciben avisos del turno anterior. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-039, entonces se debe programar recordatorios consentidos e idempotentes en Costa Rica, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe citas canceladas/reprogramadas no reciben avisos del turno anterior, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-011,HU-037. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, fullstack, notification.

## HU-040 — Consultar notificaciones y marcarlas como leídas

**Tipo:** Story · **Épica:** [VB-7](https://lizmonram.atlassian.net/browse/VB-7) · **Jira:** [VB-61](https://lizmonram.atlassian.net/browse/VB-61)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S3 · **Versión objetivo:** v1.0 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como cliente, quiero consultar notificaciones y marcarlas como leídas, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Bandeja paginada y campana existen; sin campo leído ni escritura pública.

**Evidencia y archivos a revisar:** `app/notifications/page.tsx`, `app/components/ui/NotificationIcon.tsx`, `app/api/v1/notification/route.ts`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Consultar y marcar avisos propios leídos con contador derivado. No ampliar a otras funciones del catálogo.

**Reglas:** Aviso ajeno no cambia y repetición mantiene contador correcto. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-040, entonces se debe consultar y marcar avisos propios leídos con contador derivado, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe aviso ajeno no cambia y repetición mantiene contador correcto, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-002. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, notification.

## HU-041 — Utilizar la aplicación desde dispositivos móviles, tablets y escritorio

**Tipo:** Story · **Épica:** [VB-8](https://lizmonram.atlassian.net/browse/VB-8) · **Jira:** [VB-62](https://lizmonram.atlassian.net/browse/VB-62)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como cliente, quiero utilizar la aplicación desde dispositivos móviles, tablets y escritorio, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Revisión 390/1440 previa; no matriz completa tablet/navegadores.

**Evidencia y archivos a revisar:** `app/components/layout/AppLayout.tsx`, `app/components/ui/Input.tsx`, `app/components/ui/Button.tsx`, `app/components/dashboard/AppointmentCalendar.tsx`, `app/globals.css`, `FRONTEND_SPRINT.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Validar recorridos entre 320 y 1440 px sin pérdida de acciones. No ampliar a otras funciones del catálogo.

**Reglas:** Zoom y textos largos no ocultan confirmación ni crean scroll horizontal global. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-041, entonces se debe validar recorridos entre 320 y 1440 px sin pérdida de acciones, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe zoom y textos largos no ocultan confirmación ni crean scroll horizontal global, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-030,HU-031. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, ux-ui, responsive, accessibility.

## HU-042 — Utilizar toda la aplicación en español

**Tipo:** Story · **Épica:** [VB-8](https://lizmonram.atlassian.net/browse/VB-8) · **Jira:** [VB-22](https://lizmonram.atlassian.net/browse/VB-22)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como cliente, quiero utilizar toda la aplicación en español, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Flujos revisados están en español; quedan mensajes de API legados por revisar.

**Evidencia y archivos a revisar:** `app/components/layout/AppLayout.tsx`, `app/components/ui/Input.tsx`, `app/components/ui/Button.tsx`, `app/components/dashboard/AppointmentCalendar.tsx`, `app/globals.css`, `FRONTEND_SPRINT.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Unificar mensajes de UI y errores de API legados en español. No ampliar a otras funciones del catálogo.

**Reglas:** Fallo de red, 429 y validación conservan significado y no muestran mensajes internos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-042, entonces se debe unificar mensajes de UI y errores de API legados en español, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe fallo de red, 429 y validación conservan significado y no muestran mensajes internos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-003. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack, ux-ui, responsive, accessibility.

## HU-043 — Visualizar estados de carga, errores, estados vacíos y confirmaciones

**Tipo:** Story · **Épica:** [VB-8](https://lizmonram.atlassian.net/browse/VB-8) · **Jira:** [VB-23](https://lizmonram.atlassian.net/browse/VB-23)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como cliente, quiero visualizar estados de carga, errores, estados vacíos y confirmaciones, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Estados principales mejorados; no se verificaron todas las pantallas.

**Evidencia y archivos a revisar:** `app/components/layout/AppLayout.tsx`, `app/components/ui/Input.tsx`, `app/components/ui/Button.tsx`, `app/components/dashboard/AppointmentCalendar.tsx`, `app/globals.css`, `FRONTEND_SPRINT.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar carga, vacío, éxito y error con reintento en cada recorrido crítico. No ampliar a otras funciones del catálogo.

**Reglas:** Doble clic no duplica reserva y error de carga no se convierte en lista vacía. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-043, entonces se debe verificar carga, vacío, éxito y error con reintento en cada recorrido crítico, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe doble clic no duplica reserva y error de carga no se convierte en lista vacía, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-003,TECH-004. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, ux-ui, responsive, accessibility.

## HU-044 — Navegar mediante una interfaz accesible

**Tipo:** Story · **Épica:** [VB-8](https://lizmonram.atlassian.net/browse/VB-8) · **Jira:** [VB-63](https://lizmonram.atlassian.net/browse/VB-63)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como cliente, quiero navegar mediante una interfaz accesible, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Foco, etiquetas y diálogos mejorados; no auditoría WCAG completa.

**Evidencia y archivos a revisar:** `app/components/layout/AppLayout.tsx`, `app/components/ui/Input.tsx`, `app/components/ui/Button.tsx`, `app/components/dashboard/AppointmentCalendar.tsx`, `app/globals.css`, `FRONTEND_SPRINT.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar teclado, foco visible, nombres y contraste en recorridos críticos. No ampliar a otras funciones del catálogo.

**Reglas:** Modal no pierde foco y errores se asocian a campos con lector de pantalla. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-044, entonces se debe verificar teclado, foco visible, nombres y contraste en recorridos críticos, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe modal no pierde foco y errores se asocian a campos con lector de pantalla, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-041. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, ux-ui, responsive, accessibility.

## HU-045 — Disponer de un canal de soporte

**Tipo:** Story · **Épica:** [VB-11](https://lizmonram.atlassian.net/browse/VB-11) · **Jira:** [VB-64](https://lizmonram.atlassian.net/browse/VB-64)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como usuario de Virtual Buddy, quiero disponer de un canal de soporte, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay canal de soporte operativo publicado y verificado.

**Evidencia y archivos a revisar:** `app/page.tsx`, `app/components/layout/AppLayout.tsx`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Publicar canal acordado, disponibilidad y recorrido de atención del piloto. No ampliar a otras funciones del catálogo.

**Reglas:** No prometer respuesta no cubierta ni enviar notas sensibles por URL. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-045, entonces se debe publicar canal acordado, disponibilidad y recorrido de atención del piloto, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe no prometer respuesta no cubierta ni enviar notas sensibles por URL, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, frontend, release-blocker.

## HU-046 — Bloquear y desbloquear clientes de un negocio

**Tipo:** Story · **Épica:** [VB-11](https://lizmonram.atlassian.net/browse/VB-11) · **Jira:** [VB-65](https://lizmonram.atlassian.net/browse/VB-65)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como dueño de negocio, quiero bloquear y desbloquear clientes de un negocio, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Bloquear/desbloquear cliente relacionado por negocio implementado.

**Evidencia y archivos a revisar:** `app/lib/moderation.ts`, `app/components/dashboard/BusinessModeration.tsx`, `app/api/v1/moderation/route.ts`, `tests/isolation.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar bloqueo solo del negocio propio y desbloqueo recupera reserva. No ampliar a otras funciones del catálogo.

**Reglas:** Otro negocio no hereda bloqueo y cita histórica no se elimina. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-046, entonces se debe verificar bloqueo solo del negocio propio y desbloqueo recupera reserva, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe otro negocio no hereda bloqueo y cita histórica no se elimina, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, backend.

## HU-047 — Administrar usuarios y negocios como super admin

**Tipo:** Story · **Épica:** [VB-11](https://lizmonram.atlassian.net/browse/VB-11) · **Jira:** [VB-66](https://lizmonram.atlassian.net/browse/VB-66)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 13 SP.

**Historia / objetivo:** Como administrador autorizado (rol aún inexistente), quiero administrar usuarios y negocios como super admin, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No existe rol super admin ni interfaz global.

**Evidencia y archivos a revisar:** `app/lib/auth.ts`, `app/lib/api/auth-input.ts`, `app/api/v1/auth/register/route.ts`, `app/api/v1/auth/login/route.ts`, `app/api/v1/auth/logout/route.ts`, `prisma/schema.prisma`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Diseñar privilegios mínimos y auditoría antes de administración global. No ampliar a otras funciones del catálogo.

**Reglas:** Sesión owner nunca obtiene acceso global por parámetros enviados. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-047, entonces se debe diseñar privilegios mínimos y auditoría antes de administración global, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe sesión owner nunca obtiene acceso global por parámetros enviados, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005,HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, fullstack, authentication, security.

## HU-048 — Gestionar privacidad y tratamiento de datos personales

**Tipo:** Story · **Épica:** [VB-11](https://lizmonram.atlassian.net/browse/VB-11) · **Jira:** [VB-67](https://lizmonram.atlassian.net/browse/VB-67)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como usuario de Virtual Buddy, quiero gestionar privacidad y tratamiento de datos personales, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay política aprobada ni flujo de retención/supresión.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `app/api/v1/appointment/route.ts`, `app/lib/api/endpoint.ts`, `BUSINESS_RULES.md`, `DECISION_LOG.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Aprobar minimización, retención, contacto y derechos; publicar información y controles mínimos acordados. No ampliar a otras funciones del catálogo.

**Reglas:** Solicitud de tercero no elimina datos; notas sensibles no se filtran a logs o directorio. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-048, entonces se debe aprobar minimización, retención, contacto y derechos; publicar información y controles mínimos acordados, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe solicitud de tercero no elimina datos; notas sensibles no se filtran a logs o directorio, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-007. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, fullstack, security, release-blocker.

## HU-049 — Consultar una landing comercial

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-68](https://lizmonram.atlassian.net/browse/VB-68)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como usuario de Virtual Buddy, quiero consultar una landing comercial, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Landing básica y metadatos existen; falta contenido comercial validado.

**Evidencia y archivos a revisar:** `app/page.tsx`, `app/layout.tsx`, `app/lib/site.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Explicar propuesta, funcionamiento, privacidad y CTA reservar/crear negocio. No ampliar a otras funciones del catálogo.

**Reglas:** No publicar promesas ni precios no aprobados; CTA respeta intención. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-049, entonces se debe explicar propuesta, funcionamiento, privacidad y CTA reservar/crear negocio, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe no publicar promesas ni precios no aprobados; CTA respeta intención, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-045,HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend.

## HU-050 — Compartir enlaces de reservas por WhatsApp y redes sociales

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-69](https://lizmonram.atlassian.net/browse/VB-69)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como cliente, quiero compartir enlaces de reservas por WhatsApp y redes sociales, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Enlaces públicos de reserva existen; sin acción integrada de compartir.

**Evidencia y archivos a revisar:** `app/explore/page.tsx`, `app/businesses/[id]/page.tsx`, `app/api/v1/directory/route.ts`, `app/lib/public-business.ts`, `app/lib/costa-rica-locations.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Compartir URL pública del negocio/servicio con fallback copiar. No ampliar a otras funciones del catálogo.

**Reglas:** Cancelar compartir no muestra error y enlace no incluye tokens ni contactos privados. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-050, entonces se debe compartir URL pública del negocio/servicio con fallback copiar, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cancelar compartir no muestra error y enlace no incluye tokens ni contactos privados, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-030,HU-032. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend.

## HU-051 — Generar códigos QR de reserva

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-70](https://lizmonram.atlassian.net/browse/VB-70)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como dueño de negocio, quiero generar códigos QR de reserva, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay generador de QR.

**Evidencia y archivos a revisar:** `app/explore/page.tsx`, `app/businesses/[id]/page.tsx`, `app/api/v1/directory/route.ts`, `app/lib/public-business.ts`, `app/lib/costa-rica-locations.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Generar QR del enlace público y verificar lectura real. No ampliar a otras funciones del catálogo.

**Reglas:** QR nunca contiene sesión y servicio retirado no permite reservar. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-051, entonces se debe generar QR del enlace público y verificar lectura real, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe QR nunca contiene sesión y servicio retirado no permite reservar, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-050. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, frontend.

## HU-052 — Consultar estadísticas y métricas del negocio

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-71](https://lizmonram.atlassian.net/browse/VB-71)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** S2 · **Versión objetivo:** v1.0 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como dueño de negocio, quiero consultar estadísticas y métricas del negocio, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Resumen usa subconjunto limitado a cien; no métricas agregadas completas.

**Evidencia y archivos a revisar:** `app/dashboard/page.tsx`, `app/lib/api/pagination.ts`, `app/api/v1/appointment/route.ts`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir métricas no financieras y agregar totales por rango del negocio. No ampliar a otras funciones del catálogo.

**Reglas:** Más de cien citas mantienen totales correctos y otro owner no consulta métricas. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-052, entonces se debe definir métricas no financieras y agregar totales por rango del negocio, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe más de cien citas mantienen totales correctos y otro owner no consulta métricas, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, fullstack.

## HU-053 — Contratar y administrar planes y suscripciones

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-72](https://lizmonram.atlassian.net/browse/VB-72)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P3 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.2 · **Tamaño:** 21 SP.

**Historia / objetivo:** Como dueño de negocio, quiero contratar y administrar planes y suscripciones, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay planes ni facturación recurrente.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `app/api/v1/service/route.ts`, `BUSINESS_RULES.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir oferta, proveedor y ciclo de suscripción con aprobación comercial. No ampliar a otras funciones del catálogo.

**Reglas:** Webhook repetido no cobra dos veces ni cambia permisos ajenos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-053, entonces se debe definir oferta, proveedor y ciclo de suscripción con aprobación comercial, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe webhook repetido no cobra dos veces ni cambia permisos ajenos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p3, fullstack.

## HU-054 — Pagar reservas en línea

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-73](https://lizmonram.atlassian.net/browse/VB-73)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P3 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.2 · **Tamaño:** 21 SP.

**Historia / objetivo:** Como dueño de negocio, quiero pagar reservas en línea, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay cobro de reservas ni integración de pagos.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `app/api/v1/service/route.ts`, `BUSINESS_RULES.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir pago/reembolso y estados separados de reserva. No ampliar a otras funciones del catálogo.

**Reglas:** Webhooks falsos o repetidos no confirman cobros ni sobrevenden. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-054, entonces se debe definir pago/reembolso y estados separados de reserva, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe webhooks falsos o repetidos no confirman cobros ni sobrevenden, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-012,HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p3, fullstack.

## HU-055 — Sincronizar calendarios externos

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-74](https://lizmonram.atlassian.net/browse/VB-74)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P2 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v1.1 · **Tamaño:** 13 SP.

**Historia / objetivo:** Como dueño de negocio, quiero sincronizar calendarios externos, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay OAuth de calendarios ni sincronización bidireccional.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `app/lib/booking.ts`, `BUSINESS_RULES.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir proveedor, consentimiento y fuente de conflictos. No ampliar a otras funciones del catálogo.

**Reglas:** Revocación detiene sincronización y reintentos no duplican eventos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-055, entonces se debe definir proveedor, consentimiento y fuente de conflictos, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe revocación detiene sincronización y reintentos no duplican eventos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-048,HU-031. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p2, fullstack.

## HU-056 — Administrar colaboradores y agendas independientes

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-75](https://lizmonram.atlassian.net/browse/VB-75)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P3 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v2.0 · **Tamaño:** 21 SP.

**Historia / objetivo:** Como dueño de negocio, quiero administrar colaboradores y agendas independientes, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** Una cuenta owner es un profesional; no agendas paralelas de staff.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/lib/calendar.ts`, `app/lib/calendar-conflicts.ts`, `app/components/dashboard/AvailabilityPlanner.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/business-schedule/weekly/route.ts`, `app/api/v1/schedule-block/route.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir colaboradores y permisos por agenda sin debilitar aislamiento. No ampliar a otras funciones del catálogo.

**Reglas:** Dos profesionales independientes no se bloquean mutuamente por el lock actual. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-056, entonces se debe definir colaboradores y permisos por agenda sin debilitar aislamiento, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe dos profesionales independientes no se bloquean mutuamente por el lock actual, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005,HU-020. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p3, fullstack, booking.

## HU-057 — Utilizar un asistente inteligente para gestionar reservas

**Tipo:** Story · **Épica:** [VB-12](https://lizmonram.atlassian.net/browse/VB-12) · **Jira:** [VB-76](https://lizmonram.atlassian.net/browse/VB-76)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P3 · **Responsable funcional:** Compartida: Lizbeth PO/FE + German Alonso BE · **Ciclo candidato:** Futuro · **Versión objetivo:** v2.0 · **Tamaño:** 21 SP.

**Historia / objetivo:** Como dueño de negocio, quiero utilizar un asistente inteligente para gestionar reservas, para operar y reservar con autonomía, integridad y claridad.

**Contexto actual:** No hay asistente de IA integrado.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `app/lib/booking.ts`, `BUSINESS_RULES.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir acciones autorizadas, coste y confirmación de cambios antes de construir. No ampliar a otras funciones del catálogo.

**Reglas:** Instrucciones externas no cambian permisos ni crean reservas sin validación del motor. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de HU-057, entonces se debe definir acciones autorizadas, coste y confirmación de cambios antes de construir, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe instrucciones externas no cambian permisos ni crean reservas sin validación del motor, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-031,HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Coordinar contrato BE antes de integrar FE; dos subtareas con un responsable cada una. Descomponer antes de desarrollo; no comprometida en los cinco ciclos.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p3, fullstack.

## TECH-001 — Consolidar una versión reproducible del repositorio

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-14](https://lizmonram.atlassian.net/browse/VB-14)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero consolidar una versión reproducible del repositorio, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Lockfile, Node objetivo y CI definidos; falta reproducción remota del commit.

**Evidencia y archivos a revisar:** `package.json`, `package-lock.json`, `.nvmrc`, `.github/workflows/ci.yml`, `.env.example`, `PRODUCTION_CHECKLIST.md`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Reproducir instalación, generate, lint, build y pruebas del SHA. No ampliar a otras funciones del catálogo.

**Reglas:** Instalación limpia no altera lockfile ni necesita credenciales de producción. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-001, entonces se debe reproducir instalación, generate, lint, build y pruebas del SHA, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe instalación limpia no altera lockfile ni necesita credenciales de producción, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** Sin dependencia previa de catálogo; confirmar alcance del ticket.. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, devops, release-blocker.

## TECH-002 — Actualizar dependencias y corregir vulnerabilidades

**Tipo:** Task · **Épica:** [VB-1](https://lizmonram.atlassian.net/browse/VB-1) · **Jira:** [VB-13](https://lizmonram.atlassian.net/browse/VB-13)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero actualizar dependencias y corregir vulnerabilidades, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Dependencias corregidas; npm audit de esta inspección devuelve cero alertas.

**Evidencia y archivos a revisar:** `package.json`, `package-lock.json`, `.nvmrc`, `.github/workflows/ci.yml`, `.env.example`, `PRODUCTION_CHECKLIST.md`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Mantener cero alertas aplicables altas/críticas con regresión aprobada. No ampliar a otras funciones del catálogo.

**Reglas:** Alerta nueva exige evaluación trazable y no un audit fix --force ciego. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-002, entonces se debe mantener cero alertas aplicables altas/críticas con regresión aprobada, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe alerta nueva exige evaluación trazable y no un audit fix --force ciego, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-001. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, devops, release-blocker.

## TECH-003 — Implementar validaciones de API

**Tipo:** Task · **Épica:** [VB-1](https://lizmonram.atlassian.net/browse/VB-1) · **Jira:** [VB-17](https://lizmonram.atlassian.net/browse/VB-17)

**Estado de implementación:** Implementada localmente; revisión pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero implementar validaciones de API, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Wrapper común protege 35 archivos y 71 handlers; suite local cubre entradas inválidas.

**Evidencia y archivos a revisar:** `app/lib/api/input.ts`, `app/lib/api/endpoint.ts`, `app/lib/api/responses.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Revalidar JSON, ID, fecha, tamaño, enums y errores esperables 4xx. No ampliar a otras funciones del catálogo.

**Reglas:** JSON inválido, FK ajena o valor fuera de rango no produce 500 ni stack público. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-003, entonces se debe revalidar JSON, ID, fecha, tamaño, enums y errores esperables 4xx, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe JSON inválido, FK ajena o valor fuera de rango no produce 500 ni stack público, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** Sin dependencia previa de catálogo; confirmar alcance del ticket.. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, release-blocker.

## TECH-004 — Implementar rate limiting y protección CSRF

**Tipo:** Task · **Épica:** [VB-1](https://lizmonram.atlassian.net/browse/VB-1) · **Jira:** [VB-18](https://lizmonram.atlassian.net/browse/VB-18)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero implementar rate limiting y protección CSRF, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Contadores PostgreSQL, HMAC, 429 y Origin guard implementados; proxy y limpieza no probados en nube.

**Evidencia y archivos a revisar:** `app/lib/api/rate-limit.ts`, `app/lib/api/endpoint.ts`, `proxy.ts`, `next.config.ts`, `scripts/rate-limit-maintenance.mjs`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar límites multiinstancia, proxy confiable y mantenimiento programado. No ampliar a otras funciones del catálogo.

**Reglas:** IP falsa no evita cuotas; almacenamiento caído produce 503 sin ejecutar escritura. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-004, entonces se debe verificar límites multiinstancia, proxy confiable y mantenimiento programado, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe IP falsa no evita cuotas; almacenamiento caído produce 503 sin ejecutar escritura, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-003,TECH-009. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, security, release-blocker.

## TECH-005 — Configurar Neon PostgreSQL

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-77](https://lizmonram.atlassian.net/browse/VB-77)

**Estado de implementación:** No verificada externamente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero configurar Neon PostgreSQL, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Neon es propuesta; no hay evidencia de instancia, conexiones ni operación remota.

**Evidencia y archivos a revisar:** `package.json`, `package-lock.json`, `.nvmrc`, `.github/workflows/ci.yml`, `.env.example`, `PRODUCTION_CHECKLIST.md`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Configurar entorno aprobado y comprobar TLS/conexiones sin tocar producción. No ampliar a otras funciones del catálogo.

**Reglas:** Secretos no se versionan y staging no apunta a datos de clientes reales. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-005, entonces se debe configurar entorno aprobado y comprobar TLS/conexiones sin tocar producción, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe secretos no se versionan y staging no apunta a datos de clientes reales, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-009. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, devops, release-blocker.

## TECH-006 — Implementar migraciones versionadas de Prisma

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-78](https://lizmonram.atlassian.net/browse/VB-78)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 8 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero implementar migraciones versionadas de Prisma, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Solo baseline propuesto; quedó desactualizado al añadir rate limiting.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `prisma/proposals/0001_baseline.sql`, `prisma/sql/request-rate-limits.sql`, `prisma/sql/users-email-lowercase.sql`, `PRODUCTION_CHECKLIST.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Generar migraciones revisables y ensayar base vacía y copia aislada con datos. No ampliar a otras funciones del catálogo.

**Reglas:** No aplicar baseline de creación a una base existente ni usar reset en producción. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-006, entonces se debe generar migraciones revisables y ensayar base vacía y copia aislada con datos, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe no aplicar baseline de creación a una base existente ni usar reset en producción, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, database, devops, release-blocker.

## TECH-007 — Configurar backups y comprobar restauración

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-79](https://lizmonram.atlassian.net/browse/VB-79)

**Estado de implementación:** No verificada externamente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero configurar backups y comprobar restauración, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** No hay restore real registrado ni RPO/RTO aprobado.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `prisma/proposals/0001_baseline.sql`, `prisma/sql/request-rate-limits.sql`, `prisma/sql/users-email-lowercase.sql`, `PRODUCTION_CHECKLIST.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Definir backup, acceso, retención y restaurar en destino aislado. No ampliar a otras funciones del catálogo.

**Reglas:** Fallo de restore bloquea piloto; no sobrescribir la fuente. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-007, entonces se debe definir backup, acceso, retención y restaurar en destino aislado, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe fallo de restore bloquea piloto; no sobrescribir la fuente, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-005,TECH-006. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, database, devops, release-blocker.

## TECH-008 — Configurar Vercel

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-80](https://lizmonram.atlassian.net/browse/VB-80)

**Estado de implementación:** No verificada externamente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero configurar Vercel, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Vercel es host propuesto; no hay despliegue verificable en el repositorio.

**Evidencia y archivos a revisar:** `package.json`, `package-lock.json`, `.nvmrc`, `.github/workflows/ci.yml`, `.env.example`, `PRODUCTION_CHECKLIST.md`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Preparar staging protegido y configuración de producción para aprobación. No ampliar a otras funciones del catálogo.

**Reglas:** No publicar ni promover sin autorización y no ejecutar seed en despliegue. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-008, entonces se debe preparar staging protegido y configuración de producción para aprobación, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe no publicar ni promover sin autorización y no ejecutar seed en despliegue, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-005,TECH-009. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, devops, release-blocker.

## TECH-009 — Separar desarrollo, staging y producción

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-81](https://lizmonram.atlassian.net/browse/VB-81)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S2 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero separar desarrollo, staging y producción, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** env.example y base de tests aislada existen; separación cloud no verificada.

**Evidencia y archivos a revisar:** `package.json`, `package-lock.json`, `.nvmrc`, `.github/workflows/ci.yml`, `.env.example`, `PRODUCTION_CHECKLIST.md`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Separar URLs, secretos y accesos de desarrollo/staging/producción. No ampliar a otras funciones del catálogo.

**Reglas:** Test rechaza base remota/no _test y nunca usa datos comerciales compartidos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-009, entonces se debe separar URLs, secretos y accesos de desarrollo/staging/producción, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe test rechaza base remota/no _test y nunca usa datos comerciales compartidos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-001. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, devops, release-blocker.

## TECH-010 — Implementar CI/CD

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-82](https://lizmonram.atlassian.net/browse/VB-82)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero implementar CI/CD, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Workflow Node24/Postgres17 existe; ejecución remota no verificada.

**Evidencia y archivos a revisar:** `package.json`, `package-lock.json`, `.nvmrc`, `.github/workflows/ci.yml`, `.env.example`, `PRODUCTION_CHECKLIST.md`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Obtener checks remotos del SHA y aprobación manual de promoción. No ampliar a otras funciones del catálogo.

**Reglas:** Check fallido bloquea merge/release; logs no incluyen secretos. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-010, entonces se debe obtener checks remotos del SHA y aprobación manual de promoción, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe check fallido bloquea merge/release; logs no incluyen secretos, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-001,TECH-009. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, devops, release-blocker.

## TECH-011 — Configurar Resend

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-83](https://lizmonram.atlassian.net/browse/VB-83)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S3 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero configurar Resend, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Integración HTTP Resend implementada; remitente y entrega real sin verificar.

**Evidencia y archivos a revisar:** `app/lib/booking-email.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `.env.example`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Configurar remitente verificado y observar entrega a ambas partes. No ampliar a otras funciones del catálogo.

**Reglas:** API key no sale al navegador y proveedor fallido no borra reserva. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-011, entonces se debe configurar remitente verificado y observar entrega a ambas partes, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe API key no sale al navegador y proveedor fallido no borra reserva, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-009. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, notification, release-blocker.

## TECH-012 — Configurar HTTPS y cabeceras de seguridad

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-84](https://lizmonram.atlassian.net/browse/VB-84)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero configurar HTTPS y cabeceras de seguridad, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Cabeceras, cookie secure y protección de origen locales; TLS/proxy externos pendientes.

**Evidencia y archivos a revisar:** `app/lib/api/rate-limit.ts`, `app/lib/api/endpoint.ts`, `proxy.ts`, `next.config.ts`, `scripts/rate-limit-maintenance.mjs`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar HTTPS, cookie y origen en host canónico y preview acordado. No ampliar a otras funciones del catálogo.

**Reglas:** Origin externo/null no autoriza escritura y cabecera falsa no se confía. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-012, entonces se debe verificar HTTPS, cookie y origen en host canónico y preview acordado, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe Origin externo/null no autoriza escritura y cabecera falsa no se confía, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-008. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, security, release-blocker.

## TECH-013 — Implementar monitoreo, logs y alertas

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-85](https://lizmonram.atlassian.net/browse/VB-85)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero implementar monitoreo, logs y alertas, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Request-id y errores genéricos existen; no alertas operativas verificadas.

**Evidencia y archivos a revisar:** `app/lib/api/rate-limit.ts`, `app/lib/api/endpoint.ts`, `proxy.ts`, `next.config.ts`, `scripts/rate-limit-maintenance.mjs`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Monitorizar disponibilidad, errores, correos, cuotas y capacidad con responsable. No ampliar a otras funciones del catálogo.

**Reglas:** Alerta de fallo sintético llega sin exponer notas, tokens o datos personales. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-013, entonces se debe monitorizar disponibilidad, errores, correos, cuotas y capacidad con responsable, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe alerta de fallo sintético llega sin exponer notas, tokens o datos personales, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-008,HU-048. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, security, release-blocker.

## TECH-014 — Preparar procedimiento de rollback

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-86](https://lizmonram.atlassian.net/browse/VB-86)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero preparar procedimiento de rollback, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Hay checklist y borrador de rollback; sin simulacro.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `prisma/proposals/0001_baseline.sql`, `prisma/sql/request-rate-limits.sql`, `prisma/sql/users-email-lowercase.sql`, `PRODUCTION_CHECKLIST.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Ensayar rollback de aplicación y compatibilidad de esquema con RTO definido. No ampliar a otras funciones del catálogo.

**Reglas:** Rollback no descarta reservas confirmadas y no ejecuta migración destructiva improvisada. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-014, entonces se debe ensayar rollback de aplicación y compatibilidad de esquema con RTO definido, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe rollback no descarta reservas confirmadas y no ejecuta migración destructiva improvisada, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-006,TECH-007,TECH-010. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, database, devops, release-blocker.

## TECH-015 — Optimizar consultas y paginación

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-87](https://lizmonram.atlassian.net/browse/VB-87)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero optimizar consultas y paginación, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Paginación existe; resumen truncado a cien y coste del contador por request sin dimensionar.

**Evidencia y archivos a revisar:** `app/dashboard/page.tsx`, `app/lib/api/pagination.ts`, `app/api/v1/appointment/route.ts`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Perfilar consultas reales y eliminar truncamientos de recorridos críticos. No ampliar a otras funciones del catálogo.

**Reglas:** Paginar sin duplicar/perder filas y comparar plan/latencia antes y después. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-015, entonces se debe perfilar consultas reales y eliminar truncamientos de recorridos críticos, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe paginar sin duplicar/perder filas y comparar plan/latencia antes y después, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** QA-007. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, backend.

## TECH-016 — Validar concurrencia, transacciones y pooling en Neon

**Tipo:** Task · **Épica:** [VB-9](https://lizmonram.atlassian.net/browse/VB-9) · **Jira:** [VB-88](https://lizmonram.atlassian.net/browse/VB-88)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero validar concurrencia, transacciones y pooling en Neon, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Locks y concurrencia local probados; pooling Neon no verificado.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Ensayar último cupo multiinstancia con conexiones pool y timeouts reales. No ampliar a otras funciones del catálogo.

**Reglas:** Capacidad nunca se excede y lock conserva serialización con pool transaccional. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de TECH-016, entonces se debe ensayar último cupo multiinstancia con conexiones pool y timeouts reales, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe capacidad nunca se excede y lock conserva serialización con pool transaccional, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-005,TECH-006,HU-022. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, booking, group-session, release-blocker.

## QA-001 — Pruebas de autenticación y autorización

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-89](https://lizmonram.atlassian.net/browse/VB-89)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero pruebas de autenticación y autorización, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Suite directa y HTTP previa; no revisión completa en staging.

**Evidencia y archivos a revisar:** `app/lib/auth.ts`, `app/lib/api/auth-input.ts`, `app/api/v1/auth/register/route.ts`, `app/api/v1/auth/login/route.ts`, `app/api/v1/auth/logout/route.ts`, `prisma/schema.prisma`, `tests/production-security.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Ejecutar credenciales válidas/inválidas, expiración, logout y abuso en staging. No ampliar a otras funciones del catálogo.

**Reglas:** No autenticar contraseña incorrecta ni JWT manipulado. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-001, entonces se debe ejecutar credenciales válidas/inválidas, expiración, logout y abuso en staging, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe no autenticar contraseña incorrecta ni JWT manipulado, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-001,HU-002,TECH-004. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, authentication, security, release-blocker, qa.

## QA-002 — Pruebas de aislamiento entre negocios

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-90](https://lizmonram.atlassian.net/browse/VB-90)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero pruebas de aislamiento entre negocios, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Suite local de aislamiento pasa; entorno remoto no validado.

**Evidencia y archivos a revisar:** `app/lib/public-business.ts`, `app/api/v1/business/route.ts`, `app/api/v1/catalog/route.ts`, `app/api/v1/appointment/route.ts`, `tests/isolation.test.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Matriz dos owners, varios negocios y cliente sobre lecturas/escrituras. No ampliar a otras funciones del catálogo.

**Reglas:** Ningún ID ajeno expone datos ni cambia destino de relaciones. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-002, entonces se debe matriz dos owners, varios negocios y cliente sobre lecturas/escrituras, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe ningún ID ajeno expone datos ni cambia destino de relaciones, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-005,TECH-005. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, security, release-blocker, qa.

## QA-003 — Pruebas de reservas individuales

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-91](https://lizmonram.atlassian.net/browse/VB-91)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero pruebas de reservas individuales, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Reservas y colisión local cubiertas; falta regresión de release.

**Evidencia y archivos a revisar:** `app/lib/booking.ts`, `app/api/v1/service/[serviceId]/slots/route.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `app/services/[id]/page.tsx`, `tests/isolation.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Verificar slots, commit, confirmación y doble reserva en staging. No ampliar a otras funciones del catálogo.

**Reglas:** Doble clic o carrera no crea dos citas para una plaza. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-003, entonces se debe verificar slots, commit, confirmación y doble reserva en staging, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe doble clic o carrera no crea dos citas para una plaza, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-031,TECH-016. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, booking, release-blocker, qa.

## QA-004 — Pruebas de concurrencia y capacidad grupal

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-92](https://lizmonram.atlassian.net/browse/VB-92)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S1 · **Versión objetivo:** v0.8 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero pruebas de concurrencia y capacidad grupal, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Dos de tres concurrentes y duplicado ya probados localmente.

**Evidencia y archivos a revisar:** `app/lib/flexible-schedule.ts`, `app/lib/booking.ts`, `app/components/dashboard/schedule-editors.tsx`, `app/api/v1/business-schedule/route.ts`, `app/api/v1/appointment/route.ts`, `tests/backend-sprint.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Revalidar creación de grupo, último cupo y liberación con evidencias. No ampliar a otras funciones del catálogo.

**Reglas:** Cancelación concurrente no sobrevende y cliente no duplica plaza. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-004, entonces se debe revalidar creación de grupo, último cupo y liberación con evidencias, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cancelación concurrente no sobrevende y cliente no duplica plaza, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-022. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, booking, group-session, release-blocker, qa.

## QA-005 — Pruebas end-to-end del owner

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-93](https://lizmonram.atlassian.net/browse/VB-93)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero pruebas end-to-end del owner, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Recorridos manuales previos; no automatización owner completa de release.

**Evidencia y archivos a revisar:** `app/components/dashboard/AppointmentCalendar.tsx`, `app/components/dashboard/AgendaDay.tsx`, `app/components/dashboard/agenda-events.ts`, `app/my-appointments/page.tsx`, `SOLICITUD_BACKEND_FE_GRUPOS.md`, `tests/frontend-ui.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Ejecutar crear negocio/servicio/horario/grupo/reserva/gestionar/bloquear. No ampliar a otras funciones del catálogo.

**Reglas:** Cambio de negocio no contamina agenda ni pierde foco en acciones críticas. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-005, entonces se debe ejecutar crear negocio/servicio/horario/grupo/reserva/gestionar/bloquear, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cambio de negocio no contamina agenda ni pierde foco en acciones críticas, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-007,HU-013,HU-023. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, frontend, booking, ux-ui, release-blocker, qa.

## QA-006 — Pruebas end-to-end del cliente

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-94](https://lizmonram.atlassian.net/browse/VB-94)

**Estado de implementación:** Parcial · **Prioridad configurada:** P0 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero pruebas end-to-end del cliente, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Reserva navegador previa; autoservicio futuro aún pendiente.

**Evidencia y archivos a revisar:** `app/lib/auth-navigation.ts`, `app/components/auth/RegisterForm.tsx`, `app/components/auth/LoginForm.tsx`, `app/dashboard/page.tsx`, `tests/frontend-ui.test.ts`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Ejecutar explorar, login/registro contextual, reservar y consultar propias. No ampliar a otras funciones del catálogo.

**Reglas:** Owner como cliente sigue viendo solo sus reservas personales. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-006, entonces se debe ejecutar explorar, login/registro contextual, reservar y consultar propias, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe owner como cliente sigue viendo solo sus reservas personales, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-030,HU-032,HU-033. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, frontend, release-blocker, qa.

## QA-007 — Pruebas de rendimiento

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-95](https://lizmonram.atlassian.net/browse/VB-95)

**Estado de implementación:** No verificada externamente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero pruebas de rendimiento, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** No hay carga representativa ni umbrales acordados.

**Evidencia y archivos a revisar:** `app/dashboard/page.tsx`, `app/lib/api/pagination.ts`, `app/api/v1/appointment/route.ts`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Acordar usuarios/rps/p95/errores y ejecutar carga sintética aislada. No ampliar a otras funciones del catálogo.

**Reglas:** Detener ante sobreventa o degradación que exceda presupuesto aprobado. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-007, entonces se debe acordar usuarios/rps/p95/errores y ejecutar carga sintética aislada, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe detener ante sobreventa o degradación que exceda presupuesto aprobado, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-005,TECH-009. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, release-blocker, qa.

## QA-008 — Pruebas responsive y accesibilidad

**Tipo:** Task · **Épica:** [VB-8](https://lizmonram.atlassian.net/browse/VB-8) · **Jira:** [VB-24](https://lizmonram.atlassian.net/browse/VB-24)

**Estado de implementación:** Parcial · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero pruebas responsive y accesibilidad, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Muestras390/1440 y teclado; falta matriz completa y lector.

**Evidencia y archivos a revisar:** `app/components/layout/AppLayout.tsx`, `app/components/ui/Input.tsx`, `app/components/ui/Button.tsx`, `app/components/dashboard/AppointmentCalendar.tsx`, `app/globals.css`, `FRONTEND_SPRINT.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Ejecutar móvil/tablet/escritorio, zoom, teclado, contraste y lector. No ampliar a otras funciones del catálogo.

**Reglas:** Ningún recorrido crítico depende de ratón ni queda bloqueado al ampliar. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-008, entonces se debe ejecutar móvil/tablet/escritorio, zoom, teclado, contraste y lector, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe ningún recorrido crítico depende de ratón ni queda bloqueado al ampliar, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-041,HU-044. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, ux-ui, responsive, accessibility, qa.

## QA-009 — Validar entrega real de correos

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-96](https://lizmonram.atlassian.net/browse/VB-96)

**Estado de implementación:** No verificada externamente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S3 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero validar entrega real de correos, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Envío API no demuestra entrega en bandeja.

**Evidencia y archivos a revisar:** `app/lib/booking-email.ts`, `app/api/v1/appointment/route.ts`, `app/api/v1/appointment/[appointmentId]/route.ts`, `.env.example`, `prisma/schema.prisma`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Recibir confirmación en dos buzones controlados y registrar identificadores sin PII. No ampliar a otras funciones del catálogo.

**Reglas:** Probar rechazo/timeout y confirmar que cita permanece con resultado de correo claro. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-009, entonces se debe recibir confirmación en dos buzones controlados y registrar identificadores sin PII, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe probar rechazo/timeout y confirmar que cita permanece con resultado de correo claro, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-011,HU-037. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, notification, release-blocker, qa.

## QA-010 — Validar backups y recuperación

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-97](https://lizmonram.atlassian.net/browse/VB-97)

**Estado de implementación:** No verificada externamente · **Prioridad configurada:** P0 · **Responsable funcional:** Backend Lead: German Alonso (alonso montero) · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero validar backups y recuperación, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Sin prueba de backup/restore del entorno elegido.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `prisma/proposals/0001_baseline.sql`, `prisma/sql/request-rate-limits.sql`, `prisma/sql/users-email-lowercase.sql`, `PRODUCTION_CHECKLIST.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Restaurar copia aislada y validar integridad/conteos con tiempos. No ampliar a otras funciones del catálogo.

**Reglas:** Credenciales y datos de respaldo quedan restringidos y fuente intacta. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-010, entonces se debe restaurar copia aislada y validar integridad/conteos con tiempos, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe credenciales y datos de respaldo quedan restringidos y fuente intacta, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** TECH-007,TECH-014. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, backend, database, devops, release-blocker, qa.

## QA-011 — Validar políticas y privacidad

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-98](https://lizmonram.atlassian.net/browse/VB-98)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S4 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero validar políticas y privacidad, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** Contenido y proceso de privacidad no aprobados.

**Evidencia y archivos a revisar:** `prisma/schema.prisma`, `app/api/v1/appointment/route.ts`, `app/lib/api/endpoint.ts`, `BUSINESS_RULES.md`, `DECISION_LOG.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Obtener revisión responsable y comprobar textos/contacto/retención implementados. No ampliar a otras funciones del catálogo.

**Reglas:** No declarar cumplimiento legal automático ni publicar políticas sin aprobación. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-011, entonces se debe obtener revisión responsable y comprobar textos/contacto/retención implementados, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe no declarar cumplimiento legal automático ni publicar políticas sin aprobación, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** HU-048,HU-045. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, frontend, security, release-blocker, qa.

## QA-012 — Aprobar release de beta privada

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-99](https://lizmonram.atlassian.net/browse/VB-99)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P0 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 2 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero aprobar release de beta privada, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** No existe acta de aprobación de release.

**Evidencia y archivos a revisar:** `package.json`, `package-lock.json`, `.nvmrc`, `.github/workflows/ci.yml`, `.env.example`, `PRODUCTION_CHECKLIST.md`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Ambos responsables revisan evidencia y firman go/no-go de beta acompañada. No ampliar a otras funciones del catálogo.

**Reglas:** Cualquier P0 abierto bloquea publicación; no mover a Done automáticamente. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-012, entonces se debe ambos responsables revisan evidencia y firman go/no-go de beta acompañada, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe cualquier P0 abierto bloquea publicación; no mover a Done automáticamente, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** QA-001,QA-002,QA-003,QA-004,QA-005,QA-006,QA-007,QA-008,QA-009,QA-010,QA-011,HU-045,HU-048,TECH-013,TECH-014. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p0, frontend, devops, release-blocker, qa.

## QA-013 — Incorporar los primeros cinco profesionales

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-100](https://lizmonram.atlassian.net/browse/VB-100)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 5 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero incorporar los primeros cinco profesionales, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** No hay evidencia de cinco profesionales activos en piloto.

**Evidencia y archivos a revisar:** `app/page.tsx`, `app/components/layout/AppLayout.tsx`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Incorporar cinco con consentimiento y prueba guiada de su agenda. No ampliar a otras funciones del catálogo.

**Reglas:** Incidencia crítica pausa nuevas altas sin eliminar reservas. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-013, entonces se debe incorporar cinco con consentimiento y prueba guiada de su agenda, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe incidencia crítica pausa nuevas altas sin eliminar reservas, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** QA-012,HU-045. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, qa.

## QA-014 — Recopilar feedback y registrar bugs

**Tipo:** Task · **Épica:** [VB-10](https://lizmonram.atlassian.net/browse/VB-10) · **Jira:** [VB-101](https://lizmonram.atlassian.net/browse/VB-101)

**Estado de implementación:** Pendiente · **Prioridad configurada:** P1 · **Responsable funcional:** Frontend Lead: Lizbeth Montero · **Ciclo candidato:** S5 · **Versión objetivo:** v0.9 · **Tamaño:** 3 SP.

**Historia / objetivo:** Como equipo responsable del lanzamiento, quiero recopilar feedback y registrar bugs, para disponer de evidencia verificable para una publicación segura.

**Contexto actual:** No hay circuito de feedback del piloto.

**Evidencia y archivos a revisar:** `app/page.tsx`, `app/components/layout/AppLayout.tsx`, `RELEASE_PLAN.md`. Las referencias de funciones inexistentes indican el modelo o módulo que evidencia su ausencia, no código implementado.

**Alcance funcional y resultado:** Registrar feedback reproducible, severidad y enlace a bug real. No ampliar a otras funciones del catálogo.

**Reglas:** No publicar datos sensibles y no crear Bugs de funciones simplemente pendientes. Aplican aislamiento, hora de Costa Rica e integridad de reservas cuando corresponda. Ninguna regla propuesta sustituye automáticamente las reglas efectivas.

**Criterios de aceptación propuestos:**

- **Éxito:** Dado que están disponibles las dependencias y los datos de prueba autorizados, cuando se ejecuta el recorrido de QA-014, entonces se debe registrar feedback reproducible, severidad y enlace a bug real, con evidencia del resultado.
- **Error y límite:** Dado el límite o fallo descrito, cuando se intenta completar la operación, entonces se debe no publicar datos sensibles y no crear Bugs de funciones simplemente pendientes, sin cambios parciales ni pérdida de datos.
- **Permisos:** Dado un usuario sin sesión o sin propiedad/participación requerida, cuando consulta o modifica datos privados de este recorrido, entonces la API deniega el acceso según contrato y la UI no ofrece acciones privilegiadas. Si el recorrido es público o solo infraestructura, comprobar que la respuesta/artefacto contiene únicamente datos públicos o acceso operativo restringido.
- **Regresión:** Dada una cuenta que también posee negocios y una reserva vigente, cuando se ejecuta este recorrido con sus límites, entonces sus reservas y datos de otros negocios permanecen intactos; las verificaciones de infraestructura usan exclusivamente entornos aislados.

**Dependencias:** QA-013. Resolverlas antes del criterio que las necesita; no implican rehacer funcionalidades existentes.

**Consideraciones técnicas:** Reutilizar los módulos referenciados y [API_CONTRACTS.md](API_CONTRACTS.md). Mantener contratos y alcance existentes salvo cambio aprobado. Candidato al ciclo, sujeto a capacidad y decisiones.

**Casos de prueba:** recorrido exitoso anterior; fallo/límite específico; acceso sin autorización; regresión owner-cliente y datos activos/inactivos. Registrar entrada sintética, salida esperada/real, SHA y entorno; no sustituir evidencia de entrega, restore o nube por mocks. Para tareas operativas registrar también permisos, destino, tiempos y recuperación.

**Definition of Done:** criterios de esta entrada aprobados y cumplidos, revisión por la otra persona, pruebas pertinentes sin regresiones, documentación/contrato actualizados y evidencia del SHA; staging cuando corresponda. Aplicar [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md). No transición automática a Listo.

**Etiquetas propuestas:** p1, frontend, qa.


# Sprint backend — seguridad, APIs y preparación operativa

Fecha: 30 de noviembre de 2026. Base al comenzar: commit `36efdc7`, árbol limpio. Se consultaron AUDITORIA_APP.md y ROADMAP_IMPLEMENTACION.md y se contrastaron con rutas, utilidades, esquema, lockfile, configuración y pruebas. La auditoría original conserva su carácter histórico.

## Estado identificado antes de implementar

| Tarea solicitada | Ya resuelto al iniciar | Pendiente identificado |
| --- | --- | --- |
| 1. Dependencias / P0-01 | Next 16.4.6, Vitest 4.1.12, lockfile y CI preparados en el commit anterior | Instalación limpia, runtime LTS comprobado, verificar cadena Prisma |
| 2. Vulnerabilidades / P0-02 | Correcciones previas de Next y Vitest, cero críticas de runtime | Cuatro altas en cadena Prisma y alertas de herramientas; no era necesario migrar el motor a Prisma 7 |
| 3. Desactivados / P0-03 | Proyección pública y filtros activos de servicios, directorio y detalles ya endurecidos | Verificar cada padre inactivo por separado; filtrar expansiones privadas y registros archivados |
| 4. Aislamiento / P0-03 | Scopes de dueño, self-only, locks, horarios privados y 22 pruebas existentes | Ampliar regresión de CRUD, destinos y participantes; preservar historial legítimo |
| 5–6. Validación/500 / P0-04 | Registro/login, sort de notificaciones, Origin y request-id corregidos | CRUD legado, tipos, límites de tamaño, IDs fuera de PostgreSQL Int, paginación y frontera común de errores |
| 7. Abuso / P0-04 | Propuesta de contadores, pendiente por decisión anterior | Implementar almacenamiento distribuido bajo la instrucción expresa de este sprint y probarlo aisladamente |
| 8. Grupos | Motor funcional: capacidad compartida, locks, sobreventa y cancelación del dueño | Contrato frontend explícito de capacidad total y consulta de participantes por slot |
| 9. Contratos | Cliente API compartido normaliza envoltorios | Documento verificable de permisos, campos, errores y diferencias heredadas |
| 10. Pruebas | 22 pruebas y ensayos HTTP históricos | Integración adicional, concurrencia de contadores, dos procesos HTTP, instalación limpia y Node 24 |

La instrucción actual de implementar rate limiting sustituye la anterior decisión de mantener su propuesta pendiente, exclusivamente dentro del alcance local del sprint. No autoriza contratar servicios, desplegar, aplicar un baseline a datos existentes ni abrir administración global.

## Resultado por tarea independiente

### T1 — Dependencias reproducibles (P0-01)

**Archivos:** package.json, package-lock.json, .nvmrc, .github/workflows/ci.yml. Complejidad M; dependencia: instalación npm y runtime objetivo.

Se fijan Next y Prisma/cliente y Vitest en sus versiones verificadas. Se eliminan bcrypt nativo sin uso y @types/bcryptjs redundante; aplicación y seed utilizan bcryptjs con sus tipos incluidos. .nvmrc selecciona Node 24; engines exige al menos 22.12.0. Se ejecutó npm ci y se comprobó build y suite con Node **24.23.0**, instalado temporalmente sin cambiar el Node global. CI mantiene Node 24 y eleva el umbral de rechazo a alertas altas. No se ejecutó el runner remoto de GitHub ni un despliegue del proveedor. npm ls --depth=0 no reporta dependencias requeridas faltantes o inválidas; sí marca seis paquetes WASM como extraneous incluso después de npm ci. Se registra ese residuo de instalación para seguimiento, sin añadirlo a package.json ni borrarlo manualmente.

**Aceptación:** lockfile reproducible, Prisma generado, tipos/build y suite válidos en LTS. Cumplido localmente. La reproducción desde el futuro commit en CI remoto requiere que estos cambios se revisen y se incorporen a git; no se creó commit automáticamente.

### T2 — Vulnerabilidades aplicables (P0-02)

**Archivos:** package.json y package-lock.json. Complejidad M; dependencia T1.

Se mantiene Prisma 6.19.3. Overrides acotados a @prisma/config usan deepmerge-ts 8.0.0 y effect 3.22.1, eliminando la cadena vulnerable sin adoptar Prisma 7. Se actualizaron transitivas compatibles del tooling con npm audit fix, sin --force. Se verificó explícitamente la carga de un archivo de configuración por @prisma/config, además de generate, db push aislado y build; el cambio mayor de deepmerge sigue siendo una decisión técnica a revisar si se introduce configuración Prisma más compleja.

**Aceptación:** npm audit completo final: **0 vulnerabilidades** (0 bajas, moderadas, altas o críticas); el informe incluye herramientas. npm ci y pruebas pasan después del lockfile final. Es una lectura del registro a esta fecha, no una garantía contra vulnerabilidades futuras. ESLint 9 emite aviso de soporte de versión al instalar; su migración mayor requiere evaluar compatibilidad con eslint-config-next, no se fuerza aquí.

Referencias primarias: [deepmerge-ts 8](https://github.com/RebeccaStevens/deepmerge-ts/releases/tag/v8.0.0), [advisory de Effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw). La versión 8 modifica combinaciones de Map; no se encontró uso de ese comportamiento en la configuración actual, y el cargador real se ejecutó correctamente.

### T3 — Contenido desactivado (P0-03)

**Archivos:** rutas business, catalog y detalle, inventory y detalle, item y detalle, user y detalle, profile y detalle; tests/backend-sprint.test.ts. Complejidad M; dependencia: proyección pública existente.

Se excluyen servicios archivados de catálogos, catálogos/inventarios archivados de negocios, items archivados de detalles y relaciones desactivadas de expansiones personales. Los detalles privados y sus modificaciones dejan de operar sobre registros archivados. El catálogo usa activos por defecto. Se mantienen los filtros públicos implementados anteriormente y se prueban independientemente dueño, negocio, catálogo y servicio desactivados. La consulta pública state=false no publica archivos privados.

**Aceptación:** colección, detalle y slots no exponen servicios retirados; expansiones filtradas y bajas lógicas respetadas. Verificado con PostgreSQL. Las citas históricas siguen disponibles a sus participantes autorizados; ocultar un servicio no borra reservas.

### T4 — Aislamiento de negocios (P0-03)

**Archivos:** mismos CRUD anteriores, appointment y detalle, tests/isolation.test.ts, tests/production-security.test.ts, tests/backend-sprint.test.ts. Complejidad M; dependencia T3.

Se mantienen los filtros de propiedad de sesión y los locks existentes. Nuevas pruebas cubren destino ajeno en CRUD, padres desactivados, acceso a participantes y consulta personal. No se incorporan roles ni permisos globales. Las escrituras rechazan asociaciones con inventario/negocio ajeno; las consultas de grupos no amplían visibleAppointments. El contacto del cliente se habilita en la agenda del dueño que corresponde.

**Aceptación:** negar lectura privada y cambios ajenos; conservar las reservas propias de una cuenta que también es dueña. Suite y flujos HTTP confirman el aislamiento ensayado. No se afirma cobertura exhaustiva de todas las combinaciones de parámetros.

### T5 — Validación común y T6 — Errores de entrada (P0-04)

**Archivos:** app/lib/api/input.ts, endpoint.ts, pagination.ts, responses.ts; los 35 archivos de rutas v1 (71 handlers); app/lib/auth.ts; helpers JSON de pruebas. Complejidad L; dependencia T3–T4.

Cada handler v1 utiliza apiEndpoint. Se valida objeto JSON, UTF-8, máximo real de 64 KiB, Content-Type presente, IDs positivos Int32, tipos y límites de campos comunes, enums, listas acotadas, parámetros de fecha y offset de paginación. Los validadores de negocio existentes siguen comprobando intervalos, relaciones, permisos y conflictos. Se admite un máximo de 100 parámetros de query y 2048 caracteres por valor. Campos requeridos del CRUD legado se verifican antes de escribir.

La frontera traduce errores esperables de Prisma a 400/404/409, inicialización/indisponibilidad a 503 y fallos inesperados a 500 genérico, con request-id y registro sin payload, credenciales ni mensajes internos de base. Login/me/logout dejan de interceptar errores que necesitan correlación común; registro conserva el caso de email duplicado. La sesión valida userId del JWT y distingue token inválido de fallo de base: este último no se convierte silenciosamente en un falso 401.

**Aceptación:** JSON inválido/null/array, tipos incorrectos, IDs fuera de rango, fechas imposibles y payload sobredimensionado producen 4xx; las transacciones y mutaciones válidas conservan su contrato. Verificado en nuevas pruebas, más regresión existente. No se reemplaza cada esquema de negocio por una biblioteca nueva ni se asegura que toda entrada futura quede cubierta: nuevas rutas deben usar la misma frontera y añadir pruebas de su contrato.

### T7 — Rate limiting distribuido (P0-04)

**Archivos:** app/lib/api/rate-limit.ts, endpoint.ts, responses.ts; prisma/schema.prisma, prisma/sql/request-rate-limits.sql; scripts/rate-limit-maintenance.mjs; package.json, .env.example y vitest.config.ts. Complejidad L; dependencia PostgreSQL y secreto compartido.

Tabla aditiva request_rate_limits. Un único INSERT ON CONFLICT parametrizado actualiza atómicamente contador/ventana usando reloj de PostgreSQL. Saturación impide desbordamiento del contador. Las claves son HMAC SHA-256; no almacenan IP, correo ni ID de cuenta en texto plano. Contadores expiran y se reinician lógicamente. La ventana fija no se prolonga al rechazar solicitudes. Las políticas de login, correo normalizado, registro, slots, reservas, escrituras y lecturas se detallan en API_CONTRACTS.md.

429 lleva Retry-After, RateLimit-* y no-store. Si falla el almacenamiento, se detiene la operación con 503; no hay fallback de memoria que permita eludir la protección. RATE_LIMIT_TEST_BYPASS solo funciona si NODE_ENV=test; las pruebas directas del contador y los ensayos HTTP de producción no lo usan.

**Aceptación:** doce solicitudes concurrentes con dos PrismaClient y límite tres aceptan exactamente tres; identidad y scope se separan; expiración permite nuevo presupuesto; almacenamiento caído falla cerrado. Dos procesos Next en puertos 3107/3108, misma base y correo normalizado: diez 401 y dos 429, alternando mayúsculas y cabeceras X-Forwarded-For falsas. Ambas instancias entregaron request-id. Verificado localmente; no se afirma validación de cabeceras en Vercel real.

**Operación y despliegue futuro:**

1. Mantener el mismo RATE_LIMIT_SECRET fuerte en todas las instancias; si se omite, usa JWT_SECRET. Rotarlo cambia las claves y reinicia presupuestos efectivos.
2. Crear la tabla **antes de arrancar esta versión** con npm run db:rate-limits, usando DATABASE_URL del entorno correcto. El SQL solo crea la tabla/índice técnico, es idempotente y no modifica tablas comerciales. Se probó en base aislada y migrate diff devolvió migración vacía. Después se aplicó exclusivamente a la base local virtual_buddy. No se tocó ninguna base remota ni se ejecutó el baseline propuesto.
3. Generar cliente Prisma (npm run db:generate). En desarrollo reiniciar next dev después de generar/cambiar esquema. No ejecutar seed en producción.
4. Vercel: RATE_LIMIT_TRUST_PROXY=vercel y la variable VERCEL=1 de plataforma; se lee x-vercel-forwarded-for. Otro proxy: modo custom y RATE_LIMIT_IP_HEADER solo cuando el proxy borra/sustituye dicha cabecera y el origen no es accesible directamente. Sin configuración, red anónima compartida conservadora. Debe configurarse el proxy antes del piloto para evitar que clientes independientes compartan cuota.
5. Inspección sin borrado: npm run db:rate-limits:inspect. Para un entorno sin .env usar node scripts/rate-limit-maintenance.mjs con DATABASE_URL ya inyectada. La limpieza física es un job de operación **aún no programado**: node scripts/rate-limit-maintenance.mjs --apply elimina como máximo 1000 contadores vencidos hace más de un día, con revalidación del vencimiento; nunca datos comerciales. No se ejecutó --apply durante el sprint. Dimensionar frecuencia y lotes según tráfico y alertar crecimiento de tabla.
6. Respaldos, monitorización, conexión pool y configuración del proveedor siguen pendientes de probar externamente. El límite usa al menos una consulta de base por petición v1 y no sustituye WAF/DDoS. Carga y umbrales deben ajustarse al piloto.

### T8 — Contrato grupal sin reconstruir motor

**Archivos:** app/lib/booking.ts, flexible-schedule.ts; rutas appointment y detalle; tests/backend-sprint.test.ts. Complejidad M; dependencia del motor existente.

Cambio aditivo: capacity junto a remaining en slots públicos, flexibleSlotId en citas y filtro por flexibleSlotId para participantes. Detalle incorpora endsAt y lugar. Cada participante sigue siendo una Appointment del slot; no hay nueva entidad de invitados. El dueño ve participantes autorizados, el cliente ve su propia reserva. Capacidad, transacciones, advisory locks, prioridades y algoritmo de disponibilidad permanecen intactos.

**Aceptación:** capacidad dos: dos reservas; duplicado del mismo cliente y tercera reserva reciben 409; listado del dueño contiene dos y personal uno; cancelar como dueño libera una plaza. Las pruebas existentes de concurrencia comprueban además dos aceptadas de tres solicitudes simultáneas. Cancelación autónoma del cliente sigue pendiente y devuelve 404.

### T9 — Contratos frontend y T10 — Verificación

**Archivos:** API_CONTRACTS.md, este informe, DECISION_LOG.md, RELEASE_PLAN.md, ROADMAP_IMPLEMENTACION.md, PRODUCTION_CHECKLIST.md, TEST_PLAN.md, AGENTS.md y MEMORY.md local. Complejidad M; dependencia de resultados anteriores.

API_CONTRACTS.md documenta sesión, envoltorios heredados, paginación, publicación, horarios, reservas, grupos, permisos, validaciones, errores y 429. No se cambiaron componentes visuales ni se implementó una UX nueva de cuenta regresiva para límites.

## Registro de pruebas

| Verificación | Resultado y límite |
| --- | --- |
| npm ci tras lockfile final | Pasa; aviso de soporte de ESLint 9 |
| Prisma generate | Pasa; cliente 6.19.3 |
| Cargador real @prisma/config con archivo temporal | Pasa tras overrides |
| npm audit completo final | 0 vulnerabilidades; incluye runtime, herramientas y opcionales del lockfile |
| npm run build en Node 24.23.0 | Pasa, compilación y tipos de Next |
| npm run lint | 0 errores; 1 warning heredado en commitlint.config.mjs |
| Suite PostgreSQL en Node 24 | 34/34 pruebas, 3 archivos; base nueva exclusiva, nunca la base de desarrollo |
| HTTP producción con datos sintéticos | 41/42 expectativas del escenario de producto; la única pendiente es cancelación autónoma de cliente (404 frente al comportamiento futuro esperado 200) |
| Origin y publicación vía HTTP | Origen propio 200, ajeno/null 403, servicios state=false vacíos; request-id presente |
| Límite HTTP entre dos instancias | 12/12: diez 401 y dos 429; correo normalizado y cabecera falsa no eluden presupuesto |
| SQL específico de rate limiting | Ejecución idempotente en base aislada, diff vacío contra schema; inspección dry-run sin borrar |
| Operación local | Solo CREATE IF NOT EXISTS de tabla/índice técnico en virtual_buddy, sin modificar filas comerciales |
| Remoto, correo real, respaldo/restauración, carga | No verificados; no hay despliegue público |

Bases nuevas del sprint usadas para suites: vb_audit_20261130_1796088891145_test y vb_audit_20261130_1796089082984_test y vb_audit_20261130_1796089624650_test (34 pruebas finales), además de bases iniciales de diagnóstico. Las suites anteriores a corregir la sentencia del contador detectaron dos fallos; se corrigió y la repetición pasó. No se eliminó ninguna base ni se ocultaron pruebas fallidas. Los ensayos HTTP y las bases contienen únicamente datos sintéticos, con correo externo desactivado. El aviso de Vitest sobre un futuro cargador nativo de configuración no impide las pruebas actuales; revisar en su próxima actualización mayor.

Reproducción: npm ci; npm run db:generate; npm run lint; npm run build; npm test con TEST_DATABASE_URL de una **base local nueva y exclusiva** terminada en _test; npm audit. npm test prepara ese esquema y tests/isolation.test.ts trunca todas sus tablas: no apuntarlo a una base compartida. El sufijo y localhost no garantizan por sí solos que no existan datos útiles: verificar destino antes de ejecutar.

## Qué permanece pendiente

P0-01 a P0-04 tienen implementación y evidencia local en el alcance descrito. Falta incorporar cambios a un commit y comprobar CI remoto. No se declara preparado el lanzamiento por resolver estas cuatro tareas: falta infraestructura real, migraciones completas aprobadas, configuración de secretos/proxy/correo, restauración de respaldos, monitoreo y responsables del piloto.

El baseline propuesto en prisma/proposals/0001_baseline.sql es histórico y ahora debe regenerarse para contemplar la tabla técnica antes de su aprobación; no aplicarlo directamente a una base existente. La propuesta general de migraciones sigue pendiente y este sprint no la autoriza implícitamente.

La cancelación del cliente, recuperación/cambio verificado de credenciales, verificación de correo, roles globales, empleados paralelos, lista de espera y asistencia siguen fuera de este sprint. No se inventaron reglas comerciales ni se presentaron esas funciones como resueltas. La política de rate limiting necesita validar cabeceras y cuotas en el entorno de staging elegido, y programar limpieza física antes de tráfico sostenido.

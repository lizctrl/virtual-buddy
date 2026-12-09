# Plan y evidencia de pruebas

**Actualización posterior del sprint backend:** el bloque inicial que sigue es histórico. El estado vigente y los resultados están en [BACKEND_SPRINT.md](BACKEND_SPRINT.md). D-02 quedó autorizado por la nueva instrucción; rate limiting distribuido implementado y probado, audit completo cero, validación común y grupos ampliados. Node 24 y 34 pruebas locales verificados; CI remota y producción pendientes. Contratos para frontend en [API_CONTRACTS.md](API_CONTRACTS.md).

## Definition of Done

Una historia requiere criterios satisfechos, frontend y backend integrados,
validación y permisos, errores y carga, regresiones pertinentes, móvil y
escritorio, documentación y evidencia. El estado implementado del backlog
describe capacidad existente. No equivale a aceptación comercial completa.

## Resultados de este bloque

| ID | Prueba | Resultado |
| --- | --- | --- |
| EV-01 | npm run build -- --webpack | Aprobado con Next 16.4.6 |
| EV-02 | npx tsc --noEmit | Aprobado |
| EV-03 | npm run lint | Cero errores y siete advertencias anteriores |
| EV-04 | npm test | 22 pruebas aprobadas en dos archivos con Vitest 4.1.12 |
| EV-05 | Guion HTTP de auditoría repetido | 42 comprobaciones, 41 coincidencias y cancelación autónoma aún pendiente con 404 |
| EV-06 | Origen HTTP | Mismo origen 200. Origen ajeno y null 403, con request ID |
| EV-07 | state=false de servicio público | Respuesta sin filas publicadas |
| EV-08 | Cabeceras de instancia de producción local | X-Powered-By ausente. DENY, CSP acotada, Referrer-Policy y HSTS presentes |
| EV-09 | npm audit --omit=dev --json | Cero críticas, cuatro altas. Antes del bloque había una crítica y seis altas |
| EV-10 | Navegador tras actualizar dependencias y cabeceras | Ingreso y disponibilidad a 1440 px, perfil autenticado a 390 px, sin errores observados ni desbordamiento en las vistas comprobadas |

La base exclusiva utilizada fue vb_audit_20261130_1796086901227_test.
La instancia local del puerto 3107 se detiene al terminar el bloque.
No se usaron bases de producción ni se enviaron correos externos.

La suite anterior de 15 pruebas se mantuvo. Las siete regresiones nuevas
cubren datos malformados, duplicados concurrentes, publicación activa,
lectura de horarios del dueño, expansiones privadas, sortBy inválido y
origen con request ID. Cada archivo prepara sus propias fixtures.
La suite usa getCurrentUser simulado. Los recorridos HTTP verifican sesión
real y complementan esa cobertura.

Vitest mostró una advertencia de compatibilidad futura del cargador nativo
de configuración Vite con el proyecto CommonJS. La ejecución actual pasó.
No se cambió el tipo de módulos para ocultarla.

## Pruebas pendientes para aceptación

| ID | Escenario | Resultado esperado | Entorno |
| --- | --- | --- | --- |
| TC-01 | Crear negocio, servicio, lugar y horario | Solo el dueño puede modificar cada recurso | Integración y navegador |
| TC-02 | Reservas individuales concurrentes | Una reserva activa por recurso e intervalo | PostgreSQL y dos instancias |
| TC-03 | Último cupo grupal concurrente | Capacidad nunca superada | Integración y carga |
| TC-04 | Editar disponibilidad reservada | Rechazo o política aprobada sin perder reserva | Integración y UI |
| TC-05 | Activar/desactivar padres y lecturas | Solo publicación autorizada, incluso por expansiones | Integración |
| TC-06 | Entradas inválidas y cuerpos grandes | Respuestas 4xx consistentes y consumo limitado | HTTP |
| TC-07 | Intentos de abuso | 429 distribuido y Retry-After | Pendiente D-02 |
| TC-08 | Cambios de esquema | Base nueva y copia se actualizan preservando datos | Pendiente D-04 |
| TC-09 | Correos y reintentos | Recepción en ambos buzones autorizados | Proveedor de staging |
| TC-10 | Backup y recuperación | Integridad y RPO/RTO documentados | Proveedor y base separada |
| TC-11 | Sesión expirada y errores de red | Mensaje y camino de recuperación claros | Navegador |
| TC-12 | Teclado, lector y móvil | Foco y acciones legibles a 390 px y escritorio | E2E y prueba manual |
| TC-13 | Gestión de participantes y asistencia | Autorización y estado separado según regla aprobada | Pendiente D-06 |
| TC-14 | Cancelación autónoma y reprogramación | Solo recursos propios, capacidad consistente | Pendiente D-06 |
| TC-15 | Recuperación y verificación | Token único, caducidad, límites y revocación según política | Pendiente D-06 |
| TC-16 | Runtime y CI remota | Instalación limpia y gates correctos | Runner Node 24 propuesto |
| TC-17 | Staging HTTPS y proxy real | Cookies, origen, cabeceras y correo correctos | No verificado |
| TC-18 | Rendimiento representativo | Objetivos de tráfico, pool y locks satisfechos | No verificado |

## Protocolo de repetición segura

Usar TEST_DATABASE_URL hacia una base local nueva exclusiva con sufijo _test.
La suite trunca tablas, por lo que ninguna base compartida debe elegirse
sin revisar su contenido y destino. En CI se usa un contenedor PostgreSQL
dedicado y credenciales sintéticas. Los jobs no publican ni acceden a
credenciales de producción.

El workflow preparado guarda el audit de dependencias como artefacto.
El artefacto es informativo mientras se evalúa Prisma. Se preparó también
un gate de alertas críticas de runtime. Esto no constituye una aceptación
de las alertas altas restantes. Su ejecución remota sigue pendiente y la
publicación permanece bloqueada por el checklist.

Los smoke HTTP de este bloque se ejecutaron con guiones temporales bajo
/private/tmp. Para CI se debe automatizar el recorrido E2E y conservar
resultados y artefactos durables. No se declara ese trabajo terminado.

## TECH-001 y TECH-003 (2026-12-01)

- Instalación limpia: `npm ci` no modifica `package-lock.json`; generate, lint,
  tsc, build y pruebas pasan con Node 24 (`.nvmrc`).
- `npm audit` completo volvió a cero tras corregir `cross-spawn` (transitiva de
  `eslint`). El paso de CI `--audit-level=high` falla con cualquier alerta alta
  o crítica; a 2026-12-01 no queda ninguna de ningún nivel.
- `tests/api-input-fuzz.test.ts` recorre los 72 handlers de `app/api` (y
  comprueba contra el disco que no falte ningún `route.ts`). Parte de una
  petición válida con fixtures reales y cambia un solo valor por prueba: un
  parámetro de ruta, un parámetro de query o un campo del cuerpo. Exige que no
  haya 5xx ni texto de Prisma y que más de 1000 pruebas pasen el validador
  común. La guarda original (que la petición base llegara a `getCurrentUser`)
  y la de «no 404» de abajo quedaron sustituidas por la exigencia de 2xx.
  Una segunda pasada sin sesión exige 401/403 fuera de la lista explícita de
  rutas públicas.
- Cada handler (no cada sonda) recibe datos de prueba nuevos: con un solo juego, la petición
  válida de un DELETE archivaba su catálogo o inventario y diez handlers
  posteriores respondían 404 sin validar el cuerpo. Se añadió entonces una guarda
  que exigía que la petición válida de cada handler privado no diera 404
  (falló en esos diez antes del arreglo); hoy la sustituye la exigencia de 2xx.
- Revisión de Lizbeth (PR #1, 2026-12-09): las rutas de agenda no recibían
  `businessId` y respondían 400 antes de validar. Ahora cada ruta tiene una
  petición válida por contrato que debe dar 2xx (antes fallaban 18 de 72) y
  cada handler privado debe recibir al menos una sonda que conserve los ids y
  el `businessId`/`id` de la query de la base y llegue a él (los mismos campos
  en el cuerpo sí cuentan). La reserva usa un horario con fecha (`slotId`) y
  las fechas son relativas a hoy. Una pasada con otro dueño exige 403/404 en
  las 10 rutas de agenda, lugares, horario semanal y bloqueos; donde la
  petición nombra filas del primer dueño, también prueba el `businessId` del
  intruso y exige que no dé 2xx; después el dueño repite y debe dar 2xx.
  Mutación comprobada: sin el filtro por negocio en el lugar y los servicios
  de `PUT /business-schedule/weekly`, el intruso con su negocio recibe 200 y
  el test falla.
  Mutación después de `scheduleAccess` en `PUT /business-schedule/weekly`: el
  test nuevo la detecta (`days=[{}]` → 500) y el anterior la dejaba en verde.
- Mutaciones comprobadas dentro de los handlers: un TypeError en
  `POST /v1/moderation` aparece como 500 y quitar la comprobación de sesión de
  `GET /v1/inventory` hace fallar la pasada anónima. Límite: en
  `backend-sprint.test.ts`, la prueba de que un negocio inactivo, o de un dueño
  inactivo, no aparece en el directorio sigue con `?limit=100`, porque `/directory` no
  admite filtro por id.
- `backend-sprint.test.ts` y `production-security.test.ts` usaban correos fijos
  y dependían de que `isolation.test.ts` vaciara la base antes: al repetirlos, o
  si cambiaba el orden de archivos, chocaban con la corrida anterior (P2002) y
  se saltaban 19 pruebas. Ahora usan un sufijo único por corrida. Cada archivo
  pasa dos veces seguidas y la suite completa (45 pruebas) pasa tres veces.
- Pendiente: ejecución remota de la CI en GitHub sobre el SHA (requiere push y
  PR) y revisión por la otra persona.

## Sprint frontend posterior

42 pruebas pasan en cuatro archivos (ocho nuevas de navegación y agrupación) con base nueva exclusiva. Compilación de producción Webpack aprobada; Turbopack no pudo abrir su puerto interno local incluso tras escalación y Node 24. ESLint sin errores, una advertencia previa.

Registro con retorno al servicio y reserva, creación de negocio con cuenta cliente, publicación grupal, evento único lleno/vacío y foco/teclado revisados con APIs reales aisladas. Muestras de 390x844 y 1440x1000. No equivalen a certificación WCAG. Detalles, casos, límites y hallazgo de Origin local: FRONTEND_SPRINT.md.

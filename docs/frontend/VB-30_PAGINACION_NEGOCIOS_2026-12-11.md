# VB-30 — Lista completa de negocios en el Panel

## Selección y plan

Jira consultado el 2026-12-11: VB-30, HU-006, Por hacer, Lizbeth, P1. Pide selección persistente durante gestión y que cambiar de negocio no deje registros/acciones del anterior. Su dependencia HU-005/VB-16 figura Listo. Esta entrega cubre una brecha de paginación del frontend con el contrato actual, no añade nuevas facultades al dueño ni certifica todo el ticket.

Plan ejecutado: revisar contrato y selección existente, completar la lectura paginada, conservar la actualización atómica y cancelación lógica del Panel, probar error y recuperación, documentar evidencia. Misma rama codex/frontend-sprint-1, base31dce1c. No commit, push, cambios al PR #11, Jira, merge o despliegue.

## Problema

Dashboard solicitaba GET business con limit100 y tomaba solo businesses, ignorando pagination.hasNextPage. Un negocio situado después de la primera página no aparecía en el selector. restoreBusinessSelection solo podía comprobar contra esa lista incompleta, por lo que una selección válida de otra página caía al primer negocio. También podía ocurrir tras crear un negocio que ordenadamente quedara fuera de la primera página.

## Solución y contrato conservado

loadOwnedBusinesses utiliza apiGet y el mismo endpoint privado GET /api/v1/business. Mantiene ownerId de la sesión, state=true y limit100; recorre page1,2,… hasta hasNextPage=false. Solicita sortBy=id y sortOrder=asc, ambos ya admitidos por la ruta, para tener un orden único estable. No pide owner, contactos, inventarios o catálogos. Deduplica por id ante filas repetidas.

El helper devuelve una única lista al completar todas las páginas. Si falla cualquiera, conserva el ApiResult de error y no publica un resultado parcial. No escribe ni limpia la preferencia de selección; el Panel solo restaura la selección después de una lista completa. El error y Reintentar existentes recuperan el recorrido. La cancelación lógica impide publicar respuestas viejas o continuar solicitando páginas cuando el Panel ya no está vigente. No aborta una petición HTTP ya iniciada.

El servidor sigue autorizando cada lectura: ownerId es un filtro, nunca una concesión de permisos. No se modifican APIs, base de datos, motor de reservas, dependencias, campos visuales o Mis citas. El cliente no fija un nuevo máximo de negocios ni evita rate limiting: una429 continúa siendo un error real. La paginación existente usa offsets y no garantiza una instantánea si se crean/eliminan registros concurrentemente; no se inventa esa garantía desde frontend.

## Archivos

- app/lib/owned-businesses.ts: tipo compartido y lectura privada paginada.
- app/(app)/dashboard/page.tsx: sustituye lectura de una página por helper; conserva selección, estados y controles existentes.
- tests/business-selection.test.ts: cinco casos nuevos con transporte simulado.
- AGENTS.md / MEMORY.md: continuidad local.

## Aceptación y evidencia

| Caso | Resultado |
| --- | --- |
| Negocio seleccionado después de100 | Banco con101 negocios: dos GET, selector101opciones, título y selección101 |
| Ninguna lista parcial durante carga | Página2 retenida: Cargando tu panel…, sin selector ni negocio de página1 mostrado |
| Selección durante gestión | Cambiar a100 y abrir Resumen conserva100; lecturas llevan businessId100 |
| Volver al Panel | Remontar cuenta7 restaura100 desde preferencia de esa cuenta |
| Página2 devuelve503 | Alerta enfocada y Reintentar; no selector parcial ni confirmación ficticia |
| Recuperar tras error | Reintentar vuelve a leer las dos páginas, recupera100/101opciones y enfoca business-title |
| Cambio de cuenta | Cuenta8 muestra exclusivamente201/202 y consultas ownerId8/businessId201; volver a7 restaura100 |
| Panel desmontado con lectura pendiente | Resolver respuesta tardía deja Panel desmontado QA; no reaparece contenido anterior |
| Límites | Test: lista vacía válida, fallo tardío, deduplicación, cancelación antes/después de lectura, soloGET y parámetros en todas las páginas |
| Layout | Panel con101opciones revisado a320/390/768/1440px, sin desbordamiento horizontal |

## Pruebas

- npx vitest run --config vitest.frontend.config.mjs:22archivos,226/226pruebas correctas; cinco nuevas. El primer intento falló en una aserción del test que suponía options.method explícito; apiGet usa el GET nativo sin opciones. Se corrigió la aserción sin cambiar el cliente y se repitió la suite correctamente.
- npm run lint:cero errores, una advertencia preexistente en commitlint.config.mjs.
- npm run build -- --webpack:compilación y TypeScript correctos,39páginas estáticas generadas.
- git diff --check:correcto.

Banco local /private/tmp/vb30-business-pages, localhost:3137: Dashboard y cliente API reales, cuentas/negocios/lecturas ficticios. Transporte rechaza escrituras. sessionStorage pertenece a ese origen de pruebas; no modifica la sesión de localhost3000 o Preview. No se crearon101negocios reales ni se alteraron reservas. Banco detenido, pestaña cerrada y viewport restaurado al finalizar. No VoiceOver, escrituras reales, suite destructiva de base de datos o validación de permisos contra backend real.

Quedan revisión humana, comprobación integrada con datos autorizados y demás criterios globales de VB-30. No se propone Listo automáticamente. PR #11 intacto; VB-23/VB-40/VB-63 siguen en commits locales previos.

## Commit autorizado

El 2026-12-11 la propietaria autorizó un commit local en la misma rama, sin push mientras German revisa el PR #11. Incluye el Panel, el helper de lectura paginada, las pruebas y este informe. No hay cambios funcionales posteriores a las pruebas documentadas; los archivos ajenos y su índice se conservan.

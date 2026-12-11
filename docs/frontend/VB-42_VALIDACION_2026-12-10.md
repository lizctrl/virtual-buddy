# VB-42 — Paginación y zonas horarias: aceptación final

2026-12-10 (Costa Rica) · Rama `codex/frontend-sprint-1` · HEAD base `60b9f62`.

## Resultado

Las dos brechas de evidencia de la revisión de aceptación quedaron cubiertas con navegador, HTTP y PostgreSQL reales. No fue necesario modificar código del producto. VB-42 queda candidato a Listo, pendiente de autorización humana para actualizar Jira; este trabajo no lo transicionó ni publicó comentario en ese ticket.

Actualización de cierre posterior: la propietaria autorizó expresamente pasar VB-42 a Listo y guardar las pruebas en un commit local. Comentario de evidencias publicado y transición verificada por MCP: Listo, dos comentarios en total y responsable Lizbeth conservada. No se modificaron otros campos. El diagnóstico y las pruebas anteriores conservan su fecha y alcance; no hubo push.

## Entorno y datos

- Next.js 16.4.6 en localhost:3131, base QA local existente `vb_fe_vb19_20261201_1796144156713_test`. Correo desactivado solo en el proceso, sin editar .env. Servidor detenido al terminar.
- Se añadieron una cuenta sintética y negocio21/servicio22 exclusivos de VB-42, con107 citas sintéticas. Son fixtures directos para probar lectura/paginación: no representan reservas realizadas mediante el motor ni un ensayo de concurrencia o publicación de disponibilidad.
- Se guardó una copia de las41 citas previas y después se compararon todos sus campos por id/orden: permanecen exactamente iguales. Sin borrar/truncar datos, migrar esquema o reinicializar base.
- Preparación/lecturas en `/private/tmp/vb42-fixtures.cjs`, `vb42-verify.cjs`; manifiesto `vb42-run.json`, comparación `vb42-baseline.json`, resultados `vb42-result.json`. Datos/credenciales QA permanecen fuera del repositorio. Primer intento de fixtures rechazado por teléfono obligatorio antes de insertar usuario; completado el campo sintético y ejecutado correctamente.

## Cuadrícula completa y páginas reales

Cuadrícula diciembre2026:35 días, desde30nov2026 00:00CR inclusive hasta4ene2027 00:00CR exclusivo. Instantes: `2026-11-30T06:00:00.000Z` / `2027-01-04T06:00:00.000Z`.

| Comprobación | Resultado real |
| --- | --- |
| HTTP owner, ownerId43/businessId21 | Página1:100, hasNextPage=true; página2:6, false; ambas200 |
| HTTP personal, mine=true/business=true | Página1:100; página2:6; ambas200 |
| Integridad de resultados |106 IDs distintos, sin pérdida/duplicados; primera#42, primera de segunda página#142, última incluida#147 |
| Inicio de rango |#42 exactamente30nov00:00CR aparece en el día correcto |
| Fin inclusivo/exclusivo |#147 3ene23:30CR aparece; #148 exactamente4ene00:00CR queda fuera de la cuadrícula de diciembre |
| Navegador, Agenda del negocio |35 celdas; suma de conteos accesibles106; 29dic muestra3 citas y detalle de #142 con descripción evento101 |
| Navegador, Mis citas |35 celdas; suma106. Incluye evento nocturno#147 y su detalle autorizado |

Al abrir3ene, el calendario cambia a enero y recarga su rango: #148 aparece correctamente el4ene, ya dentro de esa nueva cuadrícula. No se confunde ese cambio esperado con un fallo del límite exclusivo de diciembre.

## Cambio real de zona del navegador

Se usó la UI nativa de Chrome DevTools → Sensores, en la misma pestaña, con recarga posterior. El panel confirmó explícitamente Asia/Tokyo y America/Los_Angeles. También cambia locale del perfil de emulación (ja-JP/en-US); la UI conserva formato español explícito.

| Recorrido | Tokio | Los Ángeles |
| --- | --- | --- |
| Owner: #142 |29dic2026,04:00–04:30CR; top336px/alto42px |Misma fecha/hora/posición |
| Owner: otras dos citas del día |11:00 y18:00; top924px/1512px |Iguales |
| Personal: #147 |3ene2027,23:30–00:00CR; top1974px/alto42px |Misma fecha/hora/posición |
| Detalle personal |Reserva#147,3ene2027 11:30p.m.,30min y nota de borde |Igual |
| Escape y retorno |Cierre devuelve foco al botón real; Volver al calendario enfoca2027-01-03 |Igual |
| Owner: retorno final |Volver al calendario enfoca2026-12-29 |Recorrido de detalle también correcto |

Sin columnas adicionales, movimientos de reservas ni cambios de estado. La emulación quedó restaurada a Sin anulaciones y DevTools cerrado. No se cambió la zona del sistema ni se usó VoiceOver.

## Regresión persistente y comprobaciones

- `tests/calendar-components.test.ts`: nuevo caso VB-42 renderiza TimeGrid real y compara fecha, horas y fecha usada por el detalle bajo Costa Rica/Tokio/Los Ángeles. Usa una cita cerca del cambio de día UTC para detectar desplazamientos; comprueba un solo artículo y posición/duración.
- Primera ejecución del nuevo test: comparación literal de CSS falló por precisión flotante (`1973.9999999999998` frente a1974); se corrigió el test a comparación numérica aproximada, sin cambiar el producto.
- `npx vitest run --config vitest.frontend.config.mjs`: **83/83,11 archivos, pasan**, sin hooks DB destructivos. Esta regresión SSR complementa la prueba de navegador, no la sustituye.
- ESLint del archivo de prueba, `npx tsc --noEmit` y `git diff --check`: pasan. No se repitió build del producto por una modificación exclusiva de tests/documentación.

## Aviso observado y límites

La consola de Chrome registró un aviso de hidratación por atributo `cz-shortcut-listen="true"` añadido a body por ColorZilla. El diff señala ese atributo ajeno; no un desplazamiento de fechas. Se registra sin ampliar suppressHydrationWarning ni desactivar protecciones/extensiones. No se afirma consola completamente limpia ni se certifica ausencia de cualquier aviso en un navegador limpio.

La evaluación DOM restringida no expuso Intl; un intento de lectura produjo TypeError en la herramienta, sin ejecutar cambios en la aplicación. La selección horaria se verifica con el panel Sensores y los resultados visibles. Se identificó Chrome activo por su ruta específica tras ambigüedad/timeout del nombre; ningún timeout se presenta como prueba fallida del producto.

No se repitieron pruebas de carga masiva, grupo/concurrencia, correo o toda la seguridad: permanecen en sus evidencias específicas. La prueba completa la aceptación funcional pendiente de VB-42, no los gates de lanzamiento. PR principal del calendario integrado: https://github.com/lizctrl/virtual-buddy/pull/2; complemento grupal: https://github.com/lizctrl/virtual-buddy/pull/5. Nuevo test/informe locales, todavía sin commit/push/CI remoto.

## Cierres Jira autorizados en esta tarea

VB-19,VB-39,VB-52 pasaron de En curso a Listo con un comentario nuevo por ticket sobre criterios, pruebas, límites y PR #2 (más #5 para grupos y #6 para horario). Lectura posterior MCP confirma Listo, responsable Lizbeth conservada y totales de comentarios3/2/2 respectivamente. No se modificaron descripción, responsable, prioridad, sprint ni otros tickets. Escritura mediante UI porque esta sesión MCP solo expone lecturas.

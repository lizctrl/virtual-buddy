# VB-23 — Carga completa de horarios anteriores y aperturas

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, base `ff7a3d5`.

## Ticket, problema y alcance independiente

Se consultó Jira VB-23, asignado a Lizbeth, Por hacer/P1. Exige carga, vacío, errores y recuperación sin presentar fallos como listas vacías. VB-17 está Listo y VB-18 permanece Por hacer: este incremento frontend utiliza los contratos existentes, no implementa ni acredita la dependencia de rate limiting/CSRF y no declara terminado todo VB-23.

`BusinessAvailability.ServiceSchedule` consultaba workingHours y availability con limit=100 sin seguir su paginación. Publicaba cada respuesta exitosa aunque la otra fallara. Con más de 100 registros ocultaba horarios sin advertencia; con un fallo parcial podía mostrar datos incompletos y ofrecer modificaciones sobre esa presentación.

## Cambios

- `app/components/dashboard/service-schedule.ts`: lectura paginada de ambos recursos mediante apiGet. Conserva serviceId/state=true, páginas de 100 y orden estable por id ascendente, admitido por ambas APIs. Sigue hasNextPage y deduplica IDs repetidos entre páginas.
- Solo publica el resultado cuando ambas listas han terminado correctamente. Un fallo en cualquier página devuelve el error original, con status/message, sin exponer el acumulado como éxito ni sustituirlo por cero.
- El guard de vigencia evita solicitar páginas posteriores cuando el componente deja ese servicio. No aborta una petición que ya salió ni crea una nueva política de sesión.
- `BusinessAvailability.tsx`: actualiza ambas listas juntas tras el resultado completo. Reutiliza RequestFeedback para carga/error/foco y Reintentar; al reintentar mantiene las listas sin publicar hasta completar ambas lecturas.
- Los botones de agregar siguen deshabilitados sin datos completos. 401 ofrece inicio de sesión; 401/403/404 no ofrecen un reintento de la misma lectura sin cambiar el contexto. No se modifican los formularios ni las operaciones de escritura existentes.
- Elimina anuncios de carga redundantes y conserva los vacíos legítimos tras éxito. RequestFeedback conserva su ciclo durante el reintento y puede enfocar el título estable al finalizar.
- Sin nuevos endpoints, contratos, modelos, dependencias o cambios de backend. No se añadió un componente visual duplicado.

## Pruebas y evidencia

- Seis pruebas en `tests/service-schedule.test.ts`: dos recursos con segunda página; fallo en página posterior sin resultados parciales; 401 distinto de vacío; reintento sin acumular datos anteriores; deduplicación sin mutar filas; cambio de servicio que detiene nuevas páginas.
- **278/278 pruebas frontend**, 24 archivos, con Node 24.23.0. La primera prueba focalizada tuvo tres fallos en la preparación del mock: el hook devolvía la función que Vitest ejecutaba como cleanup; se corrigió el hook. No eran fallos de la API real.
- Build Webpack y TypeScript correctos, **39 páginas estáticas**. Se corrigió el tipo de la fábrica de datos del test detectado en el primer build. ESLint sin errores, una advertencia previa de commitlint.config.mjs. `git diff --check` limpio.
- QA real en `localhost:3150` y base local aislada `vb12_1797030208839_ui_test`, con Resend deshabilitado. No se ejecutó preparación destructiva de base ni se modificó `.env`.
- Servicio QA 9305 del negocio sintético 20097: se añadieron 101 horarios semanales (IDs 71000–71100) y 103 aperturas (72000–72102). El navegador mostró **101 y 103**, respectivamente; último horario viernes 08:00–09:00 y última apertura 12 jul 2027 10:00–11:00. Los logs del servidor confirmaron GET de página 2 con HTTP 200 para ambos recursos.
- Cambio posterior a Acme/servicio 9301: mostró sus cinco horarios y seis aperturas, sin arrastrar filas del servicio QA anterior.
- Se detuvo únicamente el servidor QA y se seleccionó el otro servicio ya cargado (9302). El fallo de conexión real enfocó el elemento role=alert; ambas listas tenían cero filas publicadas, sin mensaje de vacío legítimo. Agregar horario y Agregar apertura quedaron deshabilitados; Reintentar estaba visible.
- Se volvió a iniciar el servidor QA para comprobar el reintento. La sesión de navegador había pasado a una página de conexión rechazada y la herramienta bloqueó su navegación a esa página interna. No se eludió ese bloqueo. **No se atribuye una recuperación en navegador ni retorno de foco al éxito que no llegó a observarse.** El reintento del cargador sí está cubierto por las pruebas automatizadas; la presentación reutiliza RequestFeedback existente.
- Limpieza: se desactivaron exclusivamente los 204 registros temporales de este ensayo. La comprobación posterior encontró cero fixtures activos y las reservas QA 9410/9411 conservadas. Los registros desactivados permanecen identificados en la base aislada; no se borró historial previo. Servidor QA detenido al terminar.

## Límites y entrega

El caso de error en segunda página se verificó con el cliente API simulado en pruebas, no con un 503 provocado en PostgreSQL. No se ensayó en navegador una expiración 401/403/404 ni el éxito de Reintentar después de la caída. No se repitió una matriz responsive específica, VoiceOver, Preview, ni suite backend destructiva. La paginación por offset conserva las limitaciones de concurrencia del contrato; deduplicar IDs no garantiza una instantánea transaccional de lecturas con escrituras concurrentes.

Commit local autorizado posteriormente por la propietaria en la misma rama, limitado a BusinessAvailability, service-schedule, sus pruebas y este informe. Sin push mientras German revisa PR #11. Sin escrituras Jira/PR, merge, despliegue, correos, base de desarrollo o Neon. Índice y cambios ajenos preservados.

## Borrador Jira no publicado

Se corrigió el corte silencioso de 100 registros y la publicación parcial de horarios anteriores/aperturas. Ambos recursos se cargan completos; un error conserva su estado real y deshabilita la edición hasta completar la lectura. Reutiliza apiGet/RequestFeedback y contratos actuales. 278/278 FE, build/tipos y lint correctos; navegador real con 101/103 filas y caída de conexión enfocada sin falso vacío. Pendiente comprobar recuperación de Reintentar en navegador/Preview y revisión humana. Sin nuevo PR ni push. No cerrar automáticamente VB-23 ni acreditar VB-18.

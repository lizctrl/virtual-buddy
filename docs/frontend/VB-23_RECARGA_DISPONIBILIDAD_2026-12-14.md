# VB-23 — Conservar servicios durante la recarga de disponibilidad

Fecha: 14 de diciembre de 2026. Rama `codex/frontend-sprint-1`, base local `d8b1e5f`. Cambios sin commit ni push; no forman parte del PR #13 publicado.

## Selección y alcance

Jira consultado en vivo, solo lectura: [VB-23](https://lizmonram.atlassian.net/browse/VB-23), HU-043, Por hacer, High/P1, Lizbeth Montero. Alcance: carga, vacío, éxito, error y reintento de recorridos críticos; un error de carga no debe convertirse en lista vacía, ni perder datos o duplicar una escritura. VB-17 figura Listo; VB-18 sigue Por hacer. Esta corrección de estado local no necesita modificar seguridad/rate limiting ni sus contratos, y no completa ni cierra todos los criterios del padre.

Se consultó también VB-31, Por hacer/P1/Lizbeth, dependencia VB-16 Listo y subtareas VB-106 BE/VB-107 FE pendientes. Su API actual PATCH solo actualiza cantonCode; editar identidad necesita coordinación BE. Se descartó introducir esa función de forma aparente o cambiar el contrato sin acuerdo.

Plan ejecutado: reproducir con transporte lento el problema observado en Preview al crear un lugar; separar la invalidación de catálogos de la actualización de agenda; conservar reintento de carga inicial; comprobar borrador/selección, estados vacíos auténticos y guardado único. Sin nuevas funcionalidades de catálogo, backend, esquema, dependencias o despliegue.

## Problema y corrección

`AvailabilityPlanner` usaba `businessId:reload` tanto para catálogos como agenda. Guardar un lugar incrementa reload: los resultados anteriores dejan de corresponder y el editor montado recibe temporalmente `services=[]`. El horario habitual aún conserva IDs seleccionados, pero su validación no encuentra esos servicios. Este comportamiento explica la validación transitoria observada en la QA anterior; las nuevas pruebas reproducen la pérdida de opciones sin necesitar una base de datos.

Ahora el catálogo del planner tiene una clave independiente por negocio y reintento de catálogo. Las mutaciones de lugares/horarios y el reintento de agenda actualizan agenda sin invalidar servicios. Si la carga inicial de catálogo falla, Reintentar sí vuelve a consultarlo. Los resultados siguen asociados al negocio y se conserva la protección contra respuestas tardías del efecto existente.

No es una caché global ni sincronización de cambios hechos en otra pestaña. La nueva entrada al panel vuelve a cargar sus catálogos. El panel legacy `BusinessAvailability` conserva su propia carga y comportamiento; no se afirma que toda la página haga una sola petición de catálogo.

## Archivos

- `app/components/dashboard/AvailabilityPlanner.tsx`: clave independiente y reintento selectivo.
- `tests/frontend-availability-refresh.test.ts`: cuatro pruebas nuevas con planner, editores y selector de lugar reales; transporte simulado. Panel legacy sustituido por null exclusivamente en esas pruebas para aislar la regresión de la carga del planner.
- Este informe y notas de continuidad en AGENTS.md/MEMORY.md.

## Pruebas y resultados

| Caso | Resultado |
| --- | --- |
| Crear lugar y mantener GET de agenda pendiente | Servicio seleccionado permanece; no aparece “Agrega un servicio”; doble clic en Guardar horario produce un PUT con negocio 7, lugar 5 y servicio 2. No hay nueva consulta de catálogo del planner. |
| Error 503 de agenda y reintento | Borrador fechado permanece montado; fechas, servicio, duración de 30 minutos y lugar conservados. Al recuperar datos, foco en Tu disponibilidad. No se publica una reserva. |
| Error inicial de catálogo | Editor no disponible hasta recuperar datos; Reintentar vuelve a solicitar catálogo y habilita acciones. Error no representado como catálogo vacío. |
| Catálogo realmente vacío | Solo tras carga exitosa aparece la instrucción de agregar un servicio; Guardar horario está deshabilitado y no se envía PUT. |

Dos regresiones fallaron antes de la corrección y pasaron después. El ensayo inicial incluyó inadvertidamente el panel legacy en los contadores; se aisló ese panel y se repitió la reproducción antes de editar producto. No se contabiliza como fallo de producto una consulta independiente de ese panel.

- Suite frontend con Node **24.23.0**: **383/383**, 36 archivos, 4.11 s. Incluye cuatro pruebas nuevas. Tras ajustar únicamente tipos/consultas de Testing Library, se repitieron las cuatro: **4/4**, 818 ms.
- Build Webpack y TypeScript: correctos, 39 páginas generadas. Las primeras comprobaciones detectaron opciones `exact` no admitidas por los tipos de getByRole y campos data/code ausentes en un ApiResult simulado: corregidos sin cambiar el contrato de producción.
- Lint: cero errores y una advertencia previa en `commitlint.config.mjs`. `git diff --check` sin errores.
- No se ejecutaron suites destructivas ni pruebas de base de datos: el cambio es de estado frontend y la configuración `vitest.frontend.config.mts` excluye esas suites.

Incidencias del entorno: con Node 25 del sistema, una prueba previa ajena falló por `window.localStorage.clear` no disponible. Se utilizó el Node 24 ya instalado en caché, sin alterar dependencias. El Node firmado de ChatGPT no podía cargar bindings nativos de terceros; no se usa ese intento como validación. El primer build aislado no descargó Google Fonts por DNS restringido; el build final pasó con acceso de red autorizado. No se eliminó lockfile ni se reinstaló node_modules para ocultar errores.

## Navegador local

Chrome, `localhost:3156`, componentes reales y CSS compilado actual. Banco temporal rotulado **API simulada, sin base de datos**. Primer refresco tras alta de lugar: cuatro segundos de espera y respuesta 503 simulada; siguiente reintento exitoso. No se tocó Preview ni se crearon recursos remotos.

1. Escritorio: Configurar horario → Agregar lugar → Guardar lugar. Durante la recarga, Consulta QA permaneció seleccionada y el lugar nuevo quedó seleccionado. Después del error, Reintentar con Enter recuperó agenda y enfocó Tu disponibilidad. Guardar horario dio éxito simulado. Medidas: clientWidth/scrollWidth 1477/1477.
2. Viewport 320×568: Agregar fechas → 25 diciembre → crear otro lugar. Se conservó servicio 2 y lugar móvil. Reintentar recuperó la carga. Guardar disponibilidad de esta única fecha intentó la publicación, bloqueada expresamente por el banco con un error simulado; el resumen conservó una fecha, 30 minutos por cita, 16 turnos previstos y lugar. No se afirma revisión previa de múltiples fechas ni publicación real.
3. A 320: clientWidth/scrollWidth 305/305. Cancelar abrió la guardia de borrador; se descartó explícitamente para limpiar. Sin errores de consola capturados.
4. Viewport restaurado, pestaña QA cerrada y servidor temporal detenido. Sin VoiceOver.

## Pendientes y borrador Jira — no publicado

Corrección local lista para revisión. No equivale a completar VB-23 entero ni resuelve VB-18. Falta publicar con autorización, probar la corrección en Preview con API real y revisión de German. La QA real del síntoma original está en `VB-40_VB-62_OWNER_PREVIEW_2026-12-14.md`; no se presenta el banco con mocks como una nueva validación remota.

Comentario propuesto: “VB-23: corregida invalidación de servicios al recargar agenda tras guardar lugar. Catálogos del planner conservan selección; reintentos de agenda no borran el borrador y la carga inicial fallida de catálogos sigue siendo recuperable. Cuatro pruebas nuevas; 383 frontend, build/TS y lint pasan con los límites documentados. Navegador local API simulada con retraso y 503, escritorio/320px y foco. Sin API/schema/backend, push o merge. PR #13 aún no incluye esta corrección; pendiente Preview real y revisión humana.”

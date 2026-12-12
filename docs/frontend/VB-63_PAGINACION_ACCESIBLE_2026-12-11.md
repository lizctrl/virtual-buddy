# VB-63 — Conservar el recorrido de teclado al paginar

Fecha:2026-12-11. Rama `codex/frontend-sprint-1`, base `add9cd1`.

## Ticket y selección

Se consultó Jira VB-63 (Lizbeth/En curso; dependencia frontend VB-62 En curso) y las32subtareas frontend abiertas. Todas esas subtareas mantienen una dependencia backend Por hacer. Esta entrega continúa el alcance existente de foco/teclado de VB-63 sin afirmar que la historia o su dependencia estén completas.

Problemas encontrados en código: Notificaciones desmontaba el botón de paginación al cargar sin asignar un destino al foco; Explorar ampliaba la lista sin llevar al primer enlace nuevo y retiraba Mostrar más al llegar al final. La mejora conserva el recorrido de teclado y anuncia qué resultados se muestran.

## Cambios

- `app/(app)/notifications/page.tsx`: navegación por página con guard sincrónico, foco en el título durante carga y en el resumen al recibir datos. Resumen anunciado con número de página, cantidad visible y total; no anuncia cero mientras carga/falla. Errores mantienen RequestFeedback y su foco existente.
- Distingue una bandeja vacía de una página sin avisos porque cambió el total. En este segundo caso permite volver a la primera página; oculta el contador de navegación imposible cuando la página actual no contiene resultados. El guard admite página1 aunque totalPages llegue a0.
- Controles Anterior/Siguiente de44px mínimos, mantienen los límites y el endpoint ya existentes.
- `app/(app)/explore/page.tsx`: Mostrar más usa la lista existente para enfocar el primer enlace añadido después del render, incluido el último lote. El estado anuncia total y cantidad visible; aria-controls relaciona el botón con la lista. Limpiar/cambiar filtros conserva el reinicio de límite existente.
- Sin nuevos componentes duplicados, librerías, contratos, permisos o modelos. Se reutilizan controles/feedback actuales. La paginación genérica de tablas no se modifica: esta lista mantiene su navegación/estado actuales.

## Comprobaciones

- Node24.23.0:268/268pruebas frontend,22archivos. Webpack/TypeScript correctos,39páginas estáticas. ESLint0errores/1advertencia previa en commitlint.config.mjs. `git diff --check` correcto.
- El comportamiento de foco se verificó con navegador real; no se añadieron tests SSR que solo repitan clases/atributos.
- Servidor temporal localhost3150, base aislada `vb12_1797030208839_ui_test`; cuentas sintéticas existentes. Se añadieron45avisos QA mediante upserts con IDs30000–30044 asociados a la reserva QA9410. Son fixtures de base, no correos ni un endpoint nuevo de escritura de notificaciones. La primera comprobación del script temporal suponía un ownerId directo en Appointment; se corrigió antes de insertar al modelo real. No se cambió código backend.
- Notificaciones mostró58avisos en3páginas reales:20/20/18. Enter en Siguiente llevó al resumen “Página2·20avisos de58”; doble clic en Siguiente produjo una sola consulta de página3, enfocó su resumen y dejó Siguiente deshabilitado. Espacio en Anterior devolvió a página2 con su resumen enfocado.
- Anchos320/390/768/1440px en Notificaciones: documento sin desbordamiento horizontal global.
- Explorar cargó101negocios QA en dos páginas API. Enter en Mostrar más amplió12→24y enfocó el primer enlace nuevo, `/businesses/20009`. Espacio en lotes sucesivos mostró36/48/60/72/84/96/101, siempre enfocando el primer enlace de cada ampliación. En el último lote el foco quedó en `/businesses/20093` y Mostrar más desapareció, sin dejarlo en body.
- Estado final: “101emprendimientos…Mostrando101”. Buscar integración pasó a1; Limpiar filtros con Enter restauró12y foco `directory-search`. Los lotes locales no dispararon nuevas consultas API.
- Al cerrar sesión desde otra pestaña QA, la lectura de Notificaciones respondió401 y el error “Inicia sesión para ver tus notificaciones.” quedó enfocado, con acceso a login y sin contador de cero. La página ya había retirado la paginación antes del intento posterior de pulsar Siguiente: no se atribuye ese401a un clic de página2que no llegó a ejecutarse.
- No hubo cambios de reservas/negocios ni escrituras remotas; fixtures45avisos permanecen para inspección. Sin cambios de `.env`, base de desarrollo/Neon o correos. Servidor QA detenido al terminar.

## Límites

No se provocó en navegador la reducción del total que vacía una página; el mensaje/recuperación se revisaron en código. No se repitieron errores503ni fallos de segunda página del directorio en este ensayo. El foco de Mostrar más se ejercitó con negocios; la pestaña Servicios comparte la misma lista/control, pero no se crearon más de12servicios para repetir ese caso.

Sin VoiceOver por preferencia de la propietaria; no se certifican WCAG integral, zoom o dispositivos físicos. No se repitió la suite backend destructiva. Preview/CI remoto y revisión humana quedan pendientes.

Misma rama y17commits locales previos conservados; cambios sin commit/push, PR#11/Jira intactos, sin merge/despliegue. Índice ajeno preservado.

## Borrador Jira no publicado

Se corrigió el recorrido de teclado al cambiar páginas de Notificaciones y ampliar Explorar: foco estable en carga/resultados y primer enlace añadido, anuncios de página/cantidad y recuperación de página vacía. Dos páginas frontend;268/268FE,build/tipos/lint y QA real58avisos/101negocios. Pendientes revisión humana, Preview y matriz completa de accesibilidad. Sin nuevo contrato ni PR de esta entrega; no cerrar automáticamente VB-63.

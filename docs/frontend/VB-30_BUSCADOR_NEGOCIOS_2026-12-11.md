# VB-30 — Buscar entre los negocios propios

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, base `78c4e61`.

## Ticket y estado previo

Jira VB-30 consultado: HU-006 Crear y administrar múltiples negocios, Lizbeth, Por hacer; dependencia VB-16 Listo. Su alcance exige conservar selección durante la gestión y no mezclar registros/acciones ni Mis citas al cambiar de negocio. Ya existían carga paginada completa, selector nativo, persistencia por cuenta y formularios de creación. La prueba integrada anterior tenía101negocios, pero el selector carecía de búsqueda.

Se añade búsqueda local para facilitar la elección explícita del negocio. No se modifica el estado Jira ni se declara completa toda la historia. También se revisó VB-70, ya implementado parcialmente en entregas previas; no se amplió ese ticket ni se inventó trabajo backend disponible.

## Cambios

- `app/components/dashboard/BusinessSelector.tsx`: extrae el selector del Panel y compone Input/Select existentes. Busca por nombre y descripción con palabras combinadas, sin distinguir mayúsculas ni acentos.
- `app/lib/owned-businesses.ts`: helper puro `filterOwnedBusinesses` sobre la lista ya autorizada y cargada completamente; no consulta la API ni busca IDs/ownerId.
- `app/(app)/dashboard/page.tsx`: reutiliza el componente cuando hay más de un negocio. Conserva callback de selección, validación contra lista autorizada y persistencia existente por cuenta; mantiene las claves de cada panel para desmontar datos/formularios del negocio anterior.
- No se elige automáticamente la primera coincidencia. Si el actual no coincide, permanece como opción explícita “negocio actual”; el contador solo cuenta coincidencias reales. Si no hay resultados se anuncia y se conserva la selección.
- Elegir otro negocio limpia la búsqueda y mantiene el selector. Limpiar búsqueda conserva negocio y devuelve foco al buscador, incluido uso con Enter.
- La búsqueda no se guarda en URL, almacenamiento o servidor. El negocio elegido conserva la persistencia ya existente en sesión. Cuentas con cero/un negocio conservan su recorrido sin buscador adicional.
- Mis citas mantiene `mine=true&business=true`; no depende del negocio elegido en Panel. No hay cambios de permisos, contratos, datos, esquema ni dependencias.

## Pruebas

- Node24.23.0:268/268pruebas frontend,22archivos. Dos pruebas nuevas cubren coincidencias combinadas/sin acentos, vacíos, orden/nombres duplicados, ausencia de mutación y que IDs del dueño no sean criterio de búsqueda.
- Webpack/TypeScript correctos,39páginas estáticas. ESLint0errores/1advertencia previa en commitlint.config.mjs. `git diff --check` correcto.
- Navegador limpio con el Panel real y la base QA local aislada `vb12_1797030208839_ui_test`, servidor `localhost:3150`. No se usaron mocks ni escrituras de negocio; sin cambios en `.env`, desarrollo/Neon, correos o despliegues. Servidor detenido al terminar.
- “pagina098” encontró QA VB12 Pagina098 sin acento, dejando Acme como actual hasta elegir explícitamente la coincidencia. Al seleccionar20097 se actualizó título/panel, se limpió el buscador y reaparecieron101opciones.
- Búsqueda sin coincidencias: opción actual20097 conservada, mensaje específico, sin salto a otro negocio. Limpiar con Enter restauró101opciones y foco al input. Recargar conservó20097.
- “INTEGRACION” encontró QA VB12 Integración. Su catálogo mostró el servicio QA; cambiar al negocio20097 conservó la pestaña y pasó por carga al vacío de catálogo, sin servicio/acción del negocio anterior.
- “SINTETICO paginacion” coincidió con98de101negocios por descripción sin acentos.
- Mis citas, mientras Panel tenía seleccionado un negocio sin servicios, siguió mostrando las tres reservas personales del negocio QA de integración. Regresar a Panel restauró20097 y búsqueda vacía. Los logs conservaron las consultas personales `mine`, no una consulta por el negocio del selector.
- 320/390/768/1440px, búsqueda larga sin espacios: sin scroll horizontal global; ancho de input247/317/358/358px. Inspección visual completa a320px con labels, selector, mensaje y botón contenidos. Consulta de consola final sin errores.
- Los logs del servidor muestran carga de negocios en dos páginas y lecturas de panel al seleccionar/recargar, sin peticiones por escribir o limpiar el filtro y sin POST/PUT/DELETE durante el recorrido.

## Pendientes y coordinación

No se utilizó VoiceOver; no se certifican WCAG integral, zoom o dispositivos físicos. No se repitió la suite backend destructiva para este cambio exclusivamente de selección/presentación. El backend sigue siendo autoridad de propiedad y acceso; un filtro visual no es una medida de seguridad.

Preview/CI remoto/revisión humana se posponen: los14commits previos permanecen locales y esta entrega sigue sin commit ni push, por petición de la propietaria mientras German revisa PR#11. No se modificaron PR#11, Jira, sprint, responsables o prioridades, ni se hizo merge/despliegue. Índice ajeno conservado.

## Borrador de comentario Jira, no publicado

Se añadió búsqueda entre negocios propios reutilizando selector, Input/Select y la carga paginada existente. Conserva selección sin coincidencias; cambio explícito mantiene aislamiento de paneles y Mis citas, y limpia búsqueda. Archivos: BusinessSelector, owned-businesses, Panel y business-selection.test.268/268FE, build/tipos/lint y QA real con101negocios descrita arriba. Sin cambios backend; pendientes revisión humana/Preview y matriz general de accesibilidad. No existe todavía PR de esta entrega, y el PR#11 no incluye estos cambios.

# VB-62 — Panel del dueño con textos largos en móvil

## Ticket y alcance

Jira consultado el 2026-12-11: VB-62 En curso, Lizbeth; alcance 320–1440 px sin pérdida de acciones ni scroll horizontal global por textos largos. Dependencias VB-52 y VB-53 figuran Listo. No se cambia estado, responsable, prioridad ni sprint.

Rama codex/frontend-sprint-1, HEAD/origin 36a5d13. Cambios locales posteriores al PR #10; no se modifica ese PR mientras German lo revisa. Sin commit ni push.

## Defectos reproducidos

Banco de navegador con nombres sin espacios de alrededor de 100 caracteres, nombre de lugar largo y dirección extensa. Se cargan los componentes existentes con datos y transporte simulados, no una base de datos.

- Catálogos, vista Todos los servicios: título del catálogo sin división de palabras; documento de 875 px en viewport de 320 px. El título tenía 221 px disponibles pero scrollWidth de 834 px.
- Disponibilidad: nombre largo del servicio en el detalle diario provoca documento de 812 px en viewport de 320 px.
- Abrir Lugares de atención: nombre/dirección sin límite de ancho del hijo flex lleva el documento a 2774 px.
- Crear evento grupal: el ancho intrínseco del fieldset/select expande calendario y controles. Tras limitar esos elementos, se detectó además un desbordamiento independiente en los nombres del resumen grupal (817 px de documento); también se corrigió.

No se ocultó el problema con overflow-x:hidden ni se truncó el texto completo del resumen.

## Cambios

- CatalogsServices.tsx: catálogo con min-w-0 y título que divide palabras largas.
- AvailabilityPlanner.tsx: contenedor de ancho adaptable, nombres en horarios habituales/puntuales/grupales que pueden dividirse y datos de lugar limitados al ancho disponible.
- schedule-controls.tsx: campo compartido con max-w-full; VenuePicker y VenueEditor permiten reducir el ancho del contenido.
- schedule-editors.tsx: fieldset y selector del formulario personalizado con min-w-0; resúmenes individual/grupal con división de palabras sin perder el nombre completo.

Solo clases de presentación. No cambian handlers, payloads, cálculos, validaciones, permisos, endpoints, esquema o dependencias. Se conservan los componentes existentes y la identidad visual.

## Verificación de navegador

Banco /private/tmp/vb62-owner-long en localhost:3133, con CatalogsServices, AvailabilityPlanner, ScheduleBlocks y editores reales, CSS compilado y datos/transporte ficticios. No se hicieron envíos de formularios ni cambios en la base de datos. Las métricas se obtuvieron del DOM renderizado después de abrir cada panel.

| Recorrido | Resultado tras corregir |
| --- | --- |
| Catálogos con nombre largo | Documento305/375/768/1440 px en viewport320/390/768/1440; título sin texto fuera de su caja |
| Formulario grupal con nombres largos y lugares abiertos | Documento305/375/753/1425 px en viewport320/390/768/1440; nombres completos ajustados; Guardar evento y Cancelar dentro del panel, altura44px |
| Agregar fechas | Los mismos cuatro anchos sin desbordamiento; resumen individual ajustado |
| Configurar horario habitual | A320px, Guardar horario y Cancelar dentro del panel |
| Editar lugar | A320px, campos y acciones Guardar lugar/Cerrar dentro del panel |
| Nuevo servicio | A320px, selector con catálogo largo y acciones Crear servicio/Cancelar dentro del panel |
| Editar duración | A320px, campo, Guardar y Cancelar dentro del panel |
| Bloqueos | A320px, formulario y acciones Bloquear/Cancelar dentro del panel, altura44px; no se reprodujo defecto en esa parte |
| Teclado | Apertura/cancelación por Enter; al cancelar el grupo, foco vuelve a Crear evento grupal |

Las medidas inferiores al viewport corresponden al espacio reservado para la barra de desplazamiento vertical. No se considera un defecto ni se oculta scroll global.

Se verificaron nombres y direcciones largos ficticios, no todos los tamaños máximos de todos los contratos. Las filas semanales/puntuales reciben la misma protección de texto; no se afirma haber creado esas filas con API real en este banco. Lectores de pantalla, Safari/Firefox, dispositivos físicos y zoom real no se repitieron; no se declara WCAG ni VB-62 completo. Sin VoiceOver por preferencia expresa. Viewport restaurado, pestañas de prueba cerradas y servidor detenido.

## Pruebas y aceptación

209/209 pruebas frontend existentes en22archivos pasan tras el cambio; no se añaden tests que solo repitan nombres de clases CSS. La verificación específica del defecto de layout es de navegador. Lint, build y TypeScript finales se registran al terminar. git diff --check correcto.

Comentario Jira preparado, no publicado: corregidos desbordamientos del panel owner con textos largos en catálogos, detalle de disponibilidad, lugares y resúmenes/formularios. Matriz320/390/768/1440 y acciones/teclado verificadas con componentes reales y transporte sintético identificado. Sin contratos nuevos ni lógica de reservas. Falta revisión humana, Preview de esta entrega y matriz de accesibilidad/zoom/navegadores restante; no transición a Listo. PR correspondiente pendiente de publicación; PR #10 no incluye estos cambios locales.


Verificación final:209/209FE,22archivos; producción Webpack/TypeScript y39páginas correctos; lint0errores y1advertenciaprevia en commitlint.config.mjs. Índiceajeno164inserciones idéntico; HEAD/origin36a5d13sin cambios.


## Commit local autorizado

La propietaria autoriza guardar exclusivamente esta entrega de VB-62 en codex/frontend-sprint-1, sin push mientras German revisa el PR #10. Se incluyen los cuatro componentes de presentación y este informe. Las notas anteriores sin commit describen la fase previa; la publicación y revisión humana siguen pendientes. Los documentos e índice ajenos se conservan fuera del commit.

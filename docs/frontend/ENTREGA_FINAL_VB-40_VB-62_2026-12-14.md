# Entrega consolidada VB-40 y VB-62

Fecha: 2026-12-14. Rama codex/frontend-sprint-1. Publicación autorizada expresamente por la propietaria: «manda pr para que german lo apruebe». Se actualiza el PR #13 existente desde esta misma rama hacia main, sin crear un PR duplicado ni hacer merge.

## Alcance

VB-40: guardia de disponibilidad por fechas al cambiar sección o abrir Nuevo negocio; conservar/Escape mantienen borrador y foco; descarte explícito evita que el borrador reaparezca al cancelar onboarding; bloqueo durante publicación. Confirmación con servicio/fecha/horas para quitar aperturas anteriores, sin cerrar el formulario, con conservación ante errores y protección de doble envío.

VB-62: sidebar y navbar persistentes en escritorio, contenido con scroll independiente, accesos rápidos con sesión existente y navegación móvil conservada. Corrección solicitada por German en review6340950992: TimeSlotPicker aplica px-0 al eje horario oculto; las etiquetas visibles mantienen su padding. No cambia slots, selección ni API.

Se conservan los dos commits locales anteriores de pruebas y evidencia (275508a y f448974). No se incluyen documentos ajenos ya preparados en el índice ni otras tareas del backlog.

## Validación

- Suite completa en PostgreSQL17-alpine nuevo y desechable: **419/419,39archivos**,52.33s. Base vb_sprint2_final_20261214_test exclusivamente localhost55432; tests ejecutaron schema/CHECK en ella. Sin editar.env ni tocar bases habituales/remotas. Resultado anterior al ajuste final exclusivo de padding.
- Tras ese ajuste: **12/12** de week-viewport y persistent-shell, build Webpack/TypeScript correctos y39páginas; lint0errores/1advertencia previa de commitlint. La suite completa no se presenta como repetida después de ese cambio visual.
- Evidencia previa detallada: VB-40_SALIDA_SECCIONES_2026-12-14.md, VB-40_NUEVO_NEGOCIO_BORRADOR_2026-12-14.md, VB-40_APERTURAS_PUNTUALES_2026-12-14.md, VB-62_BARRAS_PERSISTENTES_2026-12-14.md y VB-62_ALTURA_REDUCIDA_2026-12-14.md/.json. Distinguen API real de transporte simulado.
- Smoke adicional real en Nextlocalhost3150/base desechable tras seed: loginQA porcookie y navegación Explorar→Panel con negocioAcmeStudio. No se publicaron horarios/reservas nuevas en ese smoke. Los datos de fixtures de la suite son sintéticos. Email deshabilitado en entornoQA.
- Servidor local detenido y contenedor retirado por--rm al detenerlo.

## Revisión humana y límites

PR13 aprobado por German sobre328099b en https://github.com/lizctrl/virtual-buddy/pull/13#pullrequestreview-6340950992. Esa aprobación **no cubre** esta ampliación. Se solicitará nueva revisión del head publicado. No se hace merge ni se marcan historias Listo.

Zoom real200/400 y matriz adicional de navegadores de esta revisión siguen pendientes. Se identificó la instalación activa /Applications/Copia de Google Chrome.app y se accedió a controles nativos; otro cambio de ventana interrumpió la selección de QA antes de medir zoom. No se modificaron ajustes de otras páginas ni se presentan los viewport como zoom real. NoVoiceOver. La evidencia histórica de Safari/Chrome está separada de este head.

Preview del head nuevo, formularios owner autenticados y revisión de padding en navegador quedan pendientes hasta publicar y disponer del deployment. Los checks se verificarán después del push; no inventar resultados. La UI legacy maneja409defensivamente, pero su backend no demuestra ese código por reservas; véase informe específico. No cambia motor, seguridad, API, dependencias o esquema.

## Revisión solicitada a German

1. Revalidar cambios de sección/Nuevo negocio con borrador y envío pendiente, Escape/conservar/descarte y foco.
2. Quitar apertura anterior: confirmación contextual, conservación de formulario y errores, unDELETE por acción.
3. Sidebar/navbar persistentes y navegación móvil; semana pública sin fragmentos de hora, conservando selección y eje fijo.
4. Revisar evidencia y límites de zoom/multinavegador y completar criterios pendientes antes de cerrar historias.

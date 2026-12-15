# VB-40 — Proteger disponibilidad al cambiar de sección

14 de diciembre de 2026, Costa Rica. Rama `codex/frontend-sprint-1`, sobre `f448974`; cambios locales sin commit ni push mientras German revisa el PR #13.

## Alcance y reproducción

VB-40 consultado en Jira: Por hacer, Lizbeth Montero, High, Sprint 2; dependencia VB-39 en Listo. Se conserva el criterio de no perder datos al operar con disponibilidad. Sin cambios de Jira, backend, contrato o prioridades.

La prueba nueva reprodujo la pérdida: abrir Agregar fechas, preparar rango con exclusión y pulsar Agenda desmontaba el formulario directamente. No aparecía diálogo. La protección publicada solo cubría el cambio de negocio y las salidas internas del planner.

Plan ejecutado: reutilizar el estado dirty/busy que ya comunica DatedEditor y el DiscardDraftDialog existente, guardar el destino solicitado sin ejecutarlo y aplicar la misma guardia a los botones de sección. Sin otro modal ni motor de navegación global.

## Resultado

- Agenda, Resumen, Catálogos y servicios, Ubicación y Moderación piden descarte si existe un borrador de fechas individual o grupal.
- Seguir editando/Escape conserva el mismo formulario, rango, exclusiones, horas y revisión previa; retorna el foco al disparador.
- Descartar y salir ejecuta solo el destino confirmado, enfoca su botón y deja un editor limpio al regresar.
- No carga datos de otra sección mientras la decisión está pendiente. Elegir la sección actual no pregunta ni remonta el formulario.
- Durante publicación se impide salir y se enfoca el aviso. Un 409/503 conserva revisión y borrador. El éxito limpia la protección, sin ejecutar una navegación que se había bloqueado durante la petición.
- La protección de cambio de negocio conserva sus mensajes y pruebas previas.

Archivos: `app/(app)/dashboard/page.tsx` y `tests/frontend-business-draft-switch.test.ts` (12 casos nuevos, 18 en total).

## Evidencia

- Prueba inicial: fallo esperado por ausencia de alertdialog y formulario desmontado. Después de corregir: 18 casos pasan.
- Pruebas cubren todos los destinos, conservación, descarte, foco, formulario intacto, revisión, grupo, envío pendiente y errores 409/503. Transporte simulado explícitamente.
- Suite frontend final: **365/365, 34 archivos**, incluyendo VB-62 de esta entrega. Suite completa aislada: **405/405, 38 archivos**, 30,89 s.
- Build Webpack/TypeScript: correcto, 39 páginas. Lint: 0 errores y una advertencia previa en commitlint.config.mjs. diff-check correcto.
- Durante el desarrollo se corrigieron errores de las pruebas: opciones `exact` no admitidas por Testing Library, consulta a un checkbox oculto mientras seguía activa la revisión, y espera del foco inicial del grupo con selector acotado al formulario. No se modificó el producto para acomodar esas consultas.
- Navegador limpio, aplicación Next real en localhost:3150 y PostgreSQL temporal aislado: Acme Studio → Disponibilidad → Agregar fechas → 25 de diciembre → Agenda con Enter. Aparece diálogo nativo modal con destino Agenda. Tab llega a Descartar y salir; Escape retorna a Agenda, sin cambiar la sección ni desmontar el formulario. Descarte explícito cambia a Agenda y enfoca su botón. No se publicaron horarios ni reservas en esta comprobación.

Un banco Vite temporal previo no resolvía una importación relativa del cliente API; se abandonó antes de usarlo como evidencia. La verificación final anterior utiliza Next y API reales. No se confunde ese fallo de banco con uno del producto.

## Límites y coordinación

Esta guardia se limita a la disponibilidad por fechas individual/grupal y los botones de sección/selector de negocio del Panel. No intercepta enlaces del shell, rutas externas, todos los formularios ni creación de otro negocio. No hay autoguardado. El beforeunload de DatedEditor sigue siendo responsabilidad del navegador.

Sin VoiceOver ni certificación WCAG. Revisión humana y Preview del nuevo código pendientes de publicación autorizada. El PR #13 no se modificó; no hay nuevo número de PR. Los commits locales 275508a/f448974 permanecen intactos.

## Borrador Jira, no publicado

Corregida pérdida de borrador al cambiar secciones del Panel reutilizando la guardia del cambio de negocio y DiscardDraftDialog. Conserva fechas/exclusiones/revisión con Escape, exige descarte y bloquea salida durante envío. 12 nuevas regresiones; 365 frontend y 405 suite aislada pasan; build y lint correctos. Navegador Next/API real confirma modalidad, teclado, conservación y descarte. Referencia de coordinación PR #13; este incremento aún no está incluido. Sin transición a Listo ni cambios de contrato.

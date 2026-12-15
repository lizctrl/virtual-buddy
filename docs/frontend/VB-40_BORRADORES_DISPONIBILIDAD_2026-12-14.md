# VB-40 — Protección del borrador de disponibilidad

Fecha: 14 de diciembre de 2026, Costa Rica. Rama `codex/frontend-sprint-1`, sobre `b16462ed0f5aaf3071fea104e93bbbff34d77f73`. Cambios locales posteriores al PR #12; sin commit ni push en esta tarea.

## Jira y selección

Consultados en vivo VB-40 y VB-62 mediante la interfaz autenticada de Jira. No había conector Atlassian disponible en esta sesión. VB-40: Lizbeth Montero, Por hacer, High, Sprint 2; dependencia VB-39 en Listo. VB-62: Lizbeth Montero, En curso, High, Sprint 2; dependencias VB-52 y VB-53 en Listo. No se cambiaron estados, responsables, sprint ni criterios.

VB-40 cubre disponibilidad por fechas y precedencia sobre el horario habitual. Su criterio de error exige conservar los datos y evitar cambios parciales. La revisión previa a publicar ya pertenece al PR #12; esta entrega aborda pérdida de borradores dentro del editor. No declara terminada la historia ni reemplaza las pruebas de integridad del backend.

## Problema, plan y resultado

Antes, Cancelar cerraba el editor y las acciones Agregar fechas, Crear evento grupal y Configurar/Editar horario lo sustituían sin preguntar, aunque existieran fechas, exclusiones u horas sin guardar.

Plan ejecutado: reutilizar `DiscardDraftDialog`, comunicar el estado del borrador al planner, diferir el cambio de editor hasta confirmación, bloquearlo mientras se publica, comprobar regresiones y navegador real. Sin duplicar diálogos ni añadir APIs o almacenamiento.

- Cancelar un formulario intacto sale directamente.
- Con cambios, Cancelar o elegir otro editor abre el diálogo nativo. Seguir editando o Escape conserva campos, exclusiones y revisión previa, y devuelve el foco al control que solicitó salir.
- Descartar y salir ejecuta exclusivamente la navegación pendiente. No guarda, elimina ni modifica horarios publicados o reservas.
- Al volver a abrir el mismo editor tras descartar se monta un borrador limpio; no reutiliza accidentalmente el descartado.
- Durante un POST/PUT se impide cambiar el editor. La protección continúa después de 409/503 y se limpia tras un guardado correcto.
- Se registra `beforeunload` solo con cambios o envío pendiente y se retira al desmontar/limpiar. El navegador decide si muestra su aviso; no hay autoguardado.
- La misma protección se aplica al DatedEditor individual/grupal existente; no se cambia la configuración semanal ni su contrato.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `app/components/dashboard/AvailabilityPlanner.tsx` | Confirmación diferida, foco, estado de publicación y remontaje limpio del editor. |
| `app/components/dashboard/schedule-editors.tsx` | Comparación del borrador inicial, comunicación dirty/busy y aviso de salida del documento. |
| `tests/frontend-availability-drafts.test.ts` | Diez pruebas con planner, editores y diálogo reales; transporte simulado. |

Guía local de Next.js leída: `node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`. Estándares revisados: FRONTEND_GUIDELINES.md y DESIGN_SYSTEM.md.

## Pruebas automatizadas

- Suite frontend: **330/330**, 30 archivos, Node 24.23.0. Diez nuevas: limpio, conservar/Escape/foco, descartar, tres destinos de editor, revisión intacta, envío pendiente/doble clic/éxito y errores 409/503.
- Transporte simulado: no acredita respuestas reales del servidor, autorización, concurrencia PostgreSQL ni entrega de correo.
- Lint global: cero errores, una advertencia previa por export anónimo en `commitlint.config.mjs`.
- La primera compilación detectó seis opciones `exact` no admitidas por los tipos de Testing Library en las pruebas nuevas. Se retiraron; no cambió la implementación. Compilación final Webpack/TypeScript correcta, 39 páginas generadas. La prueba nueva volvió a pasar (10/10) tras corregir esos tipos.
- `git diff --check` correcto.

## Navegador real local

Servidor `localhost:3150`, base sintética dedicada existente `vb12_1797030208839_ui_test`, comprobación de host local en el lanzador. Cuenta owner QA; Acme Studio es un fixture local. No se usó Neon, Preview ni producción.

En el navegador limpio IAB:

1. Login QA mediante el formulario y Disponibilidad con APIs reales de lectura.
2. Agregar fechas → Rango → 25 a 27 diciembre 2026, excluyendo el 26 mediante los calendarios y checkbox reales.
3. Cancelar muestra `dialog:modal=true`, foco inicial Seguir editando. Escape vuelve a Cancelar; el 25 y 27 continúan seleccionados y el 26 excluido.
4. Crear evento grupal solicita descarte. Shift+Tab desde Seguir editando lleva a Descartar; Tab desde Descartar vuelve a Seguir editando.
5. Seguir editando conserva el borrador y devuelve foco a Crear evento grupal. Descarte explícito abre Nuevo evento grupal limpio. Cancelarlo no pide otra confirmación y devuelve foco al disparador.
6. Consola del navegador limpio: sin errores/advertencias capturados durante el recorrido.

| Viewport | Ancho raíz / scroll raíz | Diálogo (izquierda, derecha) | Alto de ambos botones |
| --- | --- | --- | --- |
| 320 × 800 | 305 / 305 | 12 / 293 | 44 px |
| 390 × 800 | 375 / 375 | 12 / 363 | 44 px |
| 768 × 800 | 768 / 768 | 128 / 640 | 44 px |
| 1440 × 800 | 1440 / 1440 | 464 / 976 | 44 px |

No overflow horizontal global o interno del diálogo en estas mediciones. Todos sus límites verticales estaban dentro de 800 px. No certifica zoom real ni todos los recorridos de VB-62.

La primera comprobación en Chrome con extensiones registró hidratación por `body cz-shortcut-listen="true"` y la pestaña Disponibilidad no se activó en ese contexto. Se pasó al navegador limpio, donde el recorrido funcionó. No se silenció la hidratación ni se modificaron extensiones o el layout para ocultarla.

No se publicaron horarios ni se crearon/cancelaron reservas, bloqueos, lugares o negocios. El servidor registró lecturas y POST de login QA. El éxito/error de escritura de esta nueva protección solo se ejercitó en pruebas con transporte simulado. Navegadores de prueba cerrados, viewport restaurado y servidor detenido.

## Criterios cubiertos y límites

Se acredita la conservación del borrador ante salidas internas del editor y errores simulados, descarte explícito, prevención de abandono del envío y accesibilidad por teclado del diálogo. No cambia la precedencia de horarios ni las comprobaciones del servidor con reservas activas.

No intercepta cambio de negocio, pestañas del dashboard, enlaces SPA ni cierre forzado del navegador/sistema. `beforeunload` es un aviso condicionado al soporte del navegador, no persistencia. El horario semanal conserva su comportamiento previo. Sin VoiceOver, zoom real, auditoría WCAG completa, suite destructiva backend o CI/Preview de este cambio local.

No hace falta un contrato nuevo de backend. Pendiente: revisión humana y publicación autorizada después del PR #12. No transicionar a Listo automáticamente.

## Borrador para Jira (no publicado)

VB-40: protección local del borrador al cancelar o cambiar de editor; reutiliza DiscardDraftDialog y conserva fechas, exclusiones, horas y foco. Diez pruebas nuevas, 330 frontend en total y navegador limpio con APIs de lectura reales. Fallos 409/503 y envío pendiente probados con transporte simulado. Sin cambios backend/API/datos remotos. Evidencia en este informe. SHA nuevo y PR propio pendientes; PR #12 no contiene esta entrega. No se solicita cierre del ticket con esta evidencia parcial.

## Preparación del commit local

La propietaria autorizó el commit de esta entrega el 14 de diciembre. Se incluyen únicamente los dos componentes, las diez pruebas nuevas y este informe, conservando los documentos ajenos preparados en el índice. Las pruebas anteriores corresponden al mismo código; no se modificó implementación durante la preparación del commit. Sin push ni actualización del PR #12.

# VB-63 — Protección accesible de borradores de catálogos y servicios

2026-12-14. Base `3210920`, rama `codex/frontend-sprint-1`. Cambios locales sin commit, push, merge ni actualización de Jira. PR #11 permanece en `44c1061`; no contiene esta entrega ni el commit local anterior de VB-40.

## Criterios, diagnóstico y plan

Jira consultado: VB-63/HU-044, En curso, Lizbeth Montero, prioridad High/P1. Requiere teclado, foco visible, nombres y diálogos que conserven el foco en recorridos críticos. Su dependencia frontend VB-62 figura En curso y tiene implementación local; no hay contrato nuevo de backend requerido para este incremento. No se da por terminada ninguna de las dos historias.

Catálogos y servicios permitía cancelar, cambiar de editor o seleccionar otro catálogo descartando inmediatamente el nombre/duración introducidos. BusinessOnboarding ya disponía de una confirmación nativa accesible. Plan ejecutado: extraer ese diálogo a una pieza compartida, utilizarla para las tres clases de borradores del panel y verificar continuidad de foco, conservación, descarte explícito y errores de guardado. No se implementaron edición de nombres del negocio, nuevas APIs ni archivado/reactivación.

## Implementación

- `app/components/ui/DiscardDraftDialog.tsx`: extracción del diálogo existente, con nombre y descripción asociados, acción inicial conservadora, Escape nativo y helper compartido `trapDialogFocus`. Conserva paleta y acciones de 44 px.
- `app/components/dashboard/BusinessOnboarding.tsx`: reutiliza la extracción, conserva el comportamiento anterior y su protección de recarga.
- `app/components/dashboard/CatalogsServices.tsx`: conserva el formulario montado mientras se decide. Difiere cancelar, cambiar de editor y seleccionar catálogo hasta confirmar el descarte. «Seguir editando»/Escape conservan los campos y devuelven foco al control que abrió la confirmación. El contexto explica si se descarta un catálogo nuevo, un servicio o una duración no guardada.
- Un fallo de guardado conserva el borrador y su protección; el éxito actualiza el estado local y limpia la advertencia. Continúa la guardia sincrónica contra envíos duplicados y no permite cambiar de editor durante el envío. El diálogo de descarte nunca envía POST/PUT.
- La recarga/salida del documento registra `beforeunload` solo cuando hubo cambios; el navegador decide si muestra su advertencia estándar. No se persisten borradores en almacenamiento local ni en servidor.

## Evidencia

Node 24.23.0. `tests/frontend-catalog-drafts.test.ts`: siete pruebas de interacción, transporte API simulado:

1. Cancelación de formulario limpio sin advertencia ni escritura.
2. Catálogo conservado, nombre/descripción del diálogo, foco inicial y retorno por continuar/Escape.
3. Cambio de catálogo pospuesto hasta descarte explícito, sin solicitud de guardado.
4. Conservación de nombre, catálogo y duración del nuevo servicio al cancelar el cambio de editor.
5. Descarte de duración no guardada y reapertura con la duración almacenada.
6. Error 503 conserva datos/protección, doble clic de reintento produce una solicitud y éxito limpia el borrador.
7. Listener de salida activo con cambios y retirado tras descarte.

Resultados: **312/312 pruebas frontend, 27 archivos**. Regresión del alta de negocios incluida en las trece pruebas previas de confirmaciones. La primera compilación detectó una opción `exact` de consulta no admitida por los tipos de Testing Library; se retiró de la prueba, sin cambiar la lógica de producción. Repetición del archivo nuevo: 7/7; compilación final Webpack, TypeScript y 39 páginas correctos. Lint sin errores, una advertencia previa en `commitlint.config.mjs`. `git diff --check` correcto.

## Navegador local real

Servidor en localhost:3150, base localhost QA dedicada `vb12_1797030208839_ui_test`, sesión sintética owner existente. Acme Studio y sus servicios fixture, sin modificar registros:

- Catálogo «Borrador QA sin guardar»: Cancelar abre un `dialog:modal` con foco en Seguir editando. Shift+Tab va a Descartar y salir; Tab vuelve a Seguir editando. Escape conserva el nombre y devuelve foco a Cancelar.
- Nuevo servicio tras confirmar el descarte del catálogo: selección Cortes, nombre «Servicio QA sin guardar», duración 75. Seguir editando conserva los tres valores.
- Editar duración de Corte clásico: borrador 45, descarte explícito; al reabrir permanece 30. Cancelación limpia sin diálogo.
- Prueba de tamaños del diálogo de servicio:

| Viewport | Ancho interior/scroll del diálogo | Ancho/scroll raíz | Altura de ambas acciones |
| --- | --- | --- | --- |
| 320 | 279 / 279 | 305 / 305 | 44 px |
| 390 | 349 / 349 | 375 / 375 | 44 px |
| 768 | 510 / 510 | 768 / 768 | 44 px |
| 1440 | 510 / 510 | 1440 / 1440 | 44 px |

Sin desbordamiento horizontal en esas mediciones. El registro del servidor solo muestra lecturas GET, sin creación de catálogo/servicio ni cambios de duración. Viewport restaurado, pestaña QA cerrada y servidor detenido.

## Límites y pendientes

Esta protección abarca las acciones **dentro del panel Catálogos y servicios** y la salida/recarga del documento cuando el navegador admite `beforeunload`. No intercepta cambios de pestaña del dashboard, cambio de negocio ni navegación interna por otros enlaces. No ofrece guardado automático, restauración entre visitas ni seguimiento exacto de una edición revertida al valor original: tras cambiar un campo conserva una advertencia preventiva hasta guardar o descartar.

Los tests de componente adaptan `showModal` en jsdom y simulan el transporte; no acreditan permisos, concurrencia del servidor ni transacciones. La modalidad y teclado se comprobaron aparte en navegador real. No se usó VoiceOver, no se verificó zoom real ni otros navegadores y no se certifica WCAG. No se cambiaron backend, seguridad, Prisma ni contratos. Suite destructiva de backend no ejecutada.

Revisión humana y Preview de este incremento pendientes; VB-63 permanece En curso. Índice ajeno conservado (SHA-256 `de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952`).

## Borrador para Jira — no publicado

Se protegieron borradores de catálogo, servicio y duración con confirmación accesible compartida con el alta de negocio. Conserva campos/foco al continuar o escapar, difiere los cambios de editor/filtro y descarta solo explícitamente. Siete nuevas pruebas; 312 FE en verde, build/tipos y lint correctos (advertencia previa). QA real de teclado/modal y 320/390/768/1440 sin escribir datos. Evidencia en este informe. Commit/PR específicos pendientes; no está incluido en PR #11. Pendiente revisión humana y límites de accesibilidad/navegación aquí descritos; no cerrar automáticamente el ticket.

# VB-23 — Recuperación en moderación y ubicación

## Selección y alcance

Jira leído el 2026-12-11: VB-23 Por hacer, Lizbeth. El ticket pide carga, vacío, error y confirmación en recorridos críticos, evitando dobles envíos y vacíos falsos. VB-17 Listo, VB-18 Por hacer: esta entrega de presentación no certifica rate limiting ni CSRF. VB-65 conserva su responsable backend; no se modifica su implementación ni su estado.

Base local/origin93927fa, misma rama codex/frontend-sprint-1. PR #11 permanece intacto mientras German lo revisa. Sin commit, push, PR nuevo, cambios Jira, merge o despliegue.

## Problemas y solución

### Moderación

Antes: un único error mezclaba lectura y escritura, no recibía foco, el guard de envío dependía del estado React y cancelar/terminar podía dejar el foco sin un destino útil.

Ahora BusinessModeration reutiliza RequestFeedback para carga y error de lectura, separa el error de escritura y anuncia la región ocupada. El reintento manual permite recuperar fallos temporales. Una lectura401 ofrece login con intención de negocio;401/403/404 no ofrecen un reintento que prometa corregir permisos. No aparecen clientes, acciones o vacíos ficticios antes de una lectura correcta.

Bloquear/desbloquear utiliza un guard ref síncrono con finally, además del estado visual de guardado. No modifica optimistamente el cliente ni anuncia éxito antes de la respuesta correcta. Un fallo conserva formulario y motivo. Motivo en blanco/espacios marca el campo inválido con ayuda y error asociados; un503 no marca el motivo válido como inválido. Cancelar devuelve foco al botón original; terminar enfoca la nueva acción del mismo cliente. Cada businessId monta su propio panel, y las lecturas anteriores tienen cancelación lógica.

### Ubicación

BusinessLocation conserva provincia/cantón al fallar, enfoca la alerta, evita doble envío y solo ejecuta onSave y anuncia éxito cuando PATCH responde correctamente. Guardar correctamente devuelve foco a Guardar ubicación. El formulario se identifica como ocupado y se deshabilita durante el envío. Cambiar de negocio monta un formulario independiente y no hereda el borrador o error del anterior.

Contratos conservados: GET /api/v1/business/[businessId]/clients, POST /api/v1/moderation con businessId/userId/status/reason, PATCH /api/v1/business/[businessId] con cantonCode numérico o null. Sin campos nuevos, cambios de permisos, reglas de bloqueo, base de datos o dependencias. No se añade reintento automático de escrituras ni almacenamiento de motivos/contactos.

## Archivos y pruebas

- app/components/dashboard/BusinessModeration.tsx: estados, guard y foco.
- app/components/dashboard/BusinessLocation.tsx: guard de guardado, conservación de datos, foco y separación por negocio.
- tests/client-feedback.test.ts: dos regresiones iniciales nuevas; moderación no presenta datos/acciones/vacío antes de autorización y ubicación no muestra una confirmación prematura.

Las pruebas SSR no acreditan interacciones; se complementan con el banco de navegador descrito abajo. No se ejecuta una suite destructiva de base de datos para esta entrega frontend.

## Banco de navegador explícitamente simulado

/private/tmp/vb23-owner-actions, localhost:3134. Componentes y cliente API reales; respuestas HTTP, cuentas, contactos y guardados ficticios. Ningún bloqueo/desbloqueo o cambio de ubicación se envió a un backend real. El contador de peticiones y el callback son instrumentos del banco, no funciones de producto.

| Caso | Resultado observado |
| --- | --- |
| Lectura503→reintento correcto | Error enfocado, sin vacío falso; al cargar clientes, foco en título de Moderación |
| Lectura401 | Alerta, enlace a login empresarial; sin lista de clientes ni acciones de moderación |
| Lectura403 | Alerta de permisos; sin clientes o botón Reintentar |
| Lectura429 | Mensaje de espera y reintento manual, sin petición automática |
| Respuesta correcta vacía | Mensaje de clientes aún no registrados, separado del error |
| Bloqueo con motivo de espacios | Cero escrituras; alerta enfocada y aria-invalid/aria-describedby del motivo |
| Doble clic en Confirmar bloqueo con503 | Una petición simulada; motivo retenido, estado no cambia y no aparece éxito |
| Fallo503 con motivo válido | Campo conserva texto y no se etiqueta como inválido; error general asociado al formulario |
| Reintento de bloqueo correcto | Estado local Bloqueado y motivo devuelto por API simulada; confirmación y foco en Desbloquear |
| Doble clic en Desbloquear | Una petición simulada; después confirmación y foco en Bloquear cliente |
| Cancelar bloqueo con Enter | Formulario cerrado, foco en Bloquear cliente y contador de escrituras sin cambios |
| Cambio de negocio con lectura anterior pendiente | Solo clientes de negocio2; respuesta tardía de negocio1 no los reemplaza. Volver a1 muestra sus propios datos |
| Ubicación503/red con doble clic | Una petición simulada, callback0, cantón102 retenido, error enfocado y sin confirmación de guardado |
| Reintento de ubicación correcto | Callback1 con102, confirmación y foco en Guardar ubicación |
| Quitar ubicación | PATCH simulado envía cantonCode:null según contrato existente |
| Cambiar negocio con borrador de ubicación | El nuevo formulario inicia en el valor de sus props, sin heredar el cantón102 sin guardar |
| Responsive | Moderación abierta y ubicación con error a320/390/768/1440 sin scroll horizontal global; controles de edición utilizables |

Sin VoiceOver por preferencia expresa. Viewport restaurado, pestañas cerradas y servidor detenido. No se certifica WCAG, la API de moderación, aislamiento del servidor ni persistencia real mediante este banco. Revisión humana y Preview autenticado de esta entrega siguen pendientes.

## Comentario Jira preparado, no publicado

VB-23: mejorada recuperación de moderación y ubicación mediante componentes/API existentes. Errores diferenciados y enfocados; guard de envío síncrono; confirmaciones solo tras respuesta correcta; motivo/cantón conservados; paneles aislados visualmente por businessId. Pruebas y límites arriba. No cambia contratos o backend. Cambios locales posteriores al PR #11, sin PR nuevo; no transición a Listo ni cierre de VB-65. Falta revisión humana, integración real de esta entrega y completar el resto de criterios transversales de VB-23.


Verificación final:211/211 pruebas frontend,22archivos; producción Webpack/TypeScript39páginas correcta; lint0errores y1advertenciaprevia de commitlint.config.mjs; git diff --check correcto. Índiceajenoidéntico,HEAD/origin93927faiguales.


## Commit local autorizado

La propietaria autoriza guardar esta entrega de VB-23 en codex/frontend-sprint-1, sin push mientras German revisa el PR #11. Se incluyen únicamente BusinessModeration, BusinessLocation, la suite client-feedback y este informe. Las notas anteriores sin commit describen la fase previa; los cambios ajenos y su índice se conservan fuera del commit.

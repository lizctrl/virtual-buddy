# VB-63 — Edición accesible de Mi perfil

Fecha: 2026-12-11. Misma rama `codex/frontend-sprint-1`, después de `60b0edc`. Sin commit ni push en esta tarea; PR #11 sin actualizar.

## Jira y alcance

VB-63 consultado: Lizbeth, En curso, P1. Su dependencia VB-62 sigue En curso y requiere revisión; se avanza una parte frontend que no necesita APIs nuevas. No se declara el ticket completo ni se modifica su estado. El alcance exige etiquetas, errores asociados a campos, foco y navegación de los recorridos críticos.

La edición de datos y foto por URL ya existía. Se mejora su validación, recuperación y manejo del foco, usando Input, el cliente API y endpoints existentes. No se implementan subida de archivos, cambios de email/contraseña ni permisos nuevos.

## Archivos y comportamiento

- `app/lib/profile-form.ts`: valida nombre no vacío tras trim y conserva los límites que ya aplicaba el editor: nombre 100, apellidos 100 y teléfono 50. Apellidos/teléfono siguen opcionales; no inventa un formato de teléfono nacional. El objeto de salida incluye solo nombre, apellidos y teléfono.
- `app/(app)/profile/page.tsx`: asocia errores a campos mediante Input, enfoca el primer campo inválido sin enviar PUT y limpia su error al editar. Conserva datos ante error del servidor, guardia síncrona de doble envío y liberación en finally. Mantiene el callback que actualiza la cuenta del layout.
- Foto: distingue un enlace inválido de un fallo de transporte. Un enlace inválido marca aria-invalid y enlaza el mensaje al campo; un 503 no lo clasifica como un valor inválido. El foco vuelve al input al usar iniciales, evitando quedar en un botón que desaparece.
- Agrega **Restaurar foto guardada** solo cuando existe una diferencia respecto a lo guardado. Revierte la vista previa sin POST, limpia errores y devuelve el foco al campo. Un aviso explica que la vista previa todavía no se ha guardado. Guardar foto queda deshabilitado al restaurar.
- `tests/client-feedback.test.ts`: tres pruebas nuevas de nombre vacío, normalización/minimización del payload y límites/campos opcionales.

Contrato conservado: `PUT /api/v1/user/{sessionUserId}` con name/last_name/phone y `POST /api/v1/profile` con picture HTTP(S) o cadena vacía. La API sigue imponiendo la autorización. No se envían email, contraseña, ownerId u otros campos de FormData en el PUT. No se persisten borradores en almacenamiento del navegador.

## Pruebas y resultados

- Frontend: **258/258 pruebas**, 22 archivos, sin base de datos.
- Lint completo: **0 errores**, una advertencia preexistente en commitlint.config.mjs.
- `npm run build -- --webpack`: compilación/TypeScript correctos, 39 páginas estáticas.
- Banco temporal localhost con la página real, Input, API client y datos/HTTP explícitamente simulados. Adaptadores temporales de Next Link/navigation; no se renderizó el layout completo ni se modificaron cuentas reales.
- Nombre con espacios: cero escrituras, foco account-name, aria-invalid=true y aria-describedby=account-name-error.
- Doble clic en Guardar datos: una petición con nombre/apellidos normalizados, campos deshabilitados y aria-busy=true. Respuesta 503: conserva borrador original y enfoca el error.
- Reenvío manual exitoso: el nombre de la tarjeta se actualiza y el foco vuelve a Editar datos.
- Usar iniciales: input vacío y enfocado, aviso de vista previa; no POST hasta guardar. Restaurar devuelve la URL local guardada, mantiene contador de escrituras y deshabilita Guardar foto.
- Enlace javascript inválido: no se envía, aria-invalid=true y foco en mensaje enlazado. El preview continúa usando el fallback permitido; no se ejecuta el contenido del enlace.
- Doble clic en Guardar foto con iniciales y respuesta 503: una petición con picture vacío; conserva borrador, enfoca error y no marca el campo como inválido por un fallo de servidor.
- 320/390/768/1440 px: sin desbordamiento horizontal; acción Restaurar de 44 px de alto.

## Pendientes y límites

No se usó VoiceOver ni se certifican WCAG, zoom real o matriz de navegadores. Falta recorrido autenticado de Preview, comprobación del nombre en el layout completo y guardado exitoso real de foto. No se probaron APIs de permisos ni se ejecutó una suite destructiva de backend. Las pruebas de interfaz con HTTP simulado no acreditan escritura real ni persistencia de cuenta.

La foto sigue siendo una URL externa suministrada por el usuario; no hay carga de archivos ni almacenamiento nuevo. Restaurar solo revierte cambios locales pendientes, no versiones históricas del perfil. No se bloquea la navegación entre rutas ni se implementa autosalvado. Se mantienen diez commits locales anteriores, el índice ajeno y PR #11 remoto sin cambios.

## Borrador de comentario Jira — no publicado

VB-63: reforzada la edición de Mi perfil con errores asociados a campos, foco, payload limitado y normalizado, recuperación de guardado y restauración local de la foto guardada. 258 pruebas frontend, lint y build correctos; evidencia de navegador sintética arriba. Pendientes: revisión de German y flujo autenticado de Preview; VB-62 sigue En curso. Sin nuevo PR, transición ni publicación en Jira en esta tarea.

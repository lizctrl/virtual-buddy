# VB-30 — Recuperación del formulario de nuevo negocio

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, posterior a `cfb7ab2`. Sin commit, push, merge, despliegue ni actualización del PR #11 en esta tarea.

## Ticket y elección

Consultados VB-30 y su dependencia VB-16 (Listo). VB-30 sigue Por hacer, responsable Lizbeth; la implementación local no equivale a cierre de Jira. Su criterio de error pide evitar pérdida de datos durante la gestión de múltiples negocios. Se descartó avanzar en métricas VB-71 porque su subtarea FE VB-157 está bloqueada explícitamente por VB-156 de backend.

La creación ya existía. Esta entrega corrige su recuperación y validación, sin ampliar edición de identidad, permisos ni contratos. El POST existente exige nombre y descripción no vacíos tras trim, límites 100/1000 y cantón válido o null. La ubicación sigue siendo opcional.

## Cambios y archivos

- `app/(app)/dashboard/page.tsx`: mueve el formulario existente a un componente reutilizable, conserva callback de creación/selección, persistencia de negocio por cuenta y separación de Mis citas. No hay un segundo formulario paralelo.
- `app/components/dashboard/BusinessOnboarding.tsx`: errores asociados a nombre/descripción, foco en primer campo inválido o error del servidor, conservación del borrador ante fallo; fieldset deshabilitado mientras se envía, guardia síncrona contra doble envío y liberación en finally. Cancelar un formulario modificado solicita confirmación inline; Seguir editando y Escape conservan datos y devuelven foco a Cancelar. Cancelar sin cambios sale directamente. Se informa que nombre, descripción y ubicación son públicos.
- `app/components/dashboard/business-create-form.ts`: normalización y validación frontend del contrato actual, sin sustituir validación del servidor. No envía ownerId ni acepta cambios de permisos.
- `tests/business-selection.test.ts`: tres casos nuevos de campos vacíos, límites/normalización y cantones inválidos/opcionales; mantiene regresión de paginación y selección de cuentas.

El borrador solo vive en memoria; no se guarda en localStorage ni se envía a terceros. Se registra beforeunload mientras hay cambios para que el navegador pueda advertir al recargar/cerrar. No se implementa un bloqueo universal del router: navegar a otra ruta interna puede desmontar el formulario. No hay promesa de autosalvado ni recuperación tras cerrar sesión.

## Evidencia

- Suite frontend: **251/251**, 22 archivos; sin base de datos ni truncados.
- ESLint completo: **0 errores**, una advertencia preexistente en commitlint.config.mjs.
- `npm run build -- --webpack`: compilación y TypeScript correctos; 39 páginas estáticas.
- Banco temporal en localhost con **BusinessOnboarding, Input, Select, LocationFields, Button y cliente API reales**. Adaptador de Next Link y transporte HTTP explícitamente simulados; no hay escrituras en base de datos ni negocios reales creados.
- Nombre y descripción con espacios: 0 solicitudes, ambos campos inválidos, foco en nombre.
- Nombre/descripcion con espacios exteriores y cantón 101: payload normalizado, sin ownerId. Doble clic: una solicitud, fieldset deshabilitado y aria-busy=true.
- Respuesta 503: mensaje español enfocado, nombre/descripción originales y cantón preservados, vuelve a habilitarse el formulario.
- Cancelar modificado: foco en Seguir editando; Escape cierra confirmación, devuelve foco y conserva nombre. Cancelar vacío sale directamente; Descartar y salir abandona solo tras acción explícita.
- Respuesta 200 simulada tras reenvío manual: callback recibe nombre normalizado y se abandona formulario. Sin reintento automático de POST.
- Confirmación a 320/390/768/1440 px: sin desbordamiento horizontal; ambas acciones de 44 px de alto y dentro de la pantalla.

## Límites y pendientes

No se certifica idempotencia del POST: una pérdida de conexión después del commit en servidor puede dejar resultado incierto. No se añadió reintento automático ni backend de deduplicación. El mensaje de respuesta exitosa sin objeto de negocio indica revisar Panel antes de reenviar.

No se probó el diálogo nativo de cierre/recarga, VoiceOver, todos los navegadores ni navegación autenticada en Preview. El banco verifica estados UI con transporte simulado; no acredita autorización, integridad o creación real. Backend sigue imponiendo esos controles. Se conservan los ocho commits locales previos, archivos ajenos y PR #11 remoto.

## Borrador de comentario Jira — no publicado

VB-30: reforzado el formulario existente de nuevo negocio para validar datos públicos, mantener borrador en errores, evitar doble envío y confirmar su descarte. Archivos y evidencia arriba; 251 pruebas, lint y compilación correctos. Pendientes: revisión de German, integración autenticada y límites del aviso de salida. Entrega local sin PR nuevo ni transición de estado. No declara completos todos los criterios de VB-30.

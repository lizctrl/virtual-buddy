# Descarga puntual de citas personales (.ics)

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, base `344ef5f` más cambios locales. La propietaria aprobó expresamente esta funcionalidad, sin notas privadas, sincronización automática ni push, para ampliar PR #8. No se inventa una clave Jira: es el alcance nuevo aprobado en conversación, no el cierre de VB-74/163 (OAuth/sincronización).

## Resultado

En **Mis citas → día o semana → detalle** aparece **Descargar cita (.ics)**. El navegador genera una copia de una sola reserva. Contiene servicio y negocio, inicio/final exactos y estado. Usa las lecturas personales ya autorizadas `mine=true`; una cuenta owner también exporta únicamente desde su calendario personal.

- No serializa el registro original. Excluye descripción, participantes, nombres/contactos de clientes, lugar/dirección/información del lugar, enlaces privados y sesión.
- No hay invitaciones, organizador, invitados, alarmas, recurrencia, URL de suscripción ni llamadas de sincronización.
- Instantes UTC conservan el horario de Costa Rica y la duración real, incluyendo grupos e intervalos que cruzan medianoche. El calendario donde se importa puede mostrar esos instantes en su propia zona.
- Confirmada→CONFIRMED; pendiente→TENTATIVE; cancelada/rechazada→CANCELLED, con aviso en el diálogo. El archivo no envía una cancelación a terceros ni modifica otros calendarios.
- Una cita sin final explícito en `endsAt` o metadata `session.endsAt` no se exporta: botón deshabilitado y explicación. No se utiliza el fallback aproximado de 30 minutos de la presentación.
- UID estable por reserva y origen, sin query/fragmento, y nombre de archivo `virtual-buddy-cita-{id}.ics`. No garantiza cómo resuelve duplicados cada aplicación importadora.
- La interfaz explica que es una copia sin sincronización y que los cambios requieren actualizar el calendario personal.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `app/lib/appointment-ics.ts` | Proyección mínima, validación de instantes/estado/ID, escape TEXT, UTF-8 folding y construcción de un VEVENT |
| `app/components/calendar/AppointmentDownload.tsx` | Acción explícita, Blob local, descarga dentro del modal, limpieza del recurso y mensajes de error/resultado |
| `app/components/dashboard/AgendaDay.tsx` | Integra solo en detalle personal, reutilizado en día/semana; owner no ofrece la acción |
| `app/lib/help.ts` | Instrucciones en el centro de ayuda, ahora nueve respuestas |
| `tests/appointment-ics.test.ts`, `vitest.frontend.config.mjs` | Trece casos nuevos de formato, privacidad, fechas, estado e integración |
| `package.json`, `package-lock.json` | `ical.js` 2.2.1 solo en desarrollo como lector independiente de pruebas, licencia MPL-2.0, sin dependencias propias. No se importa al producto ni se cambian versiones existentes |

Formato consultado en [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545). Se usan CRLF, escape de texto y líneas de hasta 75 octetos UTF-8 sin dividir caracteres. Lector de contraste: [ICAL.js](https://kewisch.github.io/ical.js/api/). La aplicación no envía archivos a validadores externos.

## Verificación

- **121/121 pruebas frontend**, 18 archivos. ICAL.js lee el archivo generado y verifica un solo evento, inicio/final exactos, 90 minutos, resumen y estado.
- Cruce de medianoche conserva instantes bajo TZ Costa Rica/Tokio/Los Ángeles.
- Nombres con acentos, emoji, comas, punto y coma, barras y saltos de línea no dañan UTF-8 ni inyectan invitados/eventos.
- Campos privados sintéticos deliberados no aparecen; no hay propiedades de contacto/ubicación/adjuntos/invitados, ni método o subcomponentes de alarma.
- Rechaza fechas inexistentes, instantes sin zona, finales ausentes/no posteriores, estado desconocido e ID sintético negativo.
- SSR comprueba acción solo en detalle personal, ausencia en owner y estado deshabilitado sin final.
- ESLint, TypeScript y build Webpack de producción correctos (39 páginas). Tras añadir la respuesta de ayuda se repitieron suite/lint/tipos; ese último cambio solo añade contenido.
- `npm audit --audit-level=high`: **0 vulnerabilidades**. Ninguna versión previa del lock cambió.
- `git diff --check` correcto. Índice previo de tres archivos/164 inserciones conservado.

### Navegador y límites

Chrome, Next local `localhost:3131`, base QA existente. La sesión había vencido: 401 muestra acceso requerido sin datos ni descarga. Se inició sesión con la cuenta sintética owner existente, sin crear cuentas o reservas.

Reserva personal QA 150 (14 diciembre, 13:00–13:30): detalle ofrece Descargar cita (.ics). Enter genera aviso de archivo preparado y el navegador registra el evento de descarga. El proveedor devuelve `path: null`: se verifica el evento, no la lectura del archivo guardado en disco. El contenido está validado por el lector independiente en pruebas.

Tab desde Descargar vuelve a Cerrar; Shift+Tab desde Cerrar alcanza Descargar y desplaza el panel para hacerlo visible. Escape restaura foco al disparador. En 320/390/768/1440 no hay scroll horizontal global; botón de 44 px y contenido desplazable dentro del diálogo. Override restaurado.

Reserva grupal personal QA 149 (cancelada, 90 minutos): nueva acción y aviso de conservación de estado presentes. Sus notas siguen visibles en el detalle autorizado, pero no forman parte de la proyección exportada.

No se importó a una agenda real de Apple/Google ni se modificó un calendario externo. Esa prueba manual queda pendiente para no crear eventos externos sin autorización. No se afirma validación con VoiceOver, aplicaciones móviles físicas o Preview.

Sin cambios de backend, API, base de datos, Jira o PR remoto. Sin commit, push, merge o despliegue. Servidor QA detenido al terminar.

## Borrador de trazabilidad — no publicado

Implementada descarga puntual .ics desde detalle personal con servicio/negocio/instantes/estado, proyección sin notas ni contactos, sin suscripción o sincronización. UI de ayuda actualizada. 121 pruebas frontend, lint, tipos, build y audit correctos; descarga por teclado observada en QA real y foco/responsive conservados. Pendientes importación manual en aplicación de calendario y revisión del lote en Preview después de push autorizado. Alcance aprobado en conversación, preparado para ampliar PR #8; sin atribuirlo al ticket de sincronización externa.

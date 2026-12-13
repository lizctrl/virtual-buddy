# VB-63 — Acceso a citas y horarios cortos en la línea de tiempo

Fecha: 2026-12-13. Base local `b6a1a61`; rama `codex/frontend-sprint-1`. Commit local autorizado por la propietaria; sin push.

## Ticket y alcance

Jira consultado en vivo: VB-63 (HU-044 — Navegar mediante una interfaz accesible), Lizbeth Montero, prioridad Alta, En curso. Dependencia VB-62 En curso; este incremento atiende el acceso por teclado/puntero y presentación móvil del calendario sin necesitar un cambio de backend. No acredita por sí solo VB-62, todos los criterios de VB-63 ni WCAG.

Se consultó también VB-71: la integración de métricas requiere coordinar contrato con backend (VB-156 Por hacer), por lo que no se implementó bajo la restricción de avanzar sin backend.

## Hallazgo reproducido

Tres citas sintéticas canceladas de uno/dos minutos, dos consecutivas y una superpuesta, producían tarjetas de 4 px de alto con `overflow:hidden`. Sus botones medían 36 px y quedaban recortados. Los tres nombres accesibles eran idénticos: mismo servicio, cliente y estado, sin fecha/hora.

El contrato permite duraciones cortas; agrandar permanentemente todos los eventos alteraría la representación temporal. La solución conserva altura y posición originales en reposo y revela temporalmente el contenido al recibir foco o puntero.

## Cambios

- `app/components/calendar/TimeGrid.tsx`: marca las tarjetas interactivas compartidas y aumenta el botón a 44×44 px. El nombre accesible añade fecha e intervalo horario de Costa Rica para distinguir eventos similares; conserva servicio, nombre relacionado y estado.
- `app/components/calendar/TimeSlotPicker.tsx`: usa la misma clase de revelación para horarios públicos. Mantiene radio, estado disabled, capacidad y callbacks existentes.
- `app/globals.css`: `.calendar-timeline-event` al recibir hover/focus-within eleva la tarjeta, muestra overflow y aplica mínimo de 52 px. El span directo del horario público toma altura natural para no recortar sus cupos; al perder interacción recupera la escala original. No afecta a la lista ni agranda en reposo las citas.
- `tests/calendar-components.test.ts`: caso nuevo que distingue citas consecutivas, comprueba fecha/hora en zonas Tokio y Honolulu y excluye nombres de cliente, correos y notas privadas de etiquetas/tarjetas personales cortas.

No se cambian reservas, contratos de API, duración, permisos ni proyección de grupos. Reutiliza el diálogo y las listas alternativas existentes.

## Validación automatizada

- 283/283 pruebas en 24 archivos, Node 24 y configuración temporal `/private/tmp/vb40-weekdays-vitest.mts`. Excluye los cuatro suites destructivos de backend. Incluye regresiones existentes de grupos únicos, horarios completos deshabilitados y geometría temporal.
- Build final `npm run build -- --webpack`: compilación, TypeScript y 39 páginas correctos. La primera ejecución detectó un id de negocio ausente en el nuevo fixture del test; se corrigió el fixture y se repitieron pruebas/build satisfactoriamente.
- Lint: cero errores, una advertencia preexistente en `commitlint.config.mjs`.
- `git diff --check`: correcto.

## Prueba local con APIs y base aislada

Servidor `localhost:3150`, base `vb12_1797030208839_ui_test`, owner QA 9001, negocio QA 9104 y servicio 9306. Fixtures insertados expresamente en PostgreSQL mediante helper temporal; no se presentan como reservas creadas por el flujo público. No se enviaron correos, reservas ni cancelaciones por API.

### Agenda y Mis citas

- Fixtures 9413/9414/9415, cancelados, 16 dic 2026: 09:00–09:01, 09:01–09:02 y 09:00–09:02, hora CR.
- Baseline medido antes de editar: tres tarjetas de 4 px con overflow hidden, botones de 36 px y etiquetas idénticas.
- Después: al enfocar, tarjeta de 52 px y botón de 44 px completo; etiquetas distintas. Tab a la siguiente restaura 4 px en las anteriores sin modificar top (756 y 757.4 px), preservando intervalos y carriles.
- Enter abre el detalle de la reserva real 9415 (dos minutos); Escape devuelve foco al mismo botón. Hover sin focus reveló la primera tarjeta; clic abrió el detalle 9413 de un minuto.
- A 320 px el diálogo midió 281 px, scrollWidth 279; Tab permaneció dentro y Escape cerró. Viewport restaurado.
- En Mis citas, nombres relacionados usan negocio en vez de cliente; detalle conserva solo datos propios y no muestra lista de participantes ni acciones owner. Vista Semana abre 9413 con Enter y Escape devuelve foco a su botón revelado.

### Horarios públicos

- Configuraciones GROUP sintéticas 14/15, slots 91/92, 17 dic 2026 15:00–15:01 y 15:01–15:02, capacidad 1. Fixture participante 9416 ocupa el primero. No es una prueba de concurrencia ni del motor de reservas.
- Página pública real `/services/9306`: la API no ofreció el primer turno ocupado en este escenario. El segundo se mostró libre, 1/1 cupos.
- Espacio en su radio seleccionó 15:01–15:02. Resumen correcto de un minuto y botón Confirmar cita habilitado; no se pulsó.
- A 320 px: tarjeta de 198 px de ancho, contenedor activo de 52 px. El texto de cupos inicialmente seguía recortado (spanHeight 50, scrollHeight 57); tras ajustar el span activo a altura natural, ambas medidas fueron 57 px y overflow visible. No se altera su intervalo en reposo.
- La protección de radios de grupos completos se acredita por el test existente, no por un radio lleno en este recorrido: ese turno no fue ofrecido por la API.

## Limpieza y límites

Helper temporal `/private/tmp/vb63-short-event-qa.cjs` exige localhost, base aislada, negocio/owner y servicio QA exactos. Desactivó las tres citas temporales, los dos slots y sus configuraciones; marcó participante QA 9416 cancelado/inactivo. Reservas previas 9406/9407/9409/9410/9411 continúan confirmadas/activas, 9412 cancelada/activa. Sin borrados físicos. Servidor detenido; pestañas temporales cerradas y viewport restaurado.

Pruebas de escritorio y viewport móvil 320 en IAB, teclado y puntero. No se usó VoiceOver, dispositivo táctil físico, otros navegadores ni zoom real; no certifica accesibilidad completa. La tarjeta revelada puede cubrir temporalmente citas vecinas: Tab permite pasar entre ellas y las vistas Lista conservan su alternativa sin superposición.

Commit local autorizado el 2026-12-13; sin push, merge, actualización de Jira, cambios remotos ni despliegue. PR #11 permanece en su versión publicada. Índice ajeno intacto, SHA-256 `de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952`.

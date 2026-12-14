# VB-23 — Recuperación del recorrido de reserva

> Corrección de trazabilidad aprobada el 2026-12-14 tras la revisión de German: la implementación y las pruebas de recuperación del commit `a4eaa13` corresponden a **VB-23**. VB-94 conserva únicamente el recorrido y la evidencia QA. El nombre histórico de este archivo y el mensaje del commit publicado se conservan para no romper enlaces ni reescribir historia.

## Selección y plan

Jira consultado el 2026-12-11: VB-94 (QA-006), Por hacer, Lizbeth, P0. Cubre explorar, autenticación contextual, reservar y consultar citas propias. Sus dependencias VB-52, VB-21 y VB-54 figuran Listo. Esta entrega revisa y mejora la parte de reserva/recuperación, sin declarar completo el end-to-end de release. Publicación de negocios VB-113 continúa fuera: el backend actual solo permite PATCH de ubicación, no el contrato completo de publicación.

Plan ejecutado: revisar el estado real de la reserva, ofrecer actualización con la lectura existente, distinguir errores permanentes/temporales, proteger actualización y confirmación, ejecutar pruebas y verificar límites en navegador. Base dfb0e9d, misma rama codex/frontend-sprint-1. Sin commit, push, cambios al PR #11, Jira, merge o despliegue.

## Brechas y solución

Antes, Actualizar horarios solo aparecía al recibir cero turnos. Con turnos visibles, no había una acción directa para recuperar disponibilidad reciente. Cualquier fallo del GET ofrecía Reintentar, incluso404, y el mensaje no diferenciaba claramente un servicio no disponible de una lectura temporalmente fallida.

Ahora Actualizar horarios aparece junto a las acciones del servicio mientras no hay confirmación. Reutiliza el mismo GET de slots, elimina la selección anterior para exigir una nueva elección, conserva el día elegido y la nota en memoria de esta página y enfoca el título tras recuperar los datos. La ayuda explica esta consecuencia. No guarda la nota en URL, almacenamiento ni autenticación; recargar el navegador o salir de la página sigue perdiendo el borrador.

Un guard síncrono evita actualizaciones repetidas o simultáneas con POST. La confirmación también comprueba el guard de lectura; finalmente libera el estado de envío. Mientras confirma, Actualizar horarios está deshabilitado. Tras una confirmación correcta se retira esa acción junto al formulario. No hay polling ni reintento automático de POST.

BookingAvailabilityFeedback es una presentación contextual que reutiliza RequestFeedback para alerta, foco y botón.404muestra Este servicio no está disponible;400/401/403/404/422no ofrecen reintentar como si pudiera reparar la solicitud o permisos, y orientan a Explorar. Los fallos de red/408/429/5xx permiten un reintento manual de lectura. Una respuesta correcta sin turnos conserva su mensaje de disponibilidad vacía y la acción de actualizar; un error no se transforma en calendario vacío.

El409de reserva mantiene la lectura actualizada automática existente. Si esa lectura falla, se conserva status+mensaje para mostrar la recuperación correcta. Reintentar hace GET y no repite la reserva rechazada. El backend sigue revalidando timestamp/slot/cupo y confirmando. Se conserva el horizonte actual; elegir un horario sigue sin retener cupo. Los permisos, API, esquema y dependencias permanecen iguales.

## Archivos

- app/(app)/services/[id]/page.tsx: acción de actualización, guards, finally y error de lectura con status.
- app/components/calendar/BookingAvailabilityFeedback.tsx: presentación contextual con RequestFeedback existente.
- tests/public-recovery.test.ts: diez casos de errores permanentes/temporales, sin falso vacío ni formulario de reserva.
- AGENTS.md / MEMORY.md: notas de continuidad local.

## Verificación de esta entrega

| Caso | Resultado observado |
| --- | --- |
| Actualizar con turno y nota elegidos | Se oculta el formulario durante la lectura; después la nota conserva el texto, ningún radio seleccionado, Confirmar deshabilitado y título enfocado |
| Doble clic en Actualizar con respuesta retenida | Solo un GET adicional al inicial, ningún POST |
| POST409seguido de GET503 | Un POST y una lectura de actualización; alerta de lectura enfocada, Reintentar disponible; sin formulario ni vacío falso |
| Reintentar tras409/503 | Solo GET, nota conservada, ninguna selección vieja, un solo POST total hasta elegir otro turno |
| Confirmación demorada y doble clic | Un único POST adicional; formulario aria-busy, Actualizar y Confirmando deshabilitados |
| Confirmación correcta | Cita confirmada enfocada con hora de Costa Rica y enlace Mis citas; Actualizar y formulario retirados |
| Correo sin configurar | Mensaje existente informa que la reserva está guardada y el envío no configurado; no promete entrega |
| GET404 | Título de servicio no disponible, alerta enfocada, cero formularios y sin Reintentar; una lectura |
| GET403 | Alerta de permisos, sin calendario ni Reintentar; una lectura |
| GET429/503 | Mensajes españoles y Reintentar manual; una lectura, sin bucle automático |
| GET200sin turnos | Mensaje de cero horarios y una única acción Actualizar; se puede recuperar una respuesta con turnos |
| POST401 | Sin confirmación ficticia; nota conservada y enlace /login?next=/services/22; una petición POST |
| Responsive | Reserva con mensaje401 revisada a320/390/768/1440px, sin desbordamiento horizontal |

Banco local /private/tmp/vb94-booking-recovery, localhost:3139. ServiceDetailPage, calendarios y cliente API reales; horarios, respuestas y confirmaciones ficticios. POST y GET interceptados: no se creó ninguna reserva real ni se enviaron correos. El banco usa adaptadores de navegación/link e imagen para compatibilidad con Vite; no se cambió Next ni PublicShare para resolver el error inicial del banco de imágenes. No se accionó compartir/WhatsApp.

Se utilizaron interacciones de teclado para seleccionar radios; una selección por click y una acción demasiado rápida antes del foco programado requirieron inspeccionar el estado y continuar por teclado. No se alteró el código de producto para encubrir esas limitaciones de automatización. Se detuvo el banco, cerraron pestañas y restauró viewport.

## Pruebas y pendientes

- npx vitest run --config vitest.frontend.config.mjs:22archivos,239/239pruebas correctas; diez nuevas.
- npm run lint:cero errores, una advertencia preexistente en commitlint.config.mjs.
- npm run build -- --webpack:compilación y TypeScript correctos,39páginas estáticas.
- git diff --check:correcto; índice ajeno conservado byte a byte.

No VoiceOver, suite destructiva de base de datos, certificación WCAG, prueba de concurrencia de servidor ni validación real de aislamiento owner-cliente. La evidencia es frontend con transporte simulado, no reemplaza el recorrido integrado con una cuenta real autorizada, revisión humana ni gates de release. VB-94 sigue Por hacer; no se actualizó Jira. Los cinco commits locales anteriores siguen sin publicarse y el PR #11 permanece intacto.

## Commit autorizado

El 2026-12-11 la propietaria autorizó un commit local de esta entrega en la misma rama, sin push mientras German revisa el PR #11. Incluye la página de reserva, BookingAvailabilityFeedback, las regresiones de public-recovery y este informe. No hubo cambios funcionales posteriores a las pruebas documentadas; los archivos ajenos y su índice se conservan.

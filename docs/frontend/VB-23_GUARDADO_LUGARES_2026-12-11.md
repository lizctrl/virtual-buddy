# VB-23 — Guardado seguro del editor de lugares

## Selección y alcance

Jira consultado el 2026-12-11: VB-23 (HU-043), Por hacer, Lizbeth, P1. Abarca carga, vacío, error y confirmación en recorridos críticos, con recuperación y protección frente a envíos repetidos. VB-17 está Listo; VB-18 conserva validación operativa pendiente y no se declara resuelto desde frontend. Se revisaron también VB-94/VB-93 para localizar brechas; no se certifican sus recorridos completos.

Plan: reproducir el envío equivocado del editor anidado, corregir el control existente sin crear formularios anidados, validar borrador y guardado, comprobar teclado/errores/foco y móvil, documentar límites. Base local afe3bb7, misma rama codex/frontend-sprint-1. Sin commit, push, cambios al PR #11, Jira, merge o despliegue.

## Fallo reproducido antes de editar

Banco con WeeklyEditor real, un horario de lunes09–17, servicio y lugar válidos. Se abrió + Agregar lugar, se escribió Nuevo lugar QA y se pulsó Enter en Nombre. Se observó un PUT /api/v1/business-schedule/weekly?businessId=1 con venueId1 y el horario semanal, sin crear el lugar. El callback del horario se ejecutó y el nombre del lugar quedó todavía en el editor. La petición era simulada: no se modificó una agenda real.

Causa: VenueEditor era un fieldset dentro de un form ajeno; Enter en un input provocaba el envío implícito del formulario contenedor.

## Solución

- El editor conserva su fieldset y botones type=button. Enter en un input propio guarda el lugar y detiene el envío del formulario contenedor. Los saltos de línea del textarea y la activación nativa de botones siguen funcionando; no se intercepta composición IME.
- venueDraftError comprueba nombre requerido1–100 y dirección/información opcionales hasta500caracteres, tras trim, conforme al contrato ya implementado. El servidor sigue siendo la autoridad para permisos, reservas y conflictos.
- El error local se asocia solo al campo que falla. Un error HTTP503/409 no marca falsamente el nombre como inválido. La alerta recibe foco incluso al repetir un error.
- Un guard ref síncrono evita envíos repetidos. El editor anuncia aria-busy, deshabilita sus campos/botones mientras espera y usa finally para liberar el guard. Mantiene el borrador ante fallo; solo llama onSave tras una respuesta correcta.
- Al abrir se enfoca Nombre. En VenuePicker, Cerrar vuelve a + Agregar lugar y guardar correctamente vuelve al selector, con el lugar devuelto por la API seleccionado.
- Ayuda visible aclara que los datos pueden mostrarse a clientes y que no deben contener contraseñas/enlaces privados. No añade modalidad virtual ni campos privados.

Contratos intactos: POST/PUT /api/v1/business-schedule/venues?businessId=… con name/address/information/state y id al editar. No se cambia backend, base de datos, reglas de reservas, permisos, dependencias o contratos API. No hay reintento automático de escrituras ni garantías nuevas de idempotencia de servidor.

## Archivos

- app/components/dashboard/schedule-controls.tsx: VenueEditor y retorno de foco en VenuePicker.
- app/components/dashboard/venue-form.ts: validación de borrador con límites existentes.
- tests/client-feedback.test.ts: tres regresiones de validación, estructura sin form anidado y conservación del lugar existente.
- AGENTS.md / MEMORY.md: continuidad local.

## Criterios de esta entrega y evidencia

| Caso | Resultado observado |
| --- | --- |
| Enter en nombre de un lugar nuevo | Solo POST a venues; no PUT al horario semanal |
| Nombre de espacios | Alerta enfocada, nombre aria-invalid y asociado al error; cero peticiones |
| Enter en textarea | Inserta salto de línea; cero peticiones |
|503al crear | POST correcto, borrador conservado, callback del horario0, sin campo marcado inválido, alerta enfocada |
| Doble clic con respuesta retenida | Una petición adicional, guardado ocupado, Guardando/Cerrar deshabilitados; al liberar selecciona el nuevo lugar y enfoca selector |
| Cerrar editor nuevo | No petición adicional; foco vuelve al botón + Agregar lugar |
| Guardar horario explícitamente | Sigue enviando un PUT weekly con el nuevo venueId2; callback del horario1 |
|409al editar/desactivar lugar | PUT venues con id1,statefalse; alerta de reservas vigentes enfocada, nombre/dirección/información y estado del borrador conservados; no callback de éxito |
| Reintento explícito tras409 con respuesta correcta | Solo otro PUT venues, callback de éxito tras200; guard libre y sin aria-invalid ficticio |
| Móvil/escritorio | Editor abierto a320/390/768/1440px sin desbordamiento horizontal; Tab y foco visible comprobados a320px |

Banco explícitamente simulado: /private/tmp/vb23-venue-editor, localhost:3138. Componentes WeeklyEditor/VenueEditor/VenuePicker y cliente API reales, datos y respuestas ficticios; todos los POST/PUT interceptados, sin acceso a PostgreSQL. Se registró el fallo antes del cambio y se repitieron las interacciones tras corregir. El banco no demuestra que una reserva real impida un cambio: comprueba la reacción frontend al409del contrato. Se detuvo el servidor, cerraron pestañas y restauró viewport al finalizar.

## Validación y pendientes

- npx vitest run --config vitest.frontend.config.mjs:22archivos,229/229pruebas correctas; tres nuevas.
- npm run lint:cero errores, una advertencia preexistente en commitlint.config.mjs.
- npm run build -- --webpack:compilación y TypeScript correctos,39páginas estáticas generadas.
- git diff --check:correcto; índice previo ajeno conservado byte a byte.

Sin VoiceOver, suite destructiva de base de datos, verificación de permisos contra API real o certificación WCAG. El retorno de foco comprobado de guardar/cerrar corresponde a VenuePicker dentro del horario; no se afirma auditar todos los puntos de montaje del editor. Pendientes revisión humana e integración con entorno autorizado antes de dar por cumplidos todos los criterios de VB-23. Los commits locales previos siguen sin publicarse; PR #11 intacto.

## Commit autorizado

El 2026-12-11 la propietaria autorizó un commit local de esta entrega en la misma rama, sin push mientras German revisa el PR #11. Incluye schedule-controls, venue-form, las regresiones de client-feedback y este informe. No hubo cambios funcionales posteriores a las pruebas documentadas; los archivos ajenos y su índice se conservan.

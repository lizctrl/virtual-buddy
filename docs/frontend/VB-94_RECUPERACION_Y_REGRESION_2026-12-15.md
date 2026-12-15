# VB-94 — Recuperación del recorrido de reserva

## Alcance consultado

Jira leído el 2026-12-15: https://lizmonram.atlassian.net/browse/VB-94, QA-006, prioridad Highest, Por hacer, Lizbeth Montero. Dependencias VB-52, VB-21 y VB-54 figuran Listo. El criterio exige explorar, acceso contextual, reservar y consultar citas propias, preservando el aislamiento owner/cliente. Este avance cubre la interacción de reserva y recuperación; no declara completado todo el ticket ni sustituye sus pruebas con backend real.

VB-117 se evaluó como alternativa: sigue bloqueado por VB-116 (contrato backend de edición de servicios). No se modificó su alcance ni se implementó un contrato supuesto.

Base local y publicada: `a687d3320d198faa78704a4ee1d3a25739a68158`, rama `codex/frontend-sprint-1`. Trabajo sin commit ni push; PR #15 intacto.

## Hallazgos y cambios

1. El clic sobre el texto visible del horario sí selecciona la reserva en la página local con CSS real. El intento automatizado sobre el input oculto durante el smoke anterior no demuestra un fallo de producto. No se modificó TimeSlotPicker ni se inventó una incidencia.
2. Reproducción automatizada antes del arreglo: la prueba de reintento con un frame anterior al render falla; el foco termina en body en vez del título del servicio. La página intentaba enfocar desde el callback de la petición, después de setOptions y antes del render.
3. `app/(app)/services/[id]/page.tsx` ahora aplica el foco desde un efecto cuando termina la carga y las opciones están renderizadas. Conserva el flujo, contratos, notas y selección explícita de horario.
4. La suite completa expuso una regresión independiente en las confirmaciones de eliminación del owner: el frame pendiente de su encabezado podía ejecutarse después del foco del error. `AvailabilityPlanner.tsx` y `BusinessAvailability.tsx` enfocan ahora el encabezado con un efecto dependiente de la confirmación abierta. El foco del error permanece como prioridad al responder la API. Corrección local de seguimiento VB-40/VB-63, sin actualizar PR #15.

## Pruebas automatizadas

`tests/frontend-client-booking.test.ts`: siete casos sobre la página y calendario reales, con transporte y params de Next simulados.

- Doble envío durante petición pendiente: un único POST con serviceId, slotId, fecha, lugar y nota originales; controles deshabilitados. Confirmación independiente del fallo de correo y enlace a Mis citas.
- Sesión vencida 401: nota conservada, foco del error y retorno al servicio mediante login; no inventa confirmación.
- Conflicto 409: invalida selección anterior, actualiza horarios y conserva nota; elegir otro horario no reserva automáticamente.
- Actualización retenida: no permite reservar información antigua; nota conservada y selección nueva obligatoria.
- Conflicto cuya recarga falla con 503: reintento deliberado, sin POST automático ni pérdida de nota.
- Servicio 404: distingue indisponibilidad de calendario vacío; ofrece explorar, sin reintento inapropiado.
- Recuperación de carga: foco posterior al render incluso con frame adelantado.

`tests/frontend-confirmations.test.ts` y `tests/frontend-legacy-opening-removal.test.ts`: dos regresiones nuevas retienen los frames, verifican foco inicial del encabezado y comprueban que ejecutar cualquier frame restante no roba foco al error.

Resultado final: **392/392 pruebas frontend, 37 archivos**, Node 24.23.0, `vitest.frontend.config.mts`. Estas pruebas no conectan a base de datos. Build Webpack y TypeScript correctos, 39 páginas. ESLint de los seis archivos de implementación/pruebas modificados sin errores ni advertencias; `git diff --check` correcto.

## Navegador local

Banco temporal existente en `/private/tmp/vb94-booking-recovery`, localhost:3139. Página ServiceDetailPage, calendario, cliente API y CSS reales; respuestas sintéticas mediante fetch de la fixture, rotulada explícitamente como simulación. No se modificó código de backend, datos, cuentas ni horarios reales.

- Clic en texto 09:00–09:30 en vista Día: input marcado y resumen con servicio/negocio/fecha correctos.
- Lectura 503 y Reintentar exitoso: foco observado en el h1 del servicio.
- Nota sintética; reserva responde 409 y recarga 503: feedback de error sin botón de confirmar datos antiguos.
- Reintentar con horarios nuevos: nota conservada, elección anterior vacía y confirmación deshabilitada.
- Selección 10:00; doble clic con petición retenida: controles deshabilitados. Registro muestra solo un POST para ese intento; el anterior corresponde al conflicto deliberado.
- Liberar petición: confirmación sintética #88 con correo no configurado y enlace a Mis citas. No acredita reserva persistida ni entrega de correo.

Servidor detenido y pestaña temporal cerrada. Sin VoiceOver.

## Pendientes y borrador para Jira (no publicado)

Avance local de QA-006: recuperación de reserva y regresiones de foco con evidencia anterior. Pendientes el recorrido completo con autenticación/registro, persistencia y consulta de citas propias con API/base reales, Preview de este nuevo código y revisión humana. No mover el ticket a Listo por estos resultados.

Al compartir, separar el commit de VB-94 del seguimiento VB-40/VB-63. No hacer push mientras German revisa PR #15. Documentos e indexado ajenos se conservan fuera de esta entrega.

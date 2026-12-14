# VB-40 — Revisar las fechas configuradas del mes en Lista

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, base `9e2169d`.

## Ticket y alcance

Se consultó Jira VB-40: responsable Lizbeth Montero, estado Por hacer, prioridad P1; dependencia VB-39 Listo. El alcance aprobado pide configurar y verificar aperturas por fecha, su precedencia sobre horario habitual y la protección de reservas existentes. Las subtareas frontend nuevas consultadas siguen vinculadas a dependencias backend Por hacer. Este incremento usa el contrato disponible y no declara terminado el ticket.

El calendario de disponibilidad ya permitía seleccionar un día y gestionar sus horarios. En móvil, para revisar qué fechas estaban configuradas había que recorrer las casillas y abrir días individualmente. Se incorpora una alternativa mensual en lista sin cambiar los editores ni calcular disponibilidad pública en frontend.

## Implementación

Único archivo de aplicación: `app/components/dashboard/AvailabilityPlanner.tsx`.

- Selector Mes/Lista, inicialmente Mes. Conserva mes y fecha elegidos al alternar.
- Lista ordenada de las fechas del mes con horarios habituales, configuraciones individuales/grupales, horarios heredados por servicio o bloqueos. Excluye fechas adyacentes de la cuadrícula que pertenecen a otro mes.
- Reutiliza `itemsFor`, con la misma precedencia y reglas de lugares activos del calendario actual. No duplica el motor de reservas ni los formularios.
- Resumen por fecha con tipos y cantidades de configuración. Una sesión grupal sigue siendo una configuración aunque tenga varios participantes.
- Las filas abren el mismo detalle diario, con acciones y restricciones existentes. Enter/Espacio llevan el foco al título del día. Volver a las fechas configuradas enfoca la fila seleccionada; si no existe, enfoca el título de la lista.
- Mes anterior/siguiente y Hoy reutilizan navegación y consultas existentes. El selector de vista y la selección de una fecha del mismo mes no forman parte de las dependencias de las consultas.
- El contador y el estado vacío se muestran solo tras cargar datos y servicios correctamente. No anuncia cero durante carga/error. Se explicita que configuración no equivale a horarios libres para reservar.
- Sin endpoints, dependencias, modelos, permisos o contratos nuevos; sin almacenamiento persistente de la vista.

## Verificación

- Node 24.23.0: **272/272 pruebas frontend**, 23 archivos. No se añadieron tests estáticos que repitan el nuevo markup: la navegación/foco se comprobó en navegador real.
- Build Webpack y TypeScript correctos, **39 páginas estáticas**. ESLint: cero errores y una advertencia previa en `commitlint.config.mjs`. `git diff --check` limpio.
- Servidor temporal `localhost:3150`, exclusivamente base local aislada `vb12_1797030208839_ui_test`; sesión de owner sintético existente. Resend deshabilitado por el iniciador QA. La primera ejecución del servidor fue bloqueada por sandbox; la ejecución autorizada arrancó correctamente. Servidor detenido al terminar.
- Negocio QA 9103, diciembre de 2026: ocho fechas en lista, ordenadas: 20/21 bloqueadas; 22 grupal; 23/24/28/29/30 individuales. La fecha de enero visible en la cuadrícula no aparece como diciembre.
- Enter sobre 22 de diciembre abrió el detalle y enfocó `schedule-day`. El grupo mostró **3/3 participantes, cero cupos**, con Editar/Eliminar deshabilitados y Duplicar disponible. No hubo una fila por participante.
- Espacio en Volver devolvió el foco a la fila del 22 con `aria-pressed=true`.
- El 23 mostró intervalos 23:00–23:30 y 23:30–00:00. Editar abrió el editor existente con servicio/lugar/fecha/horario correctos. Cancelar preservó la vista Lista y usó el fallback existente al título de disponibilidad porque el botón de origen se había desmontado. No se guardó nada.
- El 20 mostró el bloqueo diario 00:00–24:00.
- Enero de 2027 mostró una sola fecha, 1 de enero, sin arrastrar filas de diciembre. Febrero mostró cero fechas con el mensaje vacío. Volver en ese mes enfocó el título de la lista.
- Hoy volvió a diciembre; elegir el 22 y pasar a Mes conservó la fecha seleccionada y el detalle del mismo grupo.
- Acme Studio 9101: 25 fechas configuradas, incluidos horarios habituales y heredados por servicio; no aparecieron las filas del negocio QA anterior.
- Anchos 320/390/768/1440: documento sin desbordamiento horizontal global; revisión visual móvil a 320 px. Sin errores de consola observados.
- Los registros del servidor contienen lecturas y el inicio de sesión QA; ninguna mutación de horarios o reservas durante este ensayo. No se añadieron fixtures ni se modificaron datos comerciales, `.env`, base de desarrollo o Neon.

## Límites y entrega

No se ensayó un fallo de red/API en esta sesión ni la precedencia de una nueva configuración de reemplazo: se conserva el cálculo existente. No se repitió una escritura ni la suite backend destructiva. Sin VoiceOver por preferencia de la propietaria; no se certifica WCAG integral, dispositivos físicos o Preview.

Commit local autorizado posteriormente por la propietaria en la misma rama, limitado a AvailabilityPlanner y este informe. Sin push mientras German revisa el PR #11, que conserva su contenido publicado. Jira no se modifica. Sin merge, despliegue o cambios de backend. Índice y documentación ajenos preservados.

## Borrador Jira no publicado

Se añadió Mes/Lista en Disponibilidad para revisar las fechas configuradas del mes y abrir su detalle existente. Reutiliza consultas, reglas y acciones actuales; distingue configuración de cupos libres. QA real con horarios individuales, grupo 3/3 y bloqueos; mes vacío y salto de año; foco de ida/vuelta y cuatro tamaños. 272/272 pruebas frontend, build/tipos correctos, lint sin errores. Pendientes revisión humana y Preview; sin nuevo PR ni push de esta entrega. No cerrar automáticamente VB-40.

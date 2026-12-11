# VB-40 — Cierre a medianoche en disponibilidad por fechas

## Selección y alcance

Jira consultado el 2026-12-11: VB-40 (HU-016, disponibilidad por fechas específicas), Por hacer, Lizbeth, P1. Su dependencia funcional VB-39 está Listo. Esta entrega corrige una brecha frontend del editor existente; no certifica todos los criterios del ticket ni cambia su estado.

Rama codex/frontend-sprint-1, base local e8ca3e3. El commit local anterior de VB-23 se conserva. Sin commit, push, cambios de PR, merge, despliegue o escrituras Jira en esta tarea; el PR #11 permanece intacto para revisión de German.

## Problema y solución

El contrato existente admite INTERVALS con end="24:00", pero el input nativo type=time no representa esa hora. Al editar una configuración que cierra a medianoche, el navegador dejaba el control vacío y podía impedir enviar el formulario requerido. TimePicker también conservaba el tramo de seis horas inicial después de cambios manuales o externos; un valor inicial 24:00 podía generar botones de horas fuera de rango.

Ahora el cierre por fechas ofrece **24:00 · Fin del día**. Al seleccionarlo, el valor exacto se muestra en un campo de texto de solo lectura, con ayuda asociada; se deshabilitan los minutos para impedir 24:15. Elegir una hora normal restaura el input de hora editable. Los botones y el tramo se sincronizan con cambios del valor controlado, sin impedir explorar otro tramo. Los selectores se distribuyen en filas separadas cuando falta ancho para mantener controles legibles en móvil.

La opción está habilitada únicamente en el final de los intervalos de DatedEditor. No se habilita en inicios, horas exactas, grupos o horarios semanales. No cambia la validación ni la arquitectura del backend, el motor de reservas, esquema, dependencias o contrato HTTP.

## Archivos

- app/components/calendar/TimePicker.tsx: cierre opcional, sincronización del tramo, ayuda y distribución adaptable.
- app/components/dashboard/schedule-controls.tsx: HoursFields pasa la opción solo al campo Hasta.
- app/components/dashboard/schedule-editors.tsx: DatedEditor habilita el cierre solo en INTERVALS.
- tests/dated-schedule-form.test.ts: cuatro regresiones para representación y ayuda, alcance, contrato y límites de medianoche.
- AGENTS.md y MEMORY.md: notas de continuidad de la tarea.

## Criterios de aceptación de esta entrega

| Criterio | Evidencia |
| --- | --- |
| Editar y enviar un cierre 24:00 sin que el input nativo lo vacíe | Formulario real DatedEditor en navegador: campos válidos, PUT simulado conserva hours:[{start:"23:00",end:"24:00"}] |
| No producir horas 25–29 ni 24:15 | SSR sin 25:00; cuatro botones de minutos deshabilitados en medianoche; scheduleInput rechaza 24:15 |
| Usar el contrato actual, en hora de Costa Rica | scheduleInput acepta el payload; generateSlots genera dos turnos de 30 min; último fin 2026-12-08T06:00:00Z para fecha 2026-12-07 |
| Mantener restricciones de inicio y semanal | scheduleInput rechaza inicio24:00; weeklyHoursError rechaza cierre24:00; HoursFields no ofrece la opción sin opt-in ni en exact |
| Sincronizar cambios externos y manuales | Navegador: carga externa18:45 selecciona18–23; edición nativa12:30 + ArrowUp muestra13:30 y selecciona12–17,13:30,:30 |
| Permitir salir y volver a medianoche por teclado | Enter sobre23:00 restaura el input time y minutos; Enter sobre24:00 vuelve al cierre, envío simulado correcto |
| Mantener legibilidad móvil | Revisado a320,390,768,1440px, sin desbordamiento horizontal; a320 selectores apilados, campos sin overflow y foco visible por Tab |

## Verificación

- npx vitest run --config vitest.frontend.config.mjs: 22 archivos, 215/215 pruebas correctas (cuatro nuevas).
- npm run lint: cero errores; una advertencia preexistente de exportación anónima en commitlint.config.mjs.
- npm run build -- --webpack: compilación y TypeScript correctos; 39 páginas estáticas generadas. Repetido tras el ajuste móvil para verificar el CSS final.
- git diff --check: correcto.
- Banco local /private/tmp/vb40-midnight, localhost:3135: componentes y cliente API reales, datos y transporte HTTP simulados explícitamente. Dos envíos observados, ambos con end24:00; no se escribió en base de datos ni se accedió a Preview. Se cerró el banco al finalizar y se restableció el tamaño del navegador.

No se usó VoiceOver. Las pruebas SSR acreditan HTML/contrato, las interacciones descritas se probaron en navegador. No equivalen a integración real con PostgreSQL, prueba de concurrencia, permisos o verificación de todos los conflictos de agenda. La API continúa siendo la autoridad para reservas y conflictos. La suite destructiva de base de datos no se ejecutó para este cambio frontend. VB-40 permanece pendiente de revisión humana y de sus demás criterios antes de proponer Listo.

## Commit autorizado

El 2026-12-11 la propietaria autorizó guardar esta entrega en un commit local de la misma rama, sin push mientras German revisa el PR #11. El commit incluye los tres componentes, la prueba y este informe; se conserva el índice previo de documentación ajena. Los resultados anteriores siguen vigentes, sin modificaciones funcionales posteriores.

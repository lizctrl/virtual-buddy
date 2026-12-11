# Búsqueda y filtros de Mis citas — 2026-12-11

## Alcance autorizado

Ampliación funcional solicitada para el siguiente conjunto de cambios del PR #8, en `codex/frontend-sprint-1`, sin push. No se asigna una clave de Jira ni se modifica su estado: esta mejora fue seleccionada dentro del alcance conversacional aprobado. No depende de endpoints nuevos ni modifica contratos o permisos.

## Implementación y criterios

- Buscar por nombre de servicio y negocio, combinando palabras e ignorando mayúsculas y acentos. No busca notas, contactos ni identidad del cliente.
- Combinar la búsqueda con todos los estados, confirmadas, pendientes, canceladas o rechazadas. El valor inicial conserva todas las citas.
- Filtrar los datos autorizados que ya carga el calendario personal; conservar la paginación y el alcance `mine=true`. Sin consultas adicionales por pulsación, almacenamiento ni búsqueda global del servidor.
- Mantener filtros al cambiar de fecha o entre Día/Semana/Mes. El contador corresponde a las fechas visibles en Costa Rica, incluidos los días adyacentes de la cuadrícula mensual.
- Limpiar devuelve el foco al buscador. Próxima cita/Cita anterior conservan su búsqueda global existente y limpian los filtros solamente cuando encuentran una cita, para mostrarla.
- Durante carga o error no anunciar cero resultados. Día y semana distinguen una agenda vacía de un resultado filtrado vacío.
- Calendario del negocio sin controles o filtrado nuevos. Reutiliza Input, Select, AppointmentCalendar, AgendaDay y WeekView.

## Archivos

- `app/components/dashboard/personal-appointment-filter.ts`: proyección local por nombres, estado y período.
- `app/components/dashboard/PersonalCalendarFilters.tsx`: controles etiquetados, explicación del alcance y resultados.
- `app/components/dashboard/AppointmentCalendar.tsx`: integración exclusiva al modo personal y navegación.
- `app/components/dashboard/AgendaDay.tsx`, `app/components/calendar/WeekView.tsx`: mensaje vacío opcional para filtros activos.
- `tests/personal-calendar-filters.test.ts`, `vitest.frontend.config.mjs`: regresiones sin base de datos.
- `AGENTS.md`, `MEMORY.md`: continuidad de trabajo.

## Evidencia

- Pruebas automatizadas: nombres con acentos/mayúsculas/palabras combinadas, estados, exclusión de campos privados, metadatos ausentes, límites de día en Costa Rica, carga sin conteo falso, alcance personal y mensajes vacíos.
- Chrome real con sesión QA existente, base aislada local `vb_fe_vb19_20261201_1796144156713_test`: mes inicial 5/5; `CONSULTA integral` + Canceladas → 1/5; seleccionar 16 de diciembre → 1/1, filtros conservados. Búsqueda inexistente → 0/1; limpiar mediante Enter retorna foco al input.
- Próxima cita con búsqueda sin coincidencias abre 14 de diciembre, limpia búsqueda/estado y muestra reserva confirmada. Semana del 14–20: búsqueda `segunda sede` → 2/4, sin confundir reservas de otros negocios.
- Mensajes corregidos de día y semana comprobados tras recarga. El filtro se reinicia al recargar la página por diseño; no se persiste.
- Anchos 320/390/768/1440: sin desbordamiento horizontal de página; input, selector y botón de 44 px. Override restaurado. No VoiceOver ni mutaciones de reservas o cuentas.
- ESLint y TypeScript correctos; `next build --webpack` correcto (39 páginas). Suite final: 130/130 pruebas de frontend en 19 archivos, incluidas 9 regresiones nuevas. Un fixture inicial de semana vacía se corrigió para representar los siete días que exige el componente; la suite final está en verde.

## Límites y pendientes

- Filtros locales al período cargado, no búsqueda en todo el historial. La interfaz lo explica; usar navegación de fecha o Próxima cita/Cita anterior para otros períodos.
- En la recarga Chrome registró un aviso de hidratación por el atributo ajeno `cz-shortcut-listen` en `body`. No se amplió suppressHydrationWarning ni se ocultó el aviso. Requiere contrastar en navegador sin extensiones; no atribuirlo a los filtros sin esa verificación.
- Preview, aprobación de German y revisión con lector de pantalla no realizadas. No se ejecutó la suite destructiva de integración.
- Sin nuevas dependencias, cambios backend, commit, push, actualización remota del PR, Jira, merge o despliegue.

# Estándares obligatorios de frontend — Virtual Buddy

Decisión de producto aprobada por la propietaria el 2026-12-01. Aplica al frontend existente y futuro. Jira conserva los criterios de cada entrega; este documento establece las reglas transversales y no declara todos los tickets terminados.

## Layout y navegación

Las rutas internas comparten `app/(app)/layout.tsx` y una única instancia de `AppLayout`. El grupo no cambia URLs. Incluye Panel, Explorar, negocios, servicios/reserva, Mis citas, notificaciones y perfil. Las páginas no montan su propio sidebar. El layout raíz, APIs, proxy y comprobaciones de autorización del servidor permanecen independientes.

En escritorio, sidebar visible con altura de viewport y desplazamiento propio si hace falta; el contenido principal tiene scroll independiente y `min-w-0`. Tablet utiliza ancho compacto. Móvil utiliza un menú desplegable con las mismas opciones de la sesión; no reduce el ancho del calendario con una columna lateral permanente. El menú se cierra al elegir destino. Marcar la sección activa con texto/estilo y `aria-current`, incluidos detalles de negocios y servicios bajo Explorar.

Decisión explícita de la propietaria del 2026-12-14: en escritorio, el menú lateral y la barra superior deben permanecer visibles al hacer scroll y cambiar de ruta interna. La barra superior pertenece al layout compartido y queda fuera del área desplazable de main; muestra la sección y accesos de cuenta según la sesión. No repetir el menú completo ni añadir otra comprobación de sesión. En móvil se conserva la navegación adaptable existente.

La navegación anónima muestra Explorar e inicio de sesión. Una misma cuenta puede gestionar negocios y reservar: no inventar roles excluyentes ni ocultar Panel a un cliente que puede crear un negocio. Los controles administrativos siguen sujetos a las APIs existentes. El selector de negocio sigue en Panel, donde tiene contexto; no crear un selector global que altere el negocio de una página pública.

Perfil se mantiene accesible desde el menú y el nombre de cuenta. Tras un guardado real del perfil, sincronizar su nombre con `useAppAccount`; nunca simular un guardado. Conservar salto al contenido y foco del contenido al cambiar de ruta. Marketing `/`, login y registro quedan fuera de este shell y se evalúan por separado.

## Calendarios y selección

Usar una experiencia inspirada en Apple Calendar: periodos claros, Hoy, anterior/siguiente, selección directa y bloques con duración proporcional. Mantener la identidad de Virtual Buddy; no copiar recursos de Apple. Día, semana y mes comparten datos autorizados, selección y componentes; añadir año solo si aporta valor. Cambiar de vista conserva la fecha. Semana usa días en columnas y horas en filas; día usa línea de tiempo vertical. La semana puede desplazarse dentro de su contenedor en móvil y ofrece lista accesible y acceso al día.

Antes de crear componentes, revisar `AppointmentCalendar`, `AgendaDay`, `AvailabilityPlanner`, `ScheduleBlocks`, editores y `app/components/calendar/`. Reutilizar `CalendarToolbar`, `MonthGrid`, `TimeGrid`, `WeekView`, `DatePicker`, `DateRangePicker`, `DateTimePicker`, `TimePicker`, `TimeSlotPicker` y el diálogo existente `AppointmentDetail`. Los nombres conceptuales no justifican crear otro componente si uno existente cubre el caso. No añadir librerías sin evaluación de accesibilidad, rendimiento, licencia, mantenimiento y compatibilidad.

Fechas y horas se eligen visualmente. Entradas nativas/manuales quedan como alternativa accesible y de precisión, no como mecanismo principal aislado. Disponibilidad habitual conserva días de semana y horas de pared; fechas personalizadas usan calendario y controles horarios. Bloqueos completos tienen final inclusivo en el formulario y exclusivo en la petición, según contrato existente. La reserva sigue servicio → fecha disponible → horario/sesión → resumen → confirmación.

`MonthGrid` comparte geometría y navegación con flechas/Home/End; mover el foco no selecciona. Enter/Espacio activan botones. Hoy y selección se identifican también semánticamente. Los eventos tienen alternativa de detalle con botón y lista; el diálogo conserva Escape, foco y retorno al disparador. Indicador de hora actual únicamente para el día actual, en Costa Rica, sin depender del reloj del servidor durante hidratación.

## Datos, grupos y concurrencia

El backend decide disponibilidad, capacidad, conflictos, permisos, estados y bloqueos. Utilizar siempre el cliente API existente. La selección de fecha/hora es presentación, no una reserva temporal. POST de reserva utiliza el timestamp y slot devueltos por la API; el servidor revalida. Un 409 muestra el error y refresca disponibilidad; prevenir doble envío con guard sincrónico y estado de carga.

Una sesión grupal es un evento por slot, aunque tenga varios participantes. Usar `calendarEvents`; sus IDs negativos son solo visuales y nunca se envían como reservas. Mostrar servicio, horario, ocupación/capacidad y estado; detalle con participantes y acciones solo cuando la API los autoriza. No crear columnas por participante. Nunca consultar el calendario privado del negocio desde Mis citas.

No deducir capacidad histórica o modalidad de un solo `flexibleSlotId`. VB-125 continúa dependiendo de VB-124 y VB-25. No mostrar un número inventado cuando falta metadata. La propuesta está en `SOLICITUD_BACKEND_FE_GRUPOS.md`.

Los estados disponibles, ocupados, bloqueados y no laborables deben distinguirse cuando el contrato los proporciona. La API pública actual omite turnos sin cupo: «sin horarios disponibles» no significa necesariamente «bloqueado», «completo» o «no laborable». No exponer motivos privados ni inventar esos estados. Los slots completos recibidos por contrato se muestran deshabilitados y con texto. Datos privados de bloqueos se muestran únicamente en el contexto autorizado del owner.

Drag and drop, arrastre de intervalos y redimensionamiento son opcionales: requieren valor real, soporte contractual, confirmación de cambios sensibles y alternativas de teclado/controles. No modificar una reserva confirmada solo por mover un bloque. Las futuras reservas manuales, reprogramación, vacaciones y recurrencia deberán adoptar este sistema al implementarse; esta decisión no implementa sus APIs pendientes.

## Accesibilidad, diseño y verificación

Aplicar `DESIGN_SYSTEM.md`: español de Costa Rica, labels conectados, foco visible, errores anunciados, estados de carga/vacío/error/éxito y contraste independiente de la preferencia oscura del sistema. El color acompaña texto, iconos y estados semánticos, nunca es la única señal. Evitar scroll horizontal global; permitirlo únicamente en una cuadrícula grande con etiqueta y alternativa accesible. Comprobar al menos 320, 390, 768 y 1440 px y textos largos.

Cada cambio debe registrar pruebas y límites reales: unitarias, tipos, lint, build y recorridos con APIs reales en entorno sintético. No presentar SSR, mocks o ausencia de consola como certificación WCAG, integración completa o validación con lector real. No ejecutar suites destructivas sobre bases de desarrollo/compartidas. No modificar contratos, esquema o seguridad desde frontend.

## Coordinación y trazabilidad

Decisión de la propietaria del 2026-12-02: una sola rama de trabajo frontend por sprint, actualmente `codex/frontend-sprint-1`. No crear ramas por ticket frontend. Mantener commits independientes con su identificador Jira y relacionar los tickets en el PR. Los commits previos de VB-19, VB-21 y VB-42 están contenidos en esta rama; sus nombres de rama en los informes del 2026-12-01 son referencias históricas. No cambia la estrategia de backend ni autoriza merges, push o despliegues.

Inventario y evidencia: `docs/frontend/ARQUITECTURA_CALENDARIOS_2026-12-01.md`. VB-42 cubre agendas, VB-53 reserva visual, VB-62 shell/responsive, VB-63 accesibilidad; VB-40/41 disponibilidad y bloqueos; VB-20/125 grupos. Reutilizar estos tickets antes de duplicarlos.

Documentación compartida: comunicar a German por el ticket de coordinación VB-25 que las rutas frontend pasan al grupo `(app)`, URLs/API no cambian y las referencias nuevas deben usar las rutas físicas actuales. No reescribir retrospectivamente auditorías históricas. Un comentario de coordinación no equivale a aprobación del Backend Lead ni autoriza modificar su trabajo. Nuevas historias transversales requieren planificación explícita; no añadirlas silenciosamente al sprint ni cambiar responsables/prioridades.

## Regla permanente de navegación — 2026-12-15

La [Constitución de frontend](CONSTITUTION.md) exige menú lateral y navbar siempre presentes en tablet y PC (desde 768 px CSS), durante scroll y cambios de ruta. La barra superior queda fuera del main desplazable; sidebar compacto en tablet, completo en escritorio. La decisión amplía explícitamente a tablet la regla previa de escritorio. Móvil y reflow por zoom conservan navegación adaptable equivalente.

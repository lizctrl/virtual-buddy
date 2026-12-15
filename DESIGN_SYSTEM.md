# Sistema de diseño — Virtual Buddy

Estándar obligatorio desde 2026-12-01, aprobado por la propietaria. Se aplica junto con `FRONTEND_GUIDELINES.md`.

## Identidad

Conservar marca, tipografía, iconos `AppIcon`, índigo y lavanda existentes. Referencia de marca en `design/brand/`. Los patrones de interacción se inspiran en calendarios de escritorio; no se importan recursos gráficos de Apple.

| Elemento | Token o patrón existente |
| --- | --- |
| Fondo de agenda/panel | `#f5f4fb` |
| Superficie | `bg-white`, texto explícito `text-slate-900` |
| Acción principal | `bg-indigo-700 text-white`, hover índigo 800 |
| Selección | Fondo índigo, borde/anillo y `aria-pressed` o texto de selección |
| Bordes | Índigo 100/200 y slate 200 según jerarquía |
| Foco | Outline índigo 600/700; visible sobre claro y oscuro |
| Contenedor | `rounded-2xl`, borde fino y sombra suave |
| Campo/evento | `rounded-lg` o `rounded-xl`; tamaño mínimo legible |
| Texto auxiliar | Slate 600; no depender del foreground global sobre tarjetas blancas |

Usar `panel-styles.ts` y `calendarControl` para controles existentes. No crear variantes locales por pantalla sin necesidad. Login/registro usan foreground explícito sobre su tarjeta blanca, aunque el sistema prefiera modo oscuro; no se ha implementado un tema oscuro completo.

## Layout y responsive

- Escritorio: sidebar de 256 px, contenido flexible con `min-w-0`, scroll independiente y perfil accesible.
- Tablet: sidebar compacto de 208 px desde `md`.
- Móvil: cabecera y menú expandible con las mismas opciones según sesión; sin columna lateral permanente.
- Controles de toolbar, horas y navegación: mínimo 44 px de alto; fechas compactas adaptan ancho a siete columnas. No truncar datos esenciales sin alternativa de detalle.
- Una cuadrícula semanal amplia desplaza dentro de su región etiquetada, nunca el documento. Ofrece una lista de eventos y acceso al día.

## Calendario común

| Necesidad | Componente reutilizable |
| --- | --- |
| Hoy, periodo, anterior/siguiente | `CalendarToolbar` |
| Encabezados de semana, geometría mensual y teclado | `MonthGrid` |
| Orquestación owner/personal y carga autorizada | `AppointmentCalendar` |
| Día y lista de citas | `AgendaDay` |
| Horas en filas, posición/duración de eventos y bloqueos | `TimeGrid` |
| Siete días en columnas | `WeekView` |
| Día actual/hora actual | `aria-current=date`, `CurrentTimeLine` |
| Fecha compacta, rango, fecha con hora | `DatePicker`, `DateRangePicker`, `DateTimePicker` |
| Hora de pared exacta y elección visual | `TimePicker` |
| Turnos reales que devuelve el servidor | `TimeSlotPicker` |
| Grupo único | Proyección `calendarEvents`, renderizada por la misma línea de tiempo |
| Detalle modal y participantes autorizados | `AppointmentDetail` existente en `AgendaDay` |
| Configuración semanal/fechas | `WeeklyEditor`, `DatedEditor`, `AvailabilityPlanner` |

Los componentes visuales no consultan endpoints privados nuevos ni calculan capacidad definitiva. Cada consumidor conserva su contrato y permisos. Un grupo es un bloque con duración, no una colección de columnas de participantes. Los eventos cortos mantienen duración proporcional; la lista ofrece el detalle cuando el texto no cabe. Solapamientos entre eventos distintos conservan carriles visuales.

## Estados

Reutilizar `tones` de `agenda-events.ts`: confirmada (índigo), pendiente (rosa), cancelada/rechazada (slate), bloqueo (ámbar). Disponibilidad usa habitual, individual, grupal y bloqueo en su leyenda. Cada estado incluye texto o nombre accesible; fecha elegida también `aria-pressed`, hoy `aria-current`, horario elegido marca textual, sesión completa texto y control deshabilitado.

No colorear un horario como libre por ausencia de cita. No mostrar como conocido un estado que el servidor omite. El cliente ve únicamente sus propias reservas; el owner ve participantes solo si su endpoint autoriza esos datos. No ocultar los errores bajo listas vacías.

## Interacciones y formularios

Flechas/Home/End mueven foco entre días; Enter/Espacio seleccionan. Cambio de vista conserva fecha; retorno al mes restaura foco. Detalle por control del evento o lista; Escape cierra y restaura foco. Controles manuales mantienen labels únicos y son alternativa a la elección visual. Toda confirmación usa la respuesta real de la API; el resumen previo explica que el cupo aún no está apartado.

No introducir drag and drop sin alternativa de teclado y sin validación/confirmación del servidor para cambios de reservas. Las verificaciones de lector de pantalla, zoom y contraste completo deben registrarse por recorrido; este documento no certifica su cumplimiento automático.

## Constitución de navegación

Consultar [CONSTITUTION.md](CONSTITUTION.md): sidebar y navbar persistentes en tablet y PC, desde 768 px CSS, fuera del scroll del contenido. No ocultarlos durante desplazamiento ni navegación interna. Mantener variante móvil al reducir viewport y zoom. Calendarios con base blanca, líneas discretas, violeta en acciones/selección y citas pastel con estados textuales.

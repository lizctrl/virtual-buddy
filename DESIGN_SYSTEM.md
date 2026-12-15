# Sistema de diseño — Virtual Buddy

Estándar obligatorio desde 2026-12-01, aprobado por la propietaria. Se aplica junto con `FRONTEND_GUIDELINES.md`.

## Identidad

Conservar marca, tipografía, iconos `AppIcon`, índigo y lavanda existentes. Referencia de marca en `design/brand/`. Los patrones de interacción se inspiran en calendarios de escritorio; no se importan recursos gráficos de Apple.

| Elemento | Token o patrón existente |
| --- | --- |
| Canvas general | `--app-canvas: #f7f8fc` / `bg-canvas` |
| Superficie | `--app-surface: #ffffff` / `bg-surface`, `text-ink` |
| Acción principal | `--app-brand: #4338ca` / `bg-brand text-white`, hover `bg-brand-strong` |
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

Reutilizar `tones` de `agenda-events.ts`: confirmada (menta), pendiente (rosa suave), cancelada/rechazada (slate), bloqueo (ámbar suave). Disponibilidad usa habitual, individual, grupal y bloqueo en su leyenda. Cada estado incluye texto o nombre accesible; fecha elegida también `aria-pressed`, hoy `aria-current`, horario elegido marca textual, sesión completa texto y control deshabilitado.

No colorear un horario como libre por ausencia de cita. No mostrar como conocido un estado que el servidor omite. El cliente ve únicamente sus propias reservas; el owner ve participantes solo si su endpoint autoriza esos datos. No ocultar los errores bajo listas vacías.

## Interacciones y formularios

Flechas/Home/End mueven foco entre días; Enter/Espacio seleccionan. Cambio de vista conserva fecha; retorno al mes restaura foco. Detalle por control del evento o lista; Escape cierra y restaura foco. Controles manuales mantienen labels únicos y son alternativa a la elección visual. Toda confirmación usa la respuesta real de la API; el resumen previo explica que el cupo aún no está apartado.

No introducir drag and drop sin alternativa de teclado y sin validación/confirmación del servidor para cambios de reservas. Las verificaciones de lector de pantalla, zoom y contraste completo deben registrarse por recorrido; este documento no certifica su cumplimiento automático.

## Constitución de navegación

Consultar [CONSTITUTION.md](CONSTITUTION.md): sidebar y navbar persistentes en tablet y PC, desde 768 px CSS, fuera del scroll del contenido. No ocultarlos durante desplazamiento ni navegación interna. Mantener variante móvil al reducir viewport y zoom. Calendarios con base blanca, líneas discretas, violeta en acciones/selección y citas pastel con estados textuales.

## Refinamiento comercial — 2026-12-15

Tokens en `app/globals.css`: tinta #182033, auxiliar #58677e, línea #e7eaf1,
selección #eef2ff, radio de control .75rem, tarjeta1.25rem, sombra3% y unidad
base .25rem. Geist es la fuente efectiva; AppIcon conserva la iconografía.
Espaciado: múltiplos de4px; títulos de página24–30px y encabezados de sección
18–20px. No hay tema oscuro. Button comparte marca, bordes y alturas de44px;
Input/Select conservan etiquetas y errores conectados, sin variantes duplicadas.
Calendario conserva sus componentes y estados pastel. Diálogos existentes
conservan Escape, foco y confirmación destructiva contextual.

Perfil público: encabezado compacto, categorías reales de catálogo, radios de
servicio y resumen contextual; dos columnas desde lg, una columna y acceso
superior a continuar en móvil. El acceso superior y el resumen apuntan al mismo
servicio; no reservan ni apartan cupo. Información ausente en la API (fotos,
precios, profesionales, horario general) se omite. Iniciales no son un logo real.
Compartir/copia/WhatsApp/QR viven en un disclosure nativo con Escape.

Reserva: Servicio → Fecha y hora → Confirmación, con aria-current y marca textual;
los pasos se apilan dentro de cada celda estrecha para evitar overflow320px.
Resumen desde lg y acceso móvil «Revisar mi reserva». Se conserva confirmación
automática por servidor, nota, recuperación de conflictos y resultado de correo
separado de la cita. No hay retención provisional ni aprobación manual nueva.

## Dashboards y disponibilidad comercial — 2026-12-15

Owner abre Inicio con métricas del negocio elegido; Admin utiliza navegación agrupada y cifras por moneda, con período/metodología visibles. Mostrar no disponible cuando no existe fuente. Reutilizar Button/Input/Select y confirmaciones con motivo para acciones comerciales. Horario habitual: cuadrícula blanca, menta para horas configuradas, violeta para selección/acciones, no confundir configuración con cupos libres. Día/Semana/Mes/Lista; atajo lunes–viernes08–17 prepara borrador y requiere guardar. En móvil la semana tiene scroll local contenido, sin ampliar el documento; controles de44px y alternativa manual para intervalos con minutos.

## Foco en disponibilidad — VB-40

El mismo error debe recibir foco en cada intento, aunque su texto no cambie. Al cerrar después de guardar, esperar la recarga antes de enfocar el botón de apertura; si no está disponible, enfocar el encabezado. Los diálogos de descarte permiten partir palabras largas, sin cortar el contenido.

## Métricas Owner por período y moneda

Tarjetas de clientes con cita hoy/semana/mes distinguen personas de reservas. Ingresos siempre rotulados estimados y separados por código de moneda; sin importe registrado no equivale a cero. Mostrar cobertura incompleta y metodología. Precio editable con Input/Select existentes, moneda junto al importe y visibilidad antes de reservar.

## Dashboard — composición aprobada, 2026-12-15

Usar un lienzo gris frío tenue, tarjetas blancas con borde y sombra suaves, esquinas amplias y acentos violeta, menta, azul y melocotón. Cinco indicadores encabezan el resumen; después, paneles de anchuras distintas para agenda, automatización y actividad. Mantener etiquetas legibles, foco y navegación existentes. Adaptar a una columna en móvil. Gráficos e indicadores solo representan datos de API; explicar cobertura desconocida y no mezclar monedas. No imitar mapas o porcentajes ficticios de las referencias.

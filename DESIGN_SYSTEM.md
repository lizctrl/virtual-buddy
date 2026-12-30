# Identidad vigente — 17/12/2026

Esta actualización sustituye las decisiones cromáticas anteriores. Referencia: https://virtual-buddy-diseno-uxui.auroracord1.chatgpt.site/?v=4

| Token | Valor |
|---|---|
| Primario | #087D83 |
| Primario oscuro | #066B70 |
| Petróleo | #13474C |
| Turquesa suave | #DDF2EF |
| Fondo | #F5F7F8 |
| Superficie | #FFFFFF |
| Texto principal | #18343B |
| Texto secundario | #5A6D73 |
| Bordes | #E2E8EB |
| Éxito | #187A64 |
| Advertencia | #95600B |
| Error | #B33D56 |

Inter variable se sirve localmente desde @fontsource-variable/inter. No hay descarga de fuentes durante build ni solicitudes a Google del cliente. AppIcon y NotificationIcon utilizan Lucide. Tokens y escalas semánticas viven en app/globals.css; no reintroducir clases indigo/violet/purple/fuchsia. Texto pequeño sobre fondos suaves usa tonos contrastados; los colores de estado acompañan etiquetas.

Controles de 44px como referencia, radio de control 8px, tarjetas 12px, espaciado base 4px, sombras petróleo suaves. Brand y SectionNavigation se comparten; Button/Input/Select/Badge/RequestFeedback y componentes de calendario existentes conservan sus responsabilidades. La navegación de gestión se desplaza horizontalmente en móvil y mantiene visible la selección al redimensionar; sidebar y navbar permanecen presentes desde 768px. Las imágenes de marca se generan desde design/brand/teal-*.svg mediante render-teal.mjs; los JSON anteriores quedan como historia del diseño previo.

## Reglas funcionales conservadas

Sin cambios de API, autenticación, roles, schema ni cálculo de disponibilidad/ingresos. Confirmación automática, estados históricos, agrupación por sesión, notas privadas, permisos de cancelación y contratos existentes se mantienen. No rellenar fotos, métricas ni listas con datos del prototipo.

## Documentación histórica contextual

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

- Escritorio: sidebar de 240 px, contenido flexible con `min-w-0`, scroll independiente y perfil accesible.
- Tablet: sidebar compacto de 208 px desde `md`.
- Móvil: cabecera y menú expandible con las mismas opciones según sesión; sin columna lateral permanente.
- Controles de toolbar, horas y navegación: `min-h-(--app-control)`, 44 px en móvil y tableta y 40 px desde 1024 px; fechas compactas adaptan ancho a siete columnas. No truncar datos esenciales sin alternativa de detalle.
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
| Fecha compacta | `DatePicker` |
| Hora de pared exacta y elección visual | `TimePicker` |
| Turnos reales que devuelve el servidor | `TimeSlotPicker` |
| Grupo único | Proyección `calendarEvents`, renderizada por la misma línea de tiempo |
| Detalle modal y participantes autorizados | `AppointmentDetail` existente en `AgendaDay` |
| Configuración semanal/fechas | `WeeklyEditor`, `DatedEditor`, `AvailabilityPlanner` |

Los componentes visuales no consultan endpoints privados nuevos ni calculan capacidad definitiva. Cada consumidor conserva su contrato y permisos. Un grupo es un bloque con duración, no una colección de columnas de participantes. Los eventos cortos mantienen duración proporcional; la lista ofrece el detalle cuando el texto no cabe. Solapamientos entre eventos distintos conservan carriles visuales.

## Estados

Reutilizar `tones` de `agenda-events.ts`: confirmada (verde), pendiente (amarillo), cancelada/rechazada (naranja), bloqueo (rojo), según [CONSTITUTION.md](CONSTITUTION.md). Disponibilidad usa habitual, individual, grupal y bloqueo en su leyenda. Cada estado incluye texto o nombre accesible; fecha elegida también `aria-pressed`, hoy `aria-current`, horario elegido marca textual, sesión completa texto y control deshabilitado.

No colorear un horario como libre por ausencia de cita. No mostrar como conocido un estado que el servidor omite. El cliente ve únicamente sus propias reservas; el owner ve participantes solo si su endpoint autoriza esos datos. No ocultar los errores bajo listas vacías.

## Interacciones y formularios

Flechas/Home/End mueven foco entre días; Enter/Espacio seleccionan. Cambio de vista conserva fecha; retorno al mes restaura foco. Detalle por control del evento o lista; Escape cierra y restaura foco. Controles manuales mantienen labels únicos y son alternativa a la elección visual. Toda confirmación usa la respuesta real de la API; el resumen previo explica que el cupo aún no está apartado.

No introducir drag and drop sin alternativa de teclado y sin validación/confirmación del servidor para cambios de reservas. Las verificaciones de lector de pantalla, zoom y contraste completo deben registrarse por recorrido; este documento no certifica su cumplimiento automático.

## Constitución de navegación

Consultar [CONSTITUTION.md](CONSTITUTION.md): sidebar y navbar persistentes en tablet y PC, desde 768 px CSS, fuera del scroll del contenido. No ocultarlos durante desplazamiento ni navegación interna. Mantener variante móvil al reducir viewport y zoom. Calendarios con base blanca, líneas discretas, verde petróleo en acciones/selección y citas pastel con estados textuales.

## Refinamiento comercial — 2026-12-15

Tokens en `app/globals.css`: tinta #182033, auxiliar #58677e, línea #e7eaf1,
selección #eef2ff, radio de control .75rem, tarjeta1.25rem, sombra3% y unidad
base .25rem. Inter es la fuente efectiva; AppIcon centraliza los iconos Lucide.
Espaciado: múltiplos de4px; títulos de página24–30px y encabezados de sección
18–20px. Tema oscuro: ver «Apariencia». Button comparte marca, bordes y alturas de44px;
Input/Select conservan etiquetas y errores conectados, sin variantes duplicadas.
Calendario conserva sus componentes y estados pastel. Diálogos existentes
conservan Escape, foco y confirmación destructiva contextual.

Perfil público: portada, categorías reales de catálogo y servicios agrupados; cada
servicio es un enlace directo a sus horarios, sin preselección. Información ausente en la API (fotos,
precios, profesionales, horario general) se omite. Iniciales no son un logo real.
Compartir/copia/WhatsApp/QR viven en un disclosure nativo con Escape.

Reserva: Servicio → Fecha y hora → Confirmación, con aria-current y marca textual;
los pasos se apilan dentro de cada celda estrecha para evitar overflow320px.
Resumen desde lg y acceso móvil «Revisar mi reserva». Se conserva confirmación
automática por servidor, nota, recuperación de conflictos y resultado de correo
separado de la cita. No hay retención provisional ni aprobación manual nueva.

## Dashboards y disponibilidad comercial — 2026-12-15

Owner abre Inicio con métricas del negocio elegido; Admin utiliza navegación agrupada y cifras por moneda, con período/metodología visibles. Mostrar no disponible cuando no existe fuente. Reutilizar Button/Input/Select y confirmaciones con motivo para acciones comerciales. Horario habitual: cuadrícula blanca, menta para horas configuradas, verde petróleo para selección/acciones, no confundir configuración con cupos libres. Día/Semana/Mes/Lista; atajo lunes–viernes08–17 prepara borrador y requiere guardar. En móvil la semana tiene scroll local contenido, sin ampliar el documento; controles de44px y alternativa manual para intervalos con minutos.

## Foco en disponibilidad — VB-40

El mismo error debe recibir foco en cada intento, aunque su texto no cambie. Al cerrar después de guardar, esperar la recarga antes de enfocar el botón de apertura; si no está disponible, enfocar el encabezado. Los diálogos de descarte permiten partir palabras largas, sin cortar el contenido.

## Métricas Owner por período y moneda

Tarjetas de clientes con cita hoy/semana/mes distinguen personas de reservas. Ingresos siempre rotulados estimados y separados por código de moneda; sin importe registrado no equivale a cero. Mostrar cobertura incompleta y metodología. Precio editable con Input/Select existentes, moneda junto al importe y visibilidad antes de reservar.

## Dashboard — composición aprobada, 2026-12-15

Usar un lienzo gris frío tenue, tarjetas blancas con borde y sombra suaves, esquinas amplias y acentos verde petróleo, menta, azul y melocotón. Cinco indicadores encabezan el resumen; después, paneles de anchuras distintas para agenda, automatización y actividad. Mantener etiquetas legibles, foco y navegación existentes. Adaptar a una columna en móvil. Gráficos e indicadores solo representan datos de API; explicar cobertura desconocida y no mezclar monedas. No imitar mapas o porcentajes ficticios de las referencias.

## Shell de navegación del prototipo

El lateral usa #16343E, texto #E1EEEF, secundarios #B6CDCE y selección menta #91D9CF con texto #13474C. Mantener tarjetas/formularios claros y el primario #087D83. Gestión se renderiza una vez en el lateral; Cuenta conserva Explorar, Mis citas, avisos, perfil y ayuda. En tablet/escritorio el lateral y navbar permanecen visibles; en móvil se usa Menú. Conservar las acciones, IDs, permisos, borradores y foco; no copiar cifras del prototipo.

## Estructura común de las pantallas — 2026-12-29

Todas las pantallas con menú usan `app/components/layout/PageLayout.tsx`. No crear otro encabezado, barra o pie por módulo.

- **Barra superior** (`AppLayout`): 64 px, migas según la ruta, cambio de espacio, avisos y `AccountMenu`. Una sección interna o un detalle pone su nombre con `PageCrumb`.
- **`PageHeader`**: título de 28 px (24 px en móvil), descripción de 14 px y estado a la izquierda; acciones a la derecha, la principal al final. Una acción que depende del estado de su módulo llega con `PageActions`.
- **`PageToolbar`**: fechas, vistas, pestañas, filtros y buscador; nunca acciones de crear. No se dibuja si no recibe nada.
- **`PageFooter`**: solo guardar, confirmar o descartar. Estado a la izquierda; Cancelar y luego Guardar a la derecha. `sticky` en editores largos; sin él, cierra un formulario corto.
- Espacios: página 16 / 24 / 32 px, 24 px entre bloques. Radio de tarjeta 12 px y de botón 8 px dentro de `.app-shell`.
- «Mis citas» solo comparte el marco: su diseño se conserva por decisión de la propietaria.

## Refinamiento visual — 2026-12-29

Los valores viven en `app/globals.css`; esta sección sustituye cualquier color anterior de este documento. No repetir valores por página.

- **Color**: primario #087D83, hover #066B70, menta #DDF2EF, fondo #F5F7F8, superficie #FFFFFF, línea #E2E8EB, texto #18343B, secundario #5A6D73 (el #64777D pedido no llega a 4.5:1 sobre el fondo), lateral #16343E. Sin degradados; el rayado de un día cerrado es una señal, no decoración.
- **Letra**: Inter. Página 28/600, sección 18/600, tarjeta 16/600, texto 14, etiqueta 13/500 (`text-label`), nota 12. Dentro de `.app-shell`, `font-bold` equivale a 600. Mínimo 12 px, salvo el nombre corto de las pestañas de Disponibilidad en celular y los meses de la vista Año.
- **Sombras**: `shadow-card` (casi plana), `shadow-popover`, `shadow-dialog` y `shadow-bar`. No escribir sombras sueltas.
- **Selección**: menta con texto petróleo en `SegmentedControl` y `panelFilter` (usa `aria-pressed`; contador con `panelCount`). El petróleo sólido queda para la acción principal.
- **Tarjetas**: `PanelSection` es blanca, con encabezado, línea y contenido; `tone` solo pinta el icono.
- **Barra de herramientas**: 56 px o más. Desde 1024 px el centro queda en medio de toda la barra si los lados caben.
- **Agenda**: columna del mes de 280 px desde 1280 px; desde 1024 px la línea de tiempo usa el alto libre (`--timeline-height`, `--week-height` en `.agenda-body`). Cada estado lleva su color en el borde izquierdo (`tones.edge`). La altura de una cita sigue saliendo de su duración: 84 px por hora.
- **Reserva de un servicio**: cada hora es una fila de 56 px (`TimeSlotPicker`). La elegida se pinta de petróleo y muestra «Confirmar cita» (`Button` `inverse`, 40 px) a la derecha, sin cambiar de alto. El botón es hermano del radio, nunca va dentro. No repetir el botón ni la hora en el panel derecho. En Semana, tocar una hora la elige y la abre en Día, donde se confirma.
- **Perfil público del negocio**: `PageLayout` con la portada compacta (`BusinessCover`, franja de 64/80 px), «Elige tu servicio», `PageToolbar` con categorías y las tarjetas directamente sobre el fondo, agrupadas por catálogo: dos columnas desde 1024 px, una en pantallas menores. Toda la tarjeta es un enlace con «Reservar». El precio sale solo si existe. El buscador aparece desde 6 servicios.

### Diálogos con SweetAlert2 (2026-12-29)

- Entrada única: `fireSwal` en `app/components/ui/swal.ts`, con los estilos en `ui/swal.css` (tokens de `globals.css`): 420 px, radio 16, espacio 24, título 22/600, texto 14, botones de 44 px con radio 8. No llamar a `Swal.fire` directamente ni estilizar un diálogo suelto.
- Se carga con `import()`, solo donde se usa. Los nombres de personas, negocios o servicios van en `text` o como elementos, nunca en `title` o `html` en texto.
- Avisos de toda la aplicación: `app/components/ui/alerts.ts`. Un componente no llama a `fireSwal` ni configura un Swal propio.
  - `confirmAction`: pregunta, envía y explica el fallo. Devuelve null si la persona cancela. `danger` (rojo) solo si borra, cancela o bloquea; `reason` pide un motivo.
  - `runRequest`: envía sin preguntar. El cargador sale solo después de 600 ms. «Reintentar» solo sin conexión o con el servidor caído.
  - `showSuccess` (modal): citas, oferta, horario, clientes, acceso y todo lo que se elimina. `showToast` (compacto, 3 s; 8 s con botón): ajustes frecuentes. Nunca los dos.
  - `confirmDiscard` y `DiscardDraftDialog`: borradores sin guardar.
- El éxito se anuncia una vez, con la respuesta del servidor y después de actualizar la pantalla. Los errores de un campo se quedan junto al campo. Navegar, filtrar o elegir fechas no avisa.
- Siguen en `<dialog>` las ventanas con contenido o formulario (detalle de cita, historial, lugar nuevo). Un Swal abierto sobre ellas va en su propia capa, encima.
- Reserva (`calendar/booking-swal.ts`): «Confirmar cita» pregunta por la nota; «Sí» la pide, «No» reserva sin nota; cancelar, Escape o el fondo no reservan. Mientras se envía no se puede cerrar. 401 y 409 cierran el diálogo y se resuelven en la página; los demás errores se muestran dentro y conservan la nota. El resultado usa el estado que devolvió el servidor y solo menciona el correo si el proveedor lo aceptó o falló.

### Encabezado de la reserva (2026-12-29)

- `calendar/BookingHeader.tsx`: tarjeta blanca con dos partes. Arriba, el negocio (iniciales de 64 px, 48 en celular; nombre 28/600, 22 en celular), «Ver negocio» y «Compartir». Abajo, «Servicio seleccionado», nombre 22/600, duración, precio solo si existe y «Cambiar servicio», que vuelve a los servicios del mismo negocio. Sin foto, banner ni degradado.
- Títulos: negocio `h1`, servicio y «Elige tu fecha y hora» `h2`, fecha del calendario `h3`.
- La ruta es Explorar › negocio › servicio (`PageCrumb` con `parent`). No añadir otro «Volver» en la página.
- «Compartir» es un botón secundario con borde en toda la app; `compact` deja solo el icono en celular.

### Inicio personalizable (2026-12-29)

- `dashboard/home/`: `BusinessDashboard` (datos, borrador y guardado), `DashboardWelcomeBanner`, `DashboardGrid`, `widgets.tsx` (catálogo `widgetRegistry`) y `DashboardCustomizer`. Tarjeta nueva: regla en `widgetRules` (`app/lib/dashboard-layout.ts`) y entrada en `widgetRegistry`. A quien ya guardó su diseño le aparece oculta, en «Agregar tarjeta».
- Tamaños en 12 columnas: pequeña 3, mediana 5, grande 7, completa 12. `packWidgets` estira cada fila para no dejar huecos. La cuadrícula mira su propio ancho, no el de la ventana.
- Una tarjeta oculta no se monta y no consulta. Las que comparten datos usan `useHome()`.
- El acento es personal y solo cambia Inicio y su panel. Se oscurece hasta 4,5:1 con texto blanco. Dentro de Inicio usar `brand`, `brand-soft`, `brand-strong` y `brand-deep`: `brand-50/200/300/400` no siguen el acento.
- Logo e iniciales salen siempre de `BusinessMark`/`BusinessIdentity`. El logo y el color de marca son públicos; el banner, no.
- «Ocupación semanal» va de hoy a 6 días después: el horario guardado hoy no dice cómo se atendió en días pasados.
- `ui/Switch.tsx` es el interruptor compartido. Arrastrar (`use-reorder.ts`) siempre tiene alternativa con flechas del teclado y con el menú de la tarjeta.
- «Pendientes» (`AttentionWidget`) es una tarjeta blanca con una fila por asunto real, del más urgente al menos urgente. El color va solo en el icono: rojo conflicto o pausa, ámbar solicitud, petróleo configuración, gris dato incompleto. Medidas: mediana o grande, nunca todo el ancho.
- Al personalizar, las tarjetas se ven igual que siempre: el control de mover y los tres puntos flotan sobre el borde, sin marcos ni relleno extra. El tamaño se cambia solo ahí, no en el panel.
- El panel empuja la página desde 1280 px. Por debajo sube como hoja inferior y no tapa el menú; el dashboard se puede seguir usando.
- «Restablecer diseño» cambia solo preferencias personales. Logo, color de marca y banner tienen su propia restauración en Identidad.

## Notificaciones

- Lista agrupada por día en una sola tarjeta con separadores; sin tarjetas dentro de tarjetas. Sin leer: fondo brand-50, punto petróleo y título 600. Leída: blanco y título 500. El punto lleva texto para lector de pantalla.
- El color de cada tipo va solo en NotificationIcon. Cancelada usa rojo suave aquí por pedido expreso; en la agenda sigue su color de siempre.
- La fila completa abre los detalles; acción y menú ⋮ quedan encima. Detalles: columna de 22.5rem desde 1280px, panel encima en tableta y hoja inferior en celular.
- Acciones en grupo solo cuando hay algo seleccionado, y siempre sobre lo que está a la vista. Archivar ofrece «Deshacer».

## Centro de ayuda

- Banner brand-strong de unos 185px con saludo, buscador e ilustración decorativa solo desde 1280px. Es el único encabezado de página con fondo de color, además de la portada del negocio.
- Temas en tarjetas blancas; el color va solo en el icono. Preguntas en una sola superficie con separadores, sobre `details` nativo.
- Al buscar, los resultados reemplazan temas y preguntas. Contacto y recursos: columna de 19.5rem desde 1280px y debajo en pantallas menores.

## Apariencia: Claro, Oscuro y Sistema (2026-12-29)

- Los valores de los dos temas viven solo en `app/globals.css`: `:root, [data-theme="light"]` y `[data-theme="dark"]`. Un color nuevo se define en los dos (`tests/theme.test.ts` lo exige y mide el contraste).
- Un componente usa los mismos nombres en ambos temas y nunca pregunta cuál está activo:
  - Fondos: `bg-canvas` (página), `bg-surface` (tarjeta, campo), `bg-raised` (menú, ventana, cajón), `bg-neutral-50/100` (hover), `bg-overlay/…` (velo).
  - Texto: `text-ink`, `text-muted`. Sobre un color sólido (`bg-brand`, `bg-danger`…), `text-on-brand`.
  - Lo apagado (otro mes, día cerrado) usa `bg-canvas`, no `neutral-50`.
- No usar `bg-white` ni `text-white`, salvo sobre lo que no cambia con el tema: color, logo y banner del negocio, y paneles siempre oscuros.
- En oscuro las escalas se invierten: 50 es el fondo más suave y 900 el texto más fuerte.
- Una zona sobre una foto clara fija `data-theme="light"` (portada). Las miniaturas de Apariencia usan el mismo recurso.
- El acento personal de Inicio se recalcula para cada tema en `accentTokens(color, dark)`; el elegido no cambia.

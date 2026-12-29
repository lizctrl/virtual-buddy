# Diseño petróleo unificado y mejoras de los agentes (2026-12-27)

La propietaria eligió la dirección petróleo (PR #18) y pidió mejorar la interfaz con agentes de UX/UI, diseño gráfico, accesibilidad y textos. Trabajo local en `codex/uxui-petroleo`: une `81e6164` con `e948894`.

## Cambios
- Pantallas nuevas (recuperar contraseña, legales, WhatsApp, enlace de calendario) pasadas a los tokens petróleo.
- Panel: indicadores sobrios, próximas citas arriba, un solo acceso a reservas. «Hasta» incluye el día elegido; a la API se le envía el siguiente.
- El círculo «piloto automático» pasa a ser una cantidad: el origen `OWNER_MANUAL` nunca se guarda y el porcentaje solo podía ser 100 %. Si existe otro origen, el porcentaje vuelve a mostrarse.
- Celular: horas en dos columnas, barra fija «Revisar mi reserva», filtros de Mis citas plegados, lista del día antes de la línea de tiempo.
- Negocio público: «Continuar» queda fijo abajo en móvil (antes, arriba).
- Accesibilidad: foco visible en calendario y cabecera, bordes de campo, «Pendiente» distinguible sin color, controles de 44 px.
- Portada y Ayuda ya dicen que el cliente puede cancelar.

## Comprobado
- 493 pruebas de pantallas y 77 de servidor en bases desechables; tipos, ESLint y build Webpack.
- 17 pantallas a 320, 390, 768 y 1440 px sin desborde horizontal en la carga inicial. Reserva real a 390 px en base desechable, sin errores de consola.

## Pendiente
- Decisión de la propietaria: citas pendientes en ámbar y bloqueos en gris (aplicada el mismo día en la auditoría de abajo; falta su confirmación).
- Zoom real, lector de pantalla, Safari/Firefox y Preview. No certifica WCAG.
- Revisión de German.

La misma fecha se probó una variante azul marino y celeste con gráficos. La propietaria la descartó y pidió volver a petróleo.

## Inicio simplificado (pedido y aprobado por la propietaria, 2026-12-27)

- `OwnerToday.tsx` muestra solo Hoy, Después, Este mes y Compartir. `OwnerHome` conserva Estadísticas y Suscripción; Estadísticas recibe los demás indicadores, el resumen por fechas, las reservas de clientes y la actividad reciente.
- «Después» excluye las citas de hoy. La consulta trae solo cinco próximas: si todas son de hoy, la pantalla remite a Reservas y no afirma que no haya más.
- «Solicitar otro negocio» sale de Inicio; sigue en Mi negocio y, en computadora, en las demás secciones. El buscador de negocios aparece solo con más de ocho.
- Verificado: 496 pruebas frontend, tipos, lint, compilación Webpack y capturas a 320/390/768/1440 sin desborde. Pendiente: celular real y Safari.

## Portada del negocio (pedida y aprobada por la propietaria, 2026-12-27)

- Paso 1: color, dibujo y frase de una lista cerrada (`app/lib/business-cover.ts`). Se edita en Mi negocio o con «Personalizar» en Inicio; la misma portada (`BusinessCover.tsx`) se ve en la página pública. El color también pinta las iniciales en el menú y en Explorar. Menú y botones siguen en petróleo.
- Datos: `coverColor`, `coverArt` y `tagline` en `businesses`, por `PATCH /business/[id]`, solo su dueño. Aplicar `prisma/proposals/0007_business-cover.sql` antes de desplegar; hasta ahora solo existe en bases locales de prueba. Requiere revisión de backend.
- Paso 2, sin empezar: logo y foto. Falta elegir dónde guardar imágenes.

## Auditoría de dirección de arte (pedida por la propietaria, 2026-12-27)

Crítica independiente sobre capturas de las nueve secciones, correcciones y segunda inspección. Sin funciones nuevas ni cambios de API o datos.

- El título de cada pantalla es su sección (`#business-title`), con el negocio en texto para lector de pantalla. Se quitan los encabezados internos repetidos; sus `h2` siguen como destino de foco.
- Una sola superficie por bloque y filas con línea fina en Reservas, Clientes y Servicios. `ViewSwitcher` es el único cambio de vista (agenda, disponibilidad y reserva pública).
- Citas en 12 horas (`clockTime`); los formularios de horario siguen en HH:mm. Colones como `₡18 000` (`displayMoney`); otras monedas conservan su código.
- Pendiente en ámbar y bloqueo en rojo suave liso con el icono `block` (sin rayas, por pedido de la propietaria), en todas las vistas.
- Panel sin «Volver» ni segunda barra en celular; Notificaciones y perfil están en Menú. El aviso de etapa de prueba sale de Estadísticas y queda en Suscripción.
- `CurrentTimeLine` calcula la posición con el instante, no con el texto de la hora.
- Verificado: 309 pruebas de pantallas y 274 de servidor en bases desechables, tipos, lint, compilación Webpack y capturas a 320/390/768/1440 sin desborde. Pendiente: celular real, Safari, zoom y lector de pantalla.

## Horario de 24 horas — 2026-12-27

- A pedido de la propietaria, `TimePicker` cambia los botones por tramos por dos listas: hora (las 24) y minutos cada 5. Un minuto guardado fuera de esa lista se conserva como opción.
- Al editar el horario habitual la tabla muestra las 24 horas y abre cerca de la primera hora de atención.
- `PUT business-schedule/weekly` acepta ahora `24:00` como cierre (medianoche al final del día). Se guarda en `endTime` sin cambio de esquema y las lecturas devuelven `24:00`. Es una ampliación del contrato: German debe revisarla.
- El inicio nunca puede ser `24:00`. Los endpoints anteriores (`workingHours`, `availability`) no cambian lo que aceptan.
- La palabra «intervalo» se quitó de la interfaz. «Agregar un descanso» parte el horario (de 12 a 1 p. m. si cabe) y «Quitar descanso» lo vuelve a unir. Los datos que se guardan no cambian.

## Citas desde Inicio — 2026-12-27

- «Hoy» muestra las citas de hoy; la otra columna, el próximo día que tiene citas («Mañana» o la fecha exacta). Cada cita abre el mismo detalle de la agenda.
- El detalle permite reprogramar, cancelar (motivo obligatorio en pantalla) y bloquear al cliente (motivo interno). Sirve igual en Agenda y Reservas. No hay botón «Confirmar» (decisión de la propietaria: las reservas nuevas ya nacen confirmadas). Una cita futura pendiente se mueve o se cancela; «Rechazar» queda para las pasadas.
- Bloquear impide reservas nuevas y no cancela las citas existentes.
- El detalle se ve como una alerta: centrado, fondo petróleo oscuro y aparición suave (se apaga con movimiento reducido). Cancelar y reprogramar reemplazan el detalle en la misma ventana. Todas las filas tienen la misma forma (`DetailRow` y `RowCircle`): círculo con el color del negocio, dato en negrita y una línea debajo; las horas para reprogramar muestran solo la hora de inicio. Dueño y cliente ven el mismo diseño: sin número de reserva ni duración (la hora ya la dice; solo sale si es aproximada), un solo contacto del cliente (teléfono, o correo si el número no sirve para WhatsApp) y, para el cliente, el calendario en una línea. Las iniciales usan el color del negocio (`--business-color`, puesto en el Panel). El estado va bajo el título («Estado: Pendiente»), con su color de fondo, y «Bloquear», «Reprogramar» y «Cancelar cita» son texto sin borde en una sola línea, bajo la única división; solo «Cancelar cita» va en rojo. La fecha dice cuánto falta («Hoy, en 2 horas») y la zona horaria se muestra al cliente solo si mira desde otra. «Precio» muestra el importe acordado al reservar; sin importe, el negocio lee «Sin precio guardado» y el cliente no ve la fila. El teléfono del cliente abre un chat vacío de WhatsApp si tiene 8 dígitos o código de país; si no, inicia una llamada. Es estilo propio (`AlertIcon`, `.detail-in`), sin librería nueva.
- Verificado: 323 pruebas de pantallas y 280 de servidor en bases desechables, y el recorrido completo en navegador con una cita temporal, ya borrada. Pendiente: celular real, Safari y envío real de correo.

## Lista de citas

- `AppointmentList` (Reservas, Mis citas y la lista semanal) encierra cada día en un recuadro con su fecha y cuántas citas activas tiene. Primero va «Próximas citas», con Hoy resaltado y Mañana nombrado; «Días anteriores» queda plegado, y se abre solo con filtros o si no hay próximas. Las canceladas y rechazadas salen tachadas y no cuentan. En celular la hora y el estado van arriba y el servicio debajo.
- Cada fila lleva las iniciales (`RowCircle small`) en petróleo claro; el color del negocio queda para la portada, el menú y el detalle. El dueño solo ve el estado cuando no es «Confirmada»; el cliente lo ve siempre. Hoy y Mañana son etiquetas sobre la misma franja clara.
- En Agenda, Reservas y Mis citas, tocar el nombre del mes, semana o día abre el selector de fecha (antes «Ir a fecha»). «Gestionar horarios» se retiró del calendario; a pedido de la propietaria, Agenda lleva «Modificar horario» junto al título, que abre Disponibilidad. «Solicitar otro negocio» queda solo en Mi negocio, donde no puede haber un borrador de disponibilidad abierto, así que se quitó ese aviso.
- En la lista del dueño y en Inicio va primero el cliente y debajo el servicio; en la del cliente y en sesiones grupales, primero el servicio. Al pasar el mouse la fila usa gris, distinto de la franja del día.
- El selector de fecha flota sobre la lista y solo muestra el mes (`DatePicker bare`): elegir un día lo abre de inmediato en la vista Día (en Semana, en su semana). Por decisión de la propietaria no lleva fecha escrita; los formularios sí la conservan.
- Agenda es solo calendario (Día, Semana, Mes) y Reservas solo lista; elegir una fecha en Reservas la abre en Agenda. «Mis citas» conserva las cuatro vistas porque es una sola pantalla.
- El negocio se cambia desde su cuadro en el menú (con más de ocho aparece además el buscador). En celular, el nombre del negocio se muestra bajo el título cuando hay varios.
- La vista de Día quita «Volver al calendario», la lista repetida y la ayuda de teclado visible (sigue para lector de pantalla); el estado que no es «Confirmada» se escribe en la cita. Inicio usa las iniciales y la misma regla de estado que Reservas.
- El horario se configura solo en calendario (decisión de la propietaria): se arrastra para marcar o borrar, el nombre del día lo abre o cierra y las medias horas se ven siempre. Se retiraron los campos Desde/Hasta, los botones de días, «Personalizar horario por día», «Seleccionar horas exactas», la vista Lista de Disponibilidad y el panel «Horarios por servicio». El evento grupal conserva su hora de inicio y los bloqueos su formulario.
- Las horas antiguas por servicio ya no se agregan; se quitan desde el detalle del día (`LegacyHours`). Si todos los servicios comparten el mismo horario antiguo, el calendario parte de él. El servidor sigue admitiendo dos tramos por día (un descanso).
- «Bloquear tiempo» sigue la referencia de la propietaria: calendario en Semana o Día a la izquierda y panel «Nuevo bloqueo» a la derecha (Por horas, Día completo, Vacaciones; fecha, Desde, Hasta y motivo opcional). Se arrastra en el calendario, se alarga desde los bordes o se elige en el panel; los días sin horario van rayados. En pantallas angostas el panel va primero. Tocar un bloque rojo lo quita, con confirmación.
- En Disponibilidad, lo disponible va en verde con check y lo bloqueado en rojo suave con X (pedido de la propietaria); el símbolo evita depender solo del color. La Agenda usa el mismo rojo liso.
- «Agregar fechas» usa un solo calendario: períodos de un toque por día (hoy, mañana), semana (esta, próxima; de lunes a domingo), mes (resto del actual, todo el siguiente) y próximos 15 días, «Elegir inicio y fin» con dos toques, o días sueltos. Los días de la semana que no se atienden se quitan en bloque. Se retiraron los dos calendarios Desde/Hasta, la lista de exclusiones y `DateRangePicker`; sigue el límite de 62 días y la API no cambió.
- «Agregar fechas» y «Crear evento grupal» muestran días y horas lado a lado, con calendario compacto (puntos con leyenda) y una barra fija con el resumen y Guardar. En pantallas angostas son dos pasos: «Seguir con las horas» y «Cambiar días», sin perder el borrador.
- «Nuevo lugar» y «Editar lugar» se abren en una ventana, sin mover el formulario de atrás. Tocar afuera solo la cierra si no hay nada escrito.
- Limpieza visual de «Agregar fechas»: con un editor abierto las tarjetas son una barra de pestañas con los mismos botones; el calendario no lleva cuadrícula ni puntos de horario habitual; cada tramo de horas es un bloque con su horario; reemplazar el horario habitual es una casilla bajo las horas.
- «Configurar horario» comparte el estilo de «Agregar fechas»: servicios como botones, semana sin cuadrícula con un bloque por tramo, y barra fija con el horario en palabras, lo que falta y Guardar. El aviso de reemplazo está en esa barra.
- «Bloquear tiempo» y el calendario de consulta usan el mismo estilo: barra de pestañas, sin cuadrícula, un bloque verde por tramo con sus minutos exactos y uno rojo «Bloqueado» por bloqueo. Las vacaciones se eligen en el calendario pequeño.
- Disponibilidad ya no tiene tarjetas al entrar: la barra de cuatro opciones es fija, también después de guardar o bloquear.
- «Agregar fechas» tiene tres pasos (servicio y lugar, días, horas): los números se ven siempre y el paso que se está usando lleva borde grueso y el número relleno. Los períodos muestran sus fechas exactas y siguen el mes en curso. La barra dice primero lo que sigue.
- Cada paso de «Agregar fechas» y «Crear evento grupal» es una sección con su tono (celeste petróleo, arena y menta); la que toca lleva borde petróleo.
- Al vencer la sesión la app sale sola a «Iniciar sesión», con un aviso, y oculta el contenido privado. Las páginas privadas sin sesión van directo al login.
- Servicios: catálogos como filtros arriba, una sección pastel por catálogo y una tarjeta por servicio con un solo «Editar» (duración y precio). Sin monto no hay precio; colones es la moneda inicial.
- Servicios: «Editar» incluye el nombre y hay un botón para eliminar con confirmación. Con citas próximas no se elimina. `ConfirmDialog` es la confirmación común de esta acción y de los bloqueos.
- Clientes: filtros «Todos» y «Bloqueados», búsqueda sin acentos y una tarjeta por persona. Bloquear pide el motivo en `ConfirmDialog`.
- Mi negocio: tres secciones pastel (`PanelSection`) para portada, ubicación y WhatsApp, con su estado a la vista y un enlace a la página pública.
- Estadísticas: ingresos, citas y clientes de ahora arriba; abajo un período con botones (semana, mes, mes pasado u otras fechas). «Este mes» cubre el mes completo, igual que las tarjetas.
- Suscripción y Mi perfil usan `PanelSection`. El perfil ya no repite nombre y correo: una sección de datos y otra de foto.
- Reservar un servicio (referencia de la propietaria: Calendario de Mac y iPhone y nuestra Agenda): una sola tarjeta con las horas del día en una sola columna (`TimeSlotPicker`, agrupadas por hora; en computadora se deslizan dentro de la tarjeta) y el mes al lado con círculo y puntos. Lleva los mismos botones Día, Semana y Mes de la Agenda (`BookingWeek`, `BookingMonth`): la semana muestra una columna por día o, si no caben, un día debajo del otro; el mes dice cuántos horarios tiene cada día y al tocarlo lo abre. Cambiar de vista conserva la hora elegida; las flechas saltan a donde hay horarios. La propietaria descartó dos turnos por fila: confunde. Debajo del mes, lo elegido, «Confirmar cita» y «Agregar una nota» plegada; en celular, los siete días de la semana van arriba de las horas y, al elegir hora, ese bloque queda fijo abajo. Se retiraron los tres pasos, los botones por mañana, tarde y noche, y el resumen aparte. Mis citas y la Agenda no cambian.
- Página pública del negocio: cada servicio abre sus horarios con un toque, agrupado por categoría. Ya no hay servicio preseleccionado ni resumen lateral.
- Explorar: búsqueda arriba, cantón solo tras elegir provincia y tarjetas con la portada (color, dibujo y frase) de cada negocio. Mis citas conserva su diseño por decisión de la propietaria.
- Notificaciones: una sección por día (Hoy, Ayer o la fecha) con los avisos en una sola lista; la hora de Costa Rica se dice una vez arriba.
- Portada de la app: la agenda digital en una pantalla, dentro de una escena fija (`DayScene`, imágenes propias en `public/portada`, receta en `design/brand/portada`). Al bajar pasa el día y se llena la semana; también se llena al mantener un botón, con un toque corto o con Enter. Con movimiento reducido sale llena y las etapas quedan como lista. Debajo, una demostración para reservar en un local (`LiveDemo`); la cita aparece en el panel del dueño. Después, la comparación entre un chat con horas de espera y la cita confirmada, cinco ventajas (clientes y calendario incluidos), la portada de prueba (`CoverBuilder`), los pasos para clientes y el cierre. No llama a la API ni guarda nada, usa datos inventados y rotulados, y solo enseña funciones que existen (sin recordatorios, pagos ni testimonios). Todas las secciones usan `.edge` como margen y `BigTitle` como título. Movimiento en `landing.module.css` (las cajas con `overflow-hidden` apagan `view()`: usar `overflow-clip`): nada se repite sin fin y, con movimiento reducido o sin `animation-timeline`, todo se ve completo. En celular, «Cómo funciona» y «Ayuda» salen de la cabecera; Ayuda sigue más abajo y en el pie.
- **Crear cuenta e Iniciar sesión** (referencia de la propietaria y auditoría con agentes, 2026-12-28): `AuthShell` es una tarjeta sobre fondo liso: panel petróleo con la frase y una sola cita de muestra, y el formulario con la etiqueta sobre cada campo; en celular, solo el formulario. La propietaria descartó aquí la tableta llena de citas, el florero, la cuadrícula del mes, el calendario en 3D y la agenda semanal a pantalla completa: pide algo simple, moderno y serio. Recuperar y cambiar la contraseña usan la misma tarjeta; el título cambia con cada resultado y «Pedir otro enlace» solo aparece cuando hace falta. El registro va en dos pasos (acceso; datos y aceptación), sin repetir la contraseña. El segundo paso es una entrada del historial, para que «Atrás» vuelva al primero; durante 500 ms no responde al puntero, para que un doble clic no marque la casilla legal. Los campos no son controlados y se leen del formulario, para no perder lo escrito antes de hidratar. Solo se pregunta a qué viene la persona si el enlace no lo dice, sin opción marcada. Con un correo ya registrado se ofrece iniciar sesión con él (`sessionStorage`, nunca en la URL). `Input` acepta `icon`: la etiqueta sigue siendo un `<label>` y sube al escribir. De la referencia no están «Continuar con Google» ni «Recordarme»: no existen en el servidor y no se dibujan controles que no funcionan. Al entrar sin un destino elegido, una cuenta con negocio va a su panel y las demás a Explorar; por eso ya no hay enlace para elegirlo. Privacidad y condiciones se aceptan con una sola casilla y un solo enlace a `/legal`, que muestra los dos textos (decisión de la propietaria); el servidor sigue guardando la versión de cada uno. La revisión legal debe confirmar que una aceptación conjunta basta.
- Ayuda: buscador, dos secciones (`PanelSection`: reservar y mis citas; mi cuenta y mi negocio) con preguntas que se abren al tocarlas, y WhatsApp a un lado. Respuestas más cortas. Se retiraron los filtros por tema y el contador fijo.
- Privacidad y Condiciones: una tarjeta de lectura con índice fijo al lado (en celular, «Ir a una sección»); las tablas se leen por filas en celular. Los textos y versiones de `app/lib/legal.ts` no cambiaron. `/legal` reúne los dos con el mismo diseño.
- Administración: seis secciones con icono en el menú y el número de pendientes. Inicio muestra lo que hay por atender; Pagos sigue tres pasos (registrar, comprobar, activar). Los cambios delicados quedan plegados, piden motivo y se confirman. Piezas en `app/components/admin/`; las acciones, los permisos y la API son los mismos.
- «Agregar fechas», paso 2 (2026-12-29): «Inicio y fin» aparece primero y ya elegido, con Desde y Hasta a la vista; «Días sueltos» queda al lado y los períodos pasan a una lista de atajos (en celular, debajo del calendario): hoy, mañana, esta semana, próximos 15 días, resto del mes y mes siguiente. «¿Algún día no atiendes?» va debajo del calendario. El calendario no retrocede a meses pasados.
- «Agregar fechas», paso 1 (2026-12-29): una sola línea y opcional; empieza en «Sin servicio definido» y «Sin lugar definido» y así se puede guardar (vale para todos los servicios activos). Las horas ocupan todo el alto del paso 3, sobre fondo blanco y siempre con medias horas, sin botón, escritas «2:00 pm» y con las completas más oscuras: el verde queda solo para lo marcado. Los eventos grupales siguen pidiendo servicio y lugar.
- En Disponibilidad, cada tipo tiene color e ícono propios en la leyenda, el mes, la semana y el día: habitual verde, individual petróleo, grupal azul (`group-*`) y bloqueo rojo (`blocked-*`).
- Reglas de iconos (editar lápiz, borrar basurero, bloquear círculo con línea) y de estados (confirmado verde, pendiente amarillo, cancelado naranja, bloqueado rojo): decisión de la propietaria del 2026-12-29, en CONSTITUTION.md y aplicadas en toda la app, incluidos los colores de estado de Mis citas.
- Horario habitual: servicio y lugar son opcionales, igual que en «Agregar fechas» (decisión de la propietaria). Una sola línea dice «Todos tus servicios, sin lugar definido»; «Cambiar» abre `ServicePicker` y el lugar.
- Disponibilidad dice siempre el modo (`ModeBadge`): «Modo vista» junto al título al mirar el calendario y «Modo edición» al cambiar algo.
- La pestaña Calendario de Disponibilidad es la misma Agenda (`AppointmentCalendar`, vista Día al entrar); ya no hay botón «Ver ocupación en Agenda». Los horarios configurados del día elegido se editan o quitan debajo, en una sección plegada, y los bloqueos también desde Bloquear tiempo.
- «Agregar fechas» y «Crear evento grupal» numeran sus tres secciones en el título, sin barra de pasos aparte (la PO la descartó). En «Agregar fechas», servicio y lugar son una línea con lo elegido y «Cambiar» para abrir las listas; en el evento grupal, que los exige, están a la vista en una fila.
- «Crear evento grupal» repite el mismo evento en varios días (sueltos, un período o un atajo), a la misma hora. Crea un evento por día con cupos propios y pide revisar antes de guardar. Editar sigue siendo de un día. Cambia el POST de `business-schedule` (API_CONTRACTS.md): revisión de German pendiente.
- «Configurar horario» sigue la referencia de la propietaria: semana con tramos claros y contorno, medias horas siempre visibles y, en pantallas anchas, un resumen «Horario configurado» que cambia mientras se edita (`WeekOverview`).
- El calendario del negocio marca el horario de atención en tono petróleo claro: texto en el mes, fondo en semana y día, y su lugar en la leyenda.
- Las acciones de Disponibilidad son pestañas (`Tab` en `AvailabilityPlanner`): Calendario, horario, fechas, evento grupal y bloqueo. Van en claro sobre una línea sutil; la elegida lleva fondo claro, letra gruesa y subrayado petróleo. En celular llevan el icono arriba y un nombre corto. Cambiar de pestaña no mueve la pantalla y, si hay un borrador, pregunta antes de descartarlo.

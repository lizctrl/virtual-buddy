# Rediseño integral UX/UI petróleo — 17/12/2026

## Entrega y aislamiento

Rama `codex/uxui-teal-redesign`, checkout `/Users/lizbethmontero/.codex/worktrees/uxui-teal/virtual-buddy`, creado desde `9f1a30a`. El checkout original y su índice no se modificaron. Se conserva la apertura de citas con clic simple que estaba pendiente en el original. No se realizaron commits, push, modificaciones a PR #15, operaciones Jira, cambios remotos, migraciones ni despliegues.

La solicitud directa de PO autoriza este rediseño y sustituye la paleta violeta previa y la regla de rama compartida para esta tarea. No se creó una clave Jira ficticia.

## Arquitectura y decisiones

Next.js 16.4.6, React 19, TypeScript y Tailwind v4 se conservan. Se leyeron las guías locales de CSS y fuentes de Next antes de editar. AppLayout sigue siendo el único shell; permanecen la consulta de sesión, rutas y protección de cambios sin guardar. Dashboard organiza nueve secciones con sus componentes existentes. Se reutilizan AppointmentCalendar, AgendaDay, BookingCalendar, AvailabilityPlanner, controles y diálogos existentes.

- Paleta aprobada centralizada en globals.css y escalas brand/neutral/success/warning/danger; eliminación de las utilidades violeta/índigo anteriores de la presentación.
- Inter variable local y Lucide mediante los wrappers AppIcon/NotificationIcon y los controles de contraseña/calendario.
- Brand compartido en shell y autenticación. SectionNavigation compartido por gestión y administración, con selección visible al redimensionar y scroll horizontal contenido en móvil.
- Navegación personal/negocio mediante enlaces a los recorridos existentes; no cambian permisos ni se crea otro tipo de cuenta.
- Hero petróleo con nombre real del negocio, tarjetas blancas, indicadores existentes, estados y monedas separados.
- Detalle de cita centrado en escritorio y adaptado a móvil; Escape y retorno de foco preservados.
- Se corrigieron el encabezado de servicio comprimido a 320px y el pequeño desbordamiento del selector de disponibilidad. No se alteró el motor de reservas.
- Favicon, iconos y tarjetas sociales renovados desde vectores propios; el prototipo no se usa como captura ni fuente de datos. Renderer reproducible en design/brand/render-teal.mjs.

## Cobertura de módulos existentes

| Área | Implementación adaptada |
|---|---|
| Dashboard y estadísticas | OwnerHome, métricas y filtros existentes |
| Agenda, reservas y grupos | AppointmentCalendar, AgendaDay, TimeGrid, WeekView, MonthGrid, AppointmentList y detalle |
| Clientes | BusinessModeration y confirmación de bloqueo |
| Catálogos y servicios | CatalogsServices, búsqueda, edición de precio/duración y formularios |
| Disponibilidad | AvailabilityPlanner, horario habitual, fechas, rangos, lugares, bloqueos y editor grupal |
| Negocio y suscripción | Selector compacto, BusinessLocation, OwnerHome subscription |
| Directorio y perfiles públicos | Explore, identidad, catálogo, selección y resumen |
| Reserva y confirmación | Servicio público, calendarios, horarios, resumen, errores y confirmación |
| Mis citas | Calendario compartido, navegación, filtros y descarga ICS existentes |
| Notificaciones y perfil | Inbox, estados, cuenta, edición y foto por URL existentes |
| Ayuda y autenticación | HelpCenter, LoginForm, RegisterForm y páginas |
| Activación y administración | BusinessActivation, BusinessOnboarding y panel Super Admin existente |
| Componentes generales | Controles, tablas, estados, diálogos, navegación y marca |

No se incorporaron módulos inexistentes, pagos reales, subida de imágenes ni sincronización automática. Las limitaciones funcionales previas siguen mostrándose honestamente.

## Pruebas ejecutadas

- Node **24.23.0**; dependencias instaladas con lockfile actualizado (Lucide e Inter).
- **439/439 pruebas frontend en 43 archivos**, incluidas nueve comprobaciones nuevas de contraste/cobertura. Se conservan las 430 anteriores; una expectativa de clase `text-slate-700` se adapta a `text-neutral-700`, manteniendo la comprobación de estado textual.
- Build Webpack de producción y TypeScript correctos, **43 páginas generadas**. No se modificó next.config para obtener ese resultado.
- ESLint: cero errores, una advertencia previa en commitlint.config.mjs.
- git diff --check correcto. Sin diferencias en app/api, app/lib, prisma o proxy.ts; agenda-events.ts solo cambia presentación de tonos.
- No se ejecutó la suite backend destructiva: no se cambió backend y no se autorizó preparar otra base para esta tarea.

La compilación inicial sin entorno falló por JWT_SECRET ausente en el checkout nuevo. Cargar --env-file directamente produjo una limitación del worker de Next. Se resolvió con un wrapper temporal que carga el entorno local al proceso padre, sin copiar secretos ni modificar .env. La base detectada usa 127.0.0.1; ninguna variable se registra en este informe.

## Verificación visual y límites

Se abrió el prototipo v4 en Chrome y se inspeccionaron dashboard y agenda. La aplicación compilada se revisó localmente; Inter efectivo se comprobó mediante estilos calculados.

El directorio conectado a la base local devuelve **P2022 (columna faltante)**. No se aplicó db:push ni se cambió la base. Por ello las verificaciones privadas y de datos completos se hicieron con un **proxy de QA visual aislado en 3168**, que sirve el frontend real e intercepta todas las APIs con fixtures sintéticos. Una banda visible indica «QA VISUAL / DATOS SINTÉTICOS / SIN BASE DE DATOS». Las escrituras reales se rechazan. La única confirmación probada fue simulada en memoria; no se envió correo ni se creó una cita real.

Administración conserva su guard de servidor: el acceso sin sesión sigue redirigiendo a login. Para inspeccionar su presentación y activación se usó un harness Vite temporal separado (3169), importando los componentes reales y simulando transporte/navegación; no se concedió Super Admin ni se cambió la autenticación del producto.

### Evidencia observada

- **1440 × 900 CSS**: dashboard, servicios, clientes, disponibilidad, estadísticas, suscripción, ubicación, directorio, perfil público, calendario/selección de horario y detalle individual/grupal.
- **320 × 844 CSS**: dashboard, servicios y formulario, disponibilidad/editor grupal, reserva/resumen/confirmación simulada, Mis citas, perfil, notificaciones, administración y activación. Documento sin desbordamiento horizontal global tras las correcciones observadas; las tablas semanales y navegación conservan desplazamiento local intencional.
- **768 × 900 CSS**: main desplazado ~805px, navbar top=0 y sidebar de 208px cubriendo la altura; sin overflow global. La vista de escritorio también mantiene el shell.
- Login inspeccionado en 390px y escritorio; ayuda en móvil con apertura/cierre de menú y cambio de ruta.
- Diálogo de cita: Escape cierra y restaura el foco al botón de detalles. Datos de capacidad/participantes y notas conservados.
- Navegación cliente → negocio público → servicio → horario → confirmación visual, sin datos reales.

Los tamaños se verificaron con innerWidth; se compensó el zoom existente de Chrome usando la capacidad viewport, sin cambiar el zoom del usuario, y se restauró el viewport al terminar.

### Accesibilidad

Contraste mínimo 4.5:1 comprobado para ocho pares de tokens de texto/acción/estado, estados textuales conservados, foco visible, labels/errors asociados, controles de teclado y diálogo con Escape/retorno de foco. Soporte de movimiento reducido y forced-colors. No se usó VoiceOver ni se afirma certificación integral WCAG 2.2 AA: resta una revisión humana de todos los recorridos y ayudas técnicas. También queda pendiente QA autenticada con backend/esquema sincronizados; el fixture visual no la reemplaza.

## Cómo revisar

- Aplicación real compilada: http://localhost:3167 (lecturas sujetas al estado de la base local).
- Recorrido visual con datos sintéticos: http://127.0.0.1:3168/dashboard.
- Componentes Admin/activación aislados: http://127.0.0.1:3169 y ?screen=activation.

Los servidores QA son temporales y no se incluyen en el bundle de producción. El informe distingue esa evidencia de una prueba real del backend. No publicar sin autorización y revisión del contrato/esquema de PR #15.

## Archivos modificados

- `AGENTS.md`
- `CONSTITUTION.md`
- `DESIGN_SYSTEM.md`
- `app/(app)/admin/page.tsx`
- `app/(app)/businesses/[id]/page.tsx`
- `app/(app)/dashboard/page.tsx`
- `app/(app)/explore/page.tsx`
- `app/(app)/notifications/page.tsx`
- `app/(app)/profile/page.tsx`
- `app/(app)/services/[id]/page.tsx`
- `app/apple-icon.png`
- `app/components/auth/BookingReturnNotice.tsx`
- `app/components/auth/LoginForm.tsx`
- `app/components/auth/RegisterForm.tsx`
- `app/components/calendar/AppointmentDownload.tsx`
- `app/components/calendar/AppointmentList.tsx`
- `app/components/calendar/BookingAvailabilityFeedback.tsx`
- `app/components/calendar/BookingCalendar.tsx`
- `app/components/calendar/BookingSlotList.tsx`
- `app/components/calendar/CalendarDateNavigation.tsx`
- `app/components/calendar/CalendarToolbar.tsx`
- `app/components/calendar/CurrentTimeLine.tsx`
- `app/components/calendar/DatePicker.tsx`
- `app/components/calendar/DateRangePicker.tsx`
- `app/components/calendar/MonthGrid.tsx`
- `app/components/calendar/TimeGrid.tsx`
- `app/components/calendar/TimePicker.tsx`
- `app/components/calendar/TimeSlotPicker.tsx`
- `app/components/calendar/WeekView.tsx`
- `app/components/calendar/WeekViewport.tsx`
- `app/components/dashboard/AgendaDay.tsx`
- `app/components/dashboard/AppointmentCalendar.tsx`
- `app/components/dashboard/AvailabilityPlanner.tsx`
- `app/components/dashboard/BusinessActivation.tsx`
- `app/components/dashboard/BusinessAvailability.tsx`
- `app/components/dashboard/BusinessLocation.tsx`
- `app/components/dashboard/BusinessModeration.tsx`
- `app/components/dashboard/BusinessOnboarding.tsx`
- `app/components/dashboard/BusinessSelector.module.css`
- `app/components/dashboard/CatalogsServices.tsx`
- `app/components/dashboard/OwnerHome.tsx`
- `app/components/dashboard/PersonalAppointmentNavigation.tsx`
- `app/components/dashboard/PersonalCalendarFilters.tsx`
- `app/components/dashboard/ScheduleBlocks.tsx`
- `app/components/dashboard/WeeklyHoursGrid.tsx`
- `app/components/dashboard/agenda-events.ts`
- `app/components/dashboard/panel-styles.ts`
- `app/components/dashboard/schedule-controls.tsx`
- `app/components/dashboard/schedule-editors.tsx`
- `app/components/directory/BookingQr.tsx`
- `app/components/directory/BusinessIdentity.tsx`
- `app/components/directory/PublicShare.tsx`
- `app/components/help/HelpCenter.tsx`
- `app/components/layout/AppLayout.tsx`
- `app/components/table/Datatable.tsx`
- `app/components/ui/AppIcon.tsx`
- `app/components/ui/Badge.tsx`
- `app/components/ui/Brand.tsx`
- `app/components/ui/Button.tsx`
- `app/components/ui/DiscardDraftDialog.tsx`
- `app/components/ui/Input.tsx`
- `app/components/ui/NotificationIcon.tsx`
- `app/components/ui/RequestFeedback.tsx`
- `app/components/ui/SectionNavigation.tsx`
- `app/components/ui/Select.tsx`
- `app/favicon.ico`
- `app/globals.css`
- `app/icon.png`
- `app/layout.tsx`
- `app/login/page.tsx`
- `app/not-found.tsx`
- `app/opengraph-image.png`
- `app/page.tsx`
- `app/register/page.tsx`
- `app/twitter-image.png`
- `design/brand/render-teal.mjs`
- `design/brand/teal-icon.svg`
- `design/brand/teal-social-card.svg`
- `package-lock.json`
- `package.json`
- `tests/accessibility.test.ts`
- `tests/design-theme.test.ts`

## Actualización posterior — esquema local resuelto

El 17/12/2026, por autorización específica posterior de PO, se sincronizó únicamente la base local conservando datos y se verificó login real, dashboard, directorio, slots y Mis citas en puerto 3167. Se mantiene el historial de pruebas con mocks anterior; no se transforma retrospectivamente en QA real. Ver ESQUEMA_LOCAL_REDIsENO_2026-12-17.md para copia, preservación y límites. Neon y PR #15 intactos.

## Seguimiento: recorrido real posterior

La limitación inicial de pruebas sin escrituras queda ampliada por la prueba posterior autorizada con PostgreSQL local. Ver [Pruebas reales Owner/cliente](PRUEBAS_REALES_OWNER_CLIENTE_2026-12-17.md): reserva 9408, cancelación, avisos, métricas y conservación de datos originales verificados. Las secciones anteriores conservan su alcance histórico; no describen el resultado final de esta prueba posterior.

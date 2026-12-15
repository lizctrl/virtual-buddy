# Auditoría previa — rediseño UX/UI (2026-12-15)

Realizada antes de editar código de este rediseño por principal y tres subagentes (producto/diseño, frontend perfil, UX research/QA). Petición expresa en adjunto de la propietaria. Rama codex/frontend-sprint-1, PR #15 remoto intacto. TimeGrid tiene clic simple pendiente previo; documentos/staging ajenos preservados.

## Arquitectura y datos efectivos

Next16.4.6 App Router, React19, TS, Tailwind4, CSS Modules y Geist configurada en layout; globals fuerza Arial y solo declara dos tokens. AppLayout compartido para rutas internas conserva sidebar/navbar desde768px y main con scroll propio. Calendarios de owner/Mis citas y disponibilidad pública reutilizan componentes; cliente API centralizado; sesión por cookie, motor transaccional y zona CR. No cambiar APIs, Prisma, auth, roles ni reglas para este rediseño.

Perfil público: nombre, descripción, cantón/provincia, catálogos y servicios publicados con nombre/duración. No expone fotos/banner/logo reales, precio, descripción de servicio, categoría comercial, profesionales ni horario general. No inventarlos ni modelarlos silenciosamente. Iniciales de BusinessIdentity son fallback visual. Categorías de catálogo son datos reales. Multiservicio VB-173/174 es backlog dependiente de contrato; no se presenta como disponible.

Reserva actual: servicio elegido por URL, slots reales, calendario, resumen, nota opcional y POST único que confirma automáticamente. Conserva contexto login/registro y recupera401/409/404/503, con estado de correo accepted/unconfigured/failed separado de cita. No aprobación owner. Sin WhatsApp automático ni sincronización de calendario. Bandeja cuenta total, no sin leer.

## Hallazgos

P0 conversión: perfil usa cover decorativo, etiqueta repetida y cuatro acciones de compartir antes del catálogo; servicios pequeños separados por categorías con amplias áreas vacías. No existe resumen de elección en el perfil. Capturas previas tomadas en navegador local con negocio9101/servicio9301.

P1 reserva: compartir y explicación de refresco dominan cabecera; calendario/resumen lateral solo a xl; largo scroll móvil hasta acción de confirmar. Falta señal clara de pasos aunque servicio ya está elegido. No añadir selector de profesional inexistente.

P1 sistema: paleta y radios repetidos como clases sueltas, secundarios pesados, marca azul frente a acciones índigo, Arial contradice Geist. No hay componente Card genérico que justifique crear uno. Reutilizar Input/Select/Button/RequestFeedback, incluidos ojo y buscador compacto recientes.

P1 navegación/páginas: Explorar tiene hero oscuro grande con decoración que desplaza resultados; perfil/notificaciones usan combinaciones de lavanda/bordes anidados frente al calendario blanco aprobado. Owner y cliente mantienen permisos actuales; diferenciar por contexto y textos, no roles nuevos.

## Plan de implementación

1. Tokens claros con superficie/canvas/texto/línea/marca/estados y radio/sombra/espaciado; pulir Button y AppLayout sin cambiar persistencia ni navegación.
2. Perfil compacto con identidad real, categorías útiles, catálogo que utiliza ancho y selección única ligada a resumen contextual y enlace existente a horarios. Agrupar compartir/copia/WhatsApp/QR en control compacto preservando funciones.
3. Reserva progresiva veraz: servicio elegido → fecha/hora → confirmar; cabecera concisa, resumen y acción claros, nota opcional y refresco secundario. Conservar handlers y contratos.
4. Reducir hero del directorio y alinear encabezados/superficies de páginas revisadas. No reconstruir pantallas fuera de su fricción real.
5. Pruebas frontendNode24, lint/TS y build aislado del servidor manual si necesario; revisión independiente UX/QA del diff. Navegador real para pantallas y flujo; fixture solo para ramas de error controladas con etiqueta explícita.

## Validación prevista

360/390/768/1024/1440/1920px (+320guard), teclado/foco, fechas CR, filtros/selección, datos largos, errores/vacíos, sharing/QR preservados. Scroll real main tablet/PC con sidebar/navbar presentes. Capturas antes/después y revisión visual. E2E reserva real solo en datos QA autorizados y registrar resultado/limpieza sin tocar citas existentes; mocks no acreditan base, entrega de correo o Preview. No VoiceOver, commit/push/merge/despliegue/Jira writes. No certificación WCAG sin evidencia completa.

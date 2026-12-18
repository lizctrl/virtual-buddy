# Prueba real Owner → cliente → Owner — 17/12/2026

## Entorno y alcance

Aplicación compilada del rediseño en http://localhost:3167, rama codex/uxui-teal-redesign. PostgreSQL real 127.0.0.1:5432/virtual_buddy, esquema local corregido en la tarea previa. Prueba por formularios de Chrome con cuentas locales existentes; ninguna API simulada en este recorrido. Sin Neon, cambios en PR #15, push, merge, despliegue ni nuevas concesiones de rol. No se ejecutó seed ni reset.

## Casos observados

| Paso | Resultado real |
| --- | --- |
| Login Owner con intención de negocio | German accede a Acme Studio y Barbería Don Juan. |
| Crear catálogo | QA rediseño 17 dic, id 9204; aviso Catálogo creado. |
| Crear servicio | QA recorrido real 17 dic, id 9304; 30 minutos, CRC 1000; aviso Servicio creado y enlace público. |
| Crear lugar mientras se configura disponibilidad | QA local rediseño, id 1; se conserva el servicio seleccionado y se asigna el nuevo lugar. |
| Publicar fecha concreta | Domingo 20/12/2026, 09:00–10:00 Costa Rica; configuración 1, slots 1/2; resumen previo de 2 turnos y ambos publicados. |
| Login cliente | Ana accede al directorio; el mismo login sin intención business lleva a explorar. |
| Página pública del negocio | Catálogo QA filtra y selecciona el servicio; enlace abre calendario real y muestra CRC 1000 por persona. |
| Elegir fecha/turno | Vista Mes → Día; tarjeta 09:00–09:30 seleccionada; resumen muestra lugar y horario CR; confirmar deshabilitado antes de seleccionar. |
| Confirmar | Reserva #9408 confirmada automáticamente; mensaje informa que el correo no está configurado. |
| Mis citas | Calendario mensual y Lista muestran servicio, negocio y Confirmada; una fila abre detalle, lugar y nota propia. Sin acciones de Owner. |
| Notificación cliente | Cita confirmada en bandeja real, con servicio/negocio/fecha. |
| Dashboard Owner | Reserva próxima de Ana; clientes con cita esta semana/mes=1, hoy=0; ingreso estimado mensual CRC 1000. |
| Agenda Owner | Lista muestra #9408; un clic abre detalle con cliente/contacto/nota y Cancelar cita. |
| Cancelar | Revisión explícita con Conservar reserva / Sí, cancelar reserva; solo #9408 pasa a Cancelada y se anuncia el resultado. |
| Métricas tras cancelar | Sin citas confirmadas; clientes con cita del mes=0 y desaparece CRC 1000 estimado. La actividad conserva la reserva creada. |
| Notificaciones de cancelación | Cita cancelada visible tanto en bandeja Owner como cliente. Un mismo aviso vinculado a la reserva se sirve a ambos según las reglas existentes. |
| Resultado cliente | Mis citas → Lista muestra #9408 Cancelada. |
| Liberación | Página real del servicio vuelve a mostrar 2 horarios el 20/12, desde 09:00. |
| Mi perfil | Datos reales de Ana; Editar datos abre nombre/apellidos/teléfono; nombre vacío impide guardar con Completa este campo. Se cancela edición sin alterar datos. |
| Panel cliente | Muestra Solicita activar tu negocio; no concede Owner ni Super Admin. No se envía solicitud comercial. |
| Cambio de negocio Owner | Selector cambia contexto a Barbería Don Juan y sus métricas sin reservas; retorno a Acme Studio. No se acredita una auditoría completa de aislamiento API por esta prueba visual. |

## Persistencia y conservación

Comprobación adicional de solo lectura con Prisma/psql, guardando host/puerto/base antes de conectar. Comparación de las columnas originales de todas las filas del respaldo privado anterior contra su estado actual: 7 citas, 6 aperturas anteriores, 2 negocios, 3 catálogos, 1 moderación, 9 notificaciones, 1 perfil, 3 servicios, 3 usuarios y 16 working_hours sin cambios. Las otras seis tablas previas estaban vacías. Se excluyen contadores de rate limit, que cambian con el tráfico. La comparación no afirma igualdad de columnas nuevas ausentes del respaldo.

Estado final QA conservado para revisión: catálogo 9204, servicio 9304, venue 1, configuración flexible 1, slots 1/2, cita 9408 cancelada, avisos 9810/9811. La cita guarda userId=9002, serviceId=9304, slotId=1, 2026-12-20T15:00Z–15:30Z, precio 1000 CRC y origen CLIENT_SELF_SERVICE. Totales finales: 3 usuarios, 2 negocios, 8 citas, 11 avisos, 1 lugar, 1 configuración flexible y 2 slots; cero platform role grants. No se borraron los datos QA.

Herramienta temporal de lectura: /private/tmp/vb-real-flow-evidence.cjs; salida sin secretos en /private/tmp/vb-real-flow-evidence.json. Respaldo privado previo: /private/tmp/vb-local-before-schema-lbuo3Z/before.dump. Ninguno se agrega a Git.

## Presentación y límites

- Escritorio: dashboard, servicios, disponibilidad, página pública, reserva, calendarios, detalle, notificaciones y perfil observados con datos reales.
- Móvil 390×844 CSS: página de reserva legible, sin overflow horizontal global (scrollWidth 375, innerWidth 390, scrollbar normal).
- Tablet 768×1024 CSS: sidebar 208px y navbar top=0 presentes; scrollWidth=innerWidth=768. Viewport temporal restaurado al finalizar.
- Sin errores de consola capturados en las lecturas realizadas. Algunas pestañas de automatización dejaron de responder a clics; el mismo control funcionó en pestaña nueva. No se atribuye como fallo de producto ni se oculta la limitación de la herramienta.
- Descarga .ics: se accionó el botón, pero la herramienta no devolvió ruta del archivo. Descarga e importación no acreditadas aquí. No se califica como error confirmado del producto.
- No se usó VoiceOver. No se certifica WCAG integral ni compatibilidad con otros navegadores.
- No se probaron en esta sesión: alta nueva de cuenta, pago/activación Super Admin, correo real, cambios de horario, sesión grupal con varios clientes, concurrencia, edición persistida de perfil/foto ni todos los módulos completos. El recorrido principal individual sí se completó; esto no equivale a aprobar todos los criterios del backlog.

No fue necesario modificar código fuente en esta fase. Las 439 pruebas frontend, build y tipos aprobados corresponden a la validación anterior del mismo código; no se repitieron por cambios exclusivamente documentales. La ventana final queda en Acme Studio, autenticada como Owner, puerto 3167.

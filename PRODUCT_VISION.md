# Visión del producto

## Objetivo

Virtual Buddy permite que un profesional publique cuándo y dónde atiende y que
sus clientes reserven de forma autónoma. La confirmación de cupo se realiza
con el motor de disponibilidad, preservando el aislamiento entre negocios.

Mercado inicial propuesto, Costa Rica. El primer lanzamiento aprobado por
la propietaria es un piloto acompañado. La expansión y el autoservicio
abierto requieren una decisión posterior.

## Usuarios y valor

- El cliente consulta servicios, lugares y turnos disponibles y confirma
  una cita con poca fricción.
- El dueño administra su negocio, servicios, agenda, disponibilidad y
  relación con clientes.
- La misma cuenta puede realizar ambas actividades.
- Los grupos comparten evento y cupos. Las reservas individuales consumen
  el tiempo del profesional.

El núcleo existente está inventariado en [AUDITORIA_APP.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/AUDITORIA_APP.md).
Las historias y sus criterios están en [PRODUCT_BACKLOG.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/PRODUCT_BACKLOG.md).
Las reglas efectivas están en [BUSINESS_RULES.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/BUSINESS_RULES.md).

## Primera oferta comercial propuesta

Autoagendamiento, agenda mensual y diaria, sesiones individuales y grupales,
lugares, horarios habituales y personalizados, perfil y avisos. La entrega
comercial exige correo verificado, soporte identificable, seguridad y
recuperación operativa. Estos gates figuran en
[PRODUCTION_CHECKLIST.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/PRODUCTION_CHECKLIST.md).

Cancelación autónoma, reprogramación visual y recuperación de cuenta se
priorizan para la primera versión estable. El piloto acompañado permite
diseñar un procedimiento manual, que todavía requiere responsable y
condiciones aprobadas. Esa elección no cierra los P0 de seguridad.

## Medición propuesta

Medir conversión de visita a reserva, reservas exitosas frente a conflictos,
tiempo de configuración del dueño, fallos de correo, solicitudes de soporte
y tiempo de resolución. Falta instrumentación que acredite estos indicadores.
No se asignan metas de conversión o disponibilidad sin una medición inicial.

Pagos, empleados y suscripciones se mantienen en el backlog futuro.
La administración global es una propuesta de permisos mínimos y requiere
aprobación según [USER_ROLES_PERMISSIONS.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/USER_ROLES_PERMISSIONS.md).

## Límites y decisiones

El modelo actual representa una cuenta dueña como un profesional.
Las reglas sobre cancelaciones, precios, asistencia y cambios de identidad
se mantienen como propuestas hasta su aprobación. Las decisiones se
centralizan en [DECISION_LOG.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/DECISION_LOG.md).

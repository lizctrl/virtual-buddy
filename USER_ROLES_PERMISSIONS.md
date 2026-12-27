# Roles y permisos

## Permisos actuales

Cliente y dueño son capacidades de la misma cuenta. No existe una columna
de rol global ni se añadió un rol administrativo en este bloque.

| Operación | Anónimo | Cliente autenticado | Dueño del negocio | Cuenta ajena |
| --- | --- | --- | --- | --- |
| Directorio y oferta publicada | Sí | Sí | Sí | Sí |
| Reservar un turno disponible | Requiere ingreso | Sí, salvo bloqueo | Sí como cliente | Sí como cliente |
| Consultar citas | No | Solo propias | Las de sus negocios y sus propias citas | Solo propias |
| Cancelar o reprogramar | No | Cancela citas propias hasta su inicio; reprogramar pendiente | Sí en sus negocios | No |
| Configurar servicios, horarios y lugares | No | Solo si además es dueño | Solo propios | No |
| Consultar horarios internos | No | Solo si es dueño | Solo propios | No |
| Ver contactos del cliente | No | Sus datos | Clientes de sus citas bajo la consulta autorizada | No |
| Consultar notas de cita | No | Propias en calendario personal | Agenda autorizada del negocio | No |
| Bloquear clientes | No | No | Clientes relacionados con su negocio | No |
| Perfil | No | Solo propio | Solo propio | No |
| Notificaciones | No | De sus citas | De citas de sus negocios | Solo autorizadas |
| Administrar plataforma | No | No | No | No |

Las escrituras mantienen la autorización en los handlers. Proxy agrega
controles de origen y correlación, y no sustituye las comprobaciones de sesión.

Fuentes principales, app/lib/auth.ts, app/lib/booking.ts, rutas de usuario,
perfil, reserva, moderación y horarios. Las pruebas relevantes están en
tests/isolation.test.ts y tests/production-security.test.ts.

## Propuesta de administración global

Requiere aprobación D-07 antes de introducir roles, tablas o rutas.

| Capacidad propuesta | Acceso mínimo | Restricción y registro |
| --- | --- | --- |
| Soporte | ID de cuenta, negocio, estado técnico y referencia de incidencia | Sin notas, contraseñas, tokens ni historial completo de citas |
| Operación técnica | Salud, métricas agregadas y eventos técnicos redactados | Sin datos clínicos o notas de clientes |
| Moderación de plataforma | Revisar reporte concreto y estado público del negocio | Motivo, actor y trazabilidad. No exportación masiva |
| Gestión futura de planes | Plan, vigencia y referencia de facturación | Separada del soporte y de contenido privado |
| Acceso excepcional | Temporal, acotado a una incidencia y aprobado | Expiración, motivo y auditoría. Nunca acceso permanente indiscriminado |

Antes de implementar se deben definir invitaciones, autenticación reforzada,
quién concede permisos y revisión periódica. Un administrador de plataforma
no debe heredar automáticamente acceso a todas las notas o contactos de clientes.

Los reportes de métricas usarán agregación y minimización. La propuesta no
habilita impersonación, lectura de contraseñas ni envío de mensajes por cuenta
de los usuarios.

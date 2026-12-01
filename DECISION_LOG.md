# Registro de decisiones

Fecha de referencia del bloque, 30 de noviembre de 2026.
El estado aprobado corresponde a instrucciones expresas. Una recomendación
técnica no equivale a autorización de gasto, publicación o cambios de datos reales.

| ID | Decisión | Estado | Motivo y consecuencia |
| --- | --- | --- | --- |
| D-01 | Primer lanzamiento como piloto acompañado | Aprobado por la propietaria en este bloque | Recuperación y cancelación autónoma siguen priorizadas. Soporte manual necesita responsable y condiciones |
| D-02 | Rate limiting mediante PostgreSQL | Implementado bajo la nueva instrucción expresa del sprint backend | Tabla aditiva ensayada en base nueva, creada en la base local y verificada entre dos instancias; sin despliegue |
| D-03 | Actualizar Next a 16.4.6 y Vitest a 4.1.12 | Ejecutado bajo autorización de remediar P0 | Build y 22 pruebas pasan. Se mantiene arquitectura |
| D-04 | Baseline y migraciones versionadas | Propuesta preparada, pendiente de aprobación | prisma/proposals/0001_baseline.sql describe el esquema anterior al limitador y CHECK de correo. Regenerar antes de aprobar; no se aplicó a bases existentes |
| D-05 | Remediar transitivas sin migrar Prisma | Ejecutado y verificado localmente | Overrides acotados de @prisma/config y actualizaciones compatibles de tooling; audit completo final cero; Prisma 6.19.3 se mantiene |
| D-06 | Cancelación, recuperación, precios y asistencia | Reglas pendientes | Se proponen historias y casos en el backlog. No se inventan plazos, moneda operativa ni permisos adicionales |
| D-07 | Administración global de mínimo privilegio | Diseño pendiente de aprobación | USER_ROLES_PERMISSIONS.md limita soporte y operación. No se añadieron roles globales |
| D-08 | Proveedor, dominio, correo y monitoreo externos | Pendiente de contratación o credenciales | No se incurrió en costes ni se publicó la aplicación |
| D-09 | Node 24 como objetivo de CI | Comprobado localmente; CI remota pendiente | Node 24.23.0 ejecutó build y suite; .nvmrc=24 y engines >=22.12.0 |
| D-10 | Mantener historial de auditoría | Adoptado | AUDITORIA_APP.md conserva sus resultados históricos. El avance posterior se registra en RELEASE_PLAN.md y TEST_PLAN.md |

## Decisión actual D-02

Una tabla compartida entre las instancias de aplicación, con clave derivada y
hash de identificadores, ventana, contador y caducidad. Incremento atómico,
expiración y limpieza acotada. Evitar IP o correo en texto plano y no confiar
en cabeceras de IP recibidas directamente sin validar el proxy de confianza.

Las políticas de login, registro, reserva y consulta deben definir umbrales,
respuesta 429, Retry-After y comportamiento ante caída del almacenamiento.
La revisión debe probar dos instancias y evitar eludir el límite mediante
cambios de mayúsculas del correo. Se aplicó primero en una base exclusiva
bajo la instrucción actual de implementarlo. El sprint completó ese ensayo y comprobó dos procesos HTTP; detalles y configuración en BACKEND_SPRINT.md.

## Procedimiento propuesto D-04

La propuesta SQL se generó desde schema.prisma usando migrate diff desde
vacío y se añadió el CHECK de correo. No forma parte de prisma/migrations.

Tras aprobación se debe aplicar en una base nueva y verificar paridad,
ensayar el baseline de una copia de datos existentes, comprobar duplicados
y decidir cómo registrar la migración ya aplicada. El uso de migrate resolve
sobre una base existente requiere comprobación previa del esquema y
autorización específica. No se debe ejecutar el SQL CREATE completo sobre
una base que ya contenga las tablas.

## Próximas aprobaciones

- Autorizar el ensayo de baseline D-04 sobre bases nuevas y copias.
- Revisar de nuevo advisories al preparar cada release; D-05 quedó remediado en este sprint.
- Aprobar responsables y condiciones del soporte del piloto.
- Aprobar D-07 antes de cualquier rol global.
- Configurar proxy confiable, verificar cuotas en staging y programar limpieza física de contadores antes de tráfico sostenido.

# Virtual Buddy

Autoagendamiento para profesionales y negocios de Costa Rica. Una cuenta
puede administrar negocios y reservar servicios como cliente.

**¿Es tu primera vez aquí?** Empieza por la
[guía para desarrolladores](docs/GUIA_PARA_DESARROLLADORES.md).

## Documentación de producto

- [Visión](PRODUCT_VISION.md)
- [Backlog y criterios por historia](PRODUCT_BACKLOG.md)
- [Reglas de negocio](BUSINESS_RULES.md)
- [Roles y permisos](USER_ROLES_PERMISSIONS.md)
- [Plan de release](RELEASE_PLAN.md)
- [Checklist de producción](PRODUCTION_CHECKLIST.md)
- [Plan y evidencia de pruebas](TEST_PLAN.md)
- [Decisiones](DECISION_LOG.md)

La auditoría original se conserva en [AUDITORIA_APP.md](AUDITORIA_APP.md).
Su roadmap se consulta en [ROADMAP_IMPLEMENTACION.md](ROADMAP_IMPLEMENTACION.md).
El avance posterior se registra en los documentos de producto.

## Desarrollo local

Requiere PostgreSQL local, Node 24 y npm. `.nvmrc` fija Node 24, la misma
versión que usa la CI (`nvm use`, o `nvm use 24` con nvm-windows, que no lee
`.nvmrc`); `package.json` admite como mínimo Node 22.12. Usa `npm ci` y no
`npm install`: instala exactamente lo que fija `package-lock.json` sin
modificarlo. La ejecución remota de la CI sigue pendiente.

1. Ejecutar `npm ci`.
2. Copiar `.env.example` a `.env` y configurar la conexión local y un
   `JWT_SECRET` aleatorio propio. Las variables reales están excluidas de Git.
3. Ejecutar `npm run db:generate`.
4. En una base local propia de desarrollo, revisar el esquema y ejecutar
   `npm run db:push`, `npm run db:constraints` y `npm run db:rate-limits`
   (idempotente; crea la tabla de límites si se usa sin `db:push`).
5. Ejecutar `npm run dev` y abrir http://localhost:3000.

npm run db:seed crea fixtures de desarrollo con credenciales conocidas.
Úsalo únicamente en una base local de demostración.
El flujo de migraciones de producción está pendiente de aprobación y ensayo,
según DECISION_LOG.md. La propuesta SQL está en prisma/proposals y no se
ejecuta automáticamente.

## Verificaciones

- npm run lint
- npm run build -- --webpack
- npx tsc --noEmit
- npm test

La suite vacía las tablas de la base de pruebas. TEST_DATABASE_URL debe
apuntar a una base local nueva y exclusiva con sufijo _test. Si no se indica,
Vitest deriva la conexión de DATABASE_URL añadiendo _test al nombre.
Confirma el destino antes de ejecutar las pruebas.

## Correo y publicación

La reserva se confirma antes de solicitar el envío a Resend.
RESEND_API_KEY y BOOKING_EMAIL_FROM habilitan el envío.
Configurar una clave no acredita entrega. El checklist exige comprobar ambos
destinatarios, remitente y resultado de entrega.

El primer lanzamiento aprobado es un piloto acompañado. La publicación,
contratación de servicios y uso de datos reales requieren autorización.
Consulta los bloqueantes abiertos en PRODUCTION_CHECKLIST.md.

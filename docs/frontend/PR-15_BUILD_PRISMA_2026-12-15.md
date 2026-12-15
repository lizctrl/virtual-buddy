# PR #15 — generación de Prisma en build

El push autorizado publicó fb98b29 en codex/frontend-sprint-1. Vercel falló en deployment 3HEcexMLcjKPx3w6MZhkVKU2cq51: TypeScript no encontraba plan, ownerAuthorization, subscription, priceAmount ni currency en PrismaClient. El build reutilizó un cliente que no correspondía al esquema actual.

Corrección: package.json añade prebuild con prisma generate. npm lo ejecuta antes de next build, incluso cuando las dependencias proceden de caché. No cambia versiones ni aplica SQL, db push, migraciones o permisos remotos.

Validación: npm run build -- --webpack con Node 24 y entorno QA local, incluyendo prebuild, compilación, TypeScript y generación de páginas, finalizó correctamente. Log local /private/tmp/vb-pr15-prebuild-verified.log. La suite frontend vigente pasó 430 pruebas. Verificación remota del siguiente head pendiente de completar en esta publicación.

La base compartida requiere revisión coordinada del esquema comercial 0002 y precios 0003; generar el cliente no migra la base. No aprobar ni integrar basándose solo en un build verde.

# Corrección del esquema local — 17/12/2026

## Autorización y destino

PO autorizó corregir PostgreSQL local para iniciar sesión y revisar el rediseño con datos persistidos. Destino verificado antes de escribir: `127.0.0.1:5432/virtual_buddy`, PostgreSQL 18.6. Neon, PR #15, ramas remotas y despliegues no se tocaron. La configuración .env original se cargó solo en el proceso y no se modificó ni copió.

## Causa y operación

El esquema local no contenía campos comerciales, origen de reserva ni precios que ya esperaba Prisma: users.createdAt, businesses.createdAt/pilotAccess, appointments.origin/priceAmount/currency, services.priceAmount/currency y siete tablas comerciales.

1. Diff de Prisma inspeccionado: únicamente aditivo. No reset, truncado, aceptación de pérdida de datos ni seed.
2. Copia custom de PostgreSQL creada y comprobada con pg_restore --list: `/private/tmp/vb-local-before-schema-lbuo3Z/before.dump`, 93.985 bytes, archivo 0600 y directorio 0700. La copia incluye usuarios, hashes y datos privados; no está en Git. No se ensayó restore.
3. Aplicados los SQL existentes `prisma/proposals/0002_commerce.sql` y `0003_service-pricing.sql`, retirando sus BEGIN/COMMIT internos para ejecutarlos en una sola transacción con lock_timeout=5s y statement_timeout=90s. Se bloquearon las tablas previas y se verificó cantidad y huella de sus columnas originales antes de confirmar; un cambio habría abortado la transacción.
4. Los dos negocios existentes quedan en piloto; el default para nuevos sigue false. Las citas anteriores mantienen origen LEGACY_UNKNOWN y precio/moneda nulos. No se crearon roles, autorizaciones, pagos ni suscripciones.
5. db push completado sin flags destructivos: base ya sincronizada. Prisma Client 6.19.3 regenerado y servidor local del rediseño reiniciado.

## Resultados comprobados

- Diff final: migración vacía, sin diferencias de esquema.
- Datos conservados en 16 tablas: usuarios 3, negocios 2, citas 7, servicios 3, catálogos 3, notificaciones 9, horarios semanales 16, aperturas anteriores 6, moderaciones 1, perfiles 1; restantes tablas previas vacías. request_rate_limits se excluye de huellas por tráfico normal.
- Restricciones presentes: users_email_lowercase, services_price_pair, appointments_price_pair, owner_authorizations_businessId_userId_fkey.
- Cuenta owner documentada existente y activa; contraseña de prueba comprobada sin modificarla. No se imprimió su hash. Cero concesiones de plataforma.
- Inicio de sesión real por formulario en `http://localhost:3167/login?intent=business` correcto; dashboard muestra German y Acme Studio/Barbería Don Juan, sin banda QA ni API simulada.
- Directorio real carga los dos negocios; servicio 9301 devuelve horarios reales y Mis citas carga sin error de lectura. No se creó ni canceló ninguna reserva ni se envió correo durante la verificación.
- La interacción interna de las pestañas no se acreditó en esta comprobación; se verificaron lecturas mediante navegación a rutas y la sesión real. No sustituye el recorrido manual completo.

## Uso

Abrir `http://localhost:3167/dashboard`. Cuenta de desarrollo documentada: owner@virtualbuddy.test; contraseña sin cambios respecto al seed/documentación existente. Usar puerto 3167 para pruebas con PostgreSQL local. El puerto 3168 sigue siendo únicamente QA visual simulado y no valida contraseñas reales.

Sin cambios de código fuente, schema.prisma, APIs, permisos, commits, push, merges ni configuración remota en esta tarea. Evidencia y notas locales actualizadas en el checkout aislado del rediseño; los pendientes del checkout original permanecen intactos.

## Seguimiento: recorrido real posterior

La limitación inicial de pruebas sin escrituras queda ampliada por la prueba posterior autorizada con PostgreSQL local. Ver [Pruebas reales Owner/cliente](PRUEBAS_REALES_OWNER_CLIENTE_2026-12-17.md): reserva 9408, cancelación, avisos, métricas y conservación de datos originales verificados. Las secciones anteriores conservan su alcance histórico; no describen el resultado final de esta prueba posterior.

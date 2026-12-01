# Checklist de producción

Estado actual, publicación bloqueada. Piloto acompañado aprobado como modalidad.
Cada casilla exige evidencia del entorno que se publicará.

## Código y seguridad

- [x] Código previo consolidado en a2292d8 al iniciar este bloque.
- [x] Next 16.4.6 y Vitest 4.1.12 instalados y verificados localmente.
- [x] Lecturas antiguas de servicios alineadas con publicación activa.
- [x] Horarios internos y detalles limitados a dueño.
- [x] Entradas malformadas de login y registro rechazadas con 400.
- [x] Duplicados concurrentes de registro gestionados.
- [x] sortBy inválido de notificaciones rechazado con 400.
- [x] Guard de origen, request ID y cabeceras comprobados en instancia local.
- [ ] Validación completa y límites de cuerpos de todos los CRUD.
- [ ] Rate limiting distribuido, pendiente por D-02.
- [ ] Evaluación o remediación aprobada de cuatro alertas altas de Prisma.
- [ ] Revisión de sesiones, recuperación y política de contraseñas.
- [ ] Cabeceras y origen validados detrás del proxy del dominio real.
- [ ] CSP de scripts y recursos evaluada. La política actual cubre frame-ancestors, base-uri y object-src.

## Datos y plataforma

- [ ] Baseline aprobado y ensayado. SQL preparado como propuesta.
- [ ] Migraciones versionadas verificadas en base vacía y copia representativa.
- [ ] PostgreSQL de staging y producción separados, TLS, permisos y pooling.
- [ ] Backup automático acreditado.
- [ ] Restauración de prueba con RPO y RTO aprobados.
- [ ] Secretos por entorno y responsable de rotación.
- [ ] Runtime objetivo verificado en runner limpio.
- [ ] Dominio y HTTPS configurados y autorizados.
- [ ] Exclusión de fixtures y credenciales de desarrollo.

## Comunicaciones y soporte

- [ ] Remitente y DNS de Resend verificados.
- [ ] Correo recibido por dueño y cliente en buzones autorizados.
- [ ] Seguimiento de fallos y reintento controlado.
- [ ] Canal de soporte y responsable del piloto.
- [ ] Procedimiento manual de cancelación y recuperación aprobado.
- [ ] Política de notas, privacidad y condiciones revisadas.
- [ ] Monitoreo externo y alarma de prueba.
- [ ] Runbook de incidente y rollback ensayado.

## Calidad y aceptación

- [x] 22 pruebas locales aprobadas en base exclusiva.
- [x] Build webpack y TypeScript aprobados.
- [x] ESLint sin errores, con siete advertencias anteriores.
- [x] Regresión HTTP de reserva, grupos, moderación y perfil comprobada.
- [ ] CI ejecutada en GitHub. Workflow preparado.
- [ ] Instalación limpia npm ci verificada en CI.
- [ ] Build predeterminado del proveedor verificado.
- [ ] E2E automatizada de navegador en staging HTTPS.
- [ ] Pruebas de carga, dos instancias y esperas del pool.
- [ ] Revisión móvil, escritorio, teclado y lector de pantalla de la versión final.
- [ ] Aprobación explícita de publicación.

Los resultados locales están en [TEST_PLAN.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/TEST_PLAN.md).
Los pasos de release y operación están en [RELEASE_PLAN.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/RELEASE_PLAN.md).
La aprobación del piloto no equivale a aprobar su publicación.

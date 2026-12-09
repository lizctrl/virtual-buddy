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
- [x] Frontera común de JSON/tipos/IDs y límite 64 KiB en v1; validación semántica propia conservada.
- [x] Rate limiting PostgreSQL probado entre dos procesos locales; D-02 autorizado por sprint.
- [ ] Proxy confiable y cuotas de rate limiting verificados en staging; limpieza física programada.
- [x] Transitivas corregidas; npm audit completo final cero vulnerabilidades.
- [x] 2026-12-01: alerta nueva crítica en `cross-spawn` (transitiva de `eslint`, solo desarrollo; inyección de comandos en Windows) corregida con `npm audit fix` sin `--force` (7.0.6 → 7.1.2). `npm audit` completo vuelve a cero. El paso de CI `--audit-level=high` falla con cualquier alerta alta o crítica.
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

- [x] 34 pruebas locales en base nueva exclusiva; incluye aislamiento, grupos y límites concurrentes.
- [x] Build predeterminado Turbopack y tipos aprobados con Node 24.23.0.
- [x] ESLint sin errores, con una advertencia heredada en commitlint.
- [x] Regresión HTTP de reserva, grupos, moderación y perfil comprobada.
- [ ] CI ejecutada en GitHub. Workflow preparado.
- [ ] Instalación limpia npm ci verificada en CI.
- [ ] Build predeterminado del proveedor verificado.
- [ ] E2E automatizada de navegador en staging HTTPS.
- [x] Dos instancias locales comparten presupuesto de rate limiting.
- [ ] Pruebas de carga y esperas del pool en infraestructura objetivo.
- [ ] Revisión móvil, escritorio, teclado y lector de pantalla de la versión final.
- [ ] Aprobación explícita de publicación.

Los resultados locales están en [TEST_PLAN.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/TEST_PLAN.md).
Los pasos de release y operación están en [RELEASE_PLAN.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/RELEASE_PLAN.md).
La aprobación del piloto no equivale a aprobar su publicación.

Evidencia posterior del sprint: [BACKEND_SPRINT.md](BACKEND_SPRINT.md); contratos: [API_CONTRACTS.md](API_CONTRACTS.md). npm ci también pasó localmente; runner remoto y build del proveedor continúan pendientes.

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
- [x] 2026-12-09 (VB-13): `npm audit` completo y `--omit=dev` siguen en cero. Riesgo de las dependencias desactualizadas evaluado abajo.
- [ ] Revisión de sesiones, recuperación y política de contraseñas.
- [ ] Cabeceras y origen validados detrás del proxy del dominio real.
- [ ] CSP de scripts y recursos evaluada. La política actual cubre frame-ancestors, base-uri y object-src.

### Evaluación de dependencias desactualizadas (2026-12-09, VB-13)

Lectura de `npm outdated` en `main` 8105fca. Ninguna tiene alerta de
seguridad, así que no se sube ninguna en este ticket (el alcance pide evitar
actualizaciones innecesarias). Cualquier alerta alta o crítica nueva rompe CI y
se evalúa entonces, nunca con `npm audit fix --force`.

| Paquete | Instalada → última | Riesgo de quedarse | Por qué no se sube ahora |
|---|---|---|---|
| next, eslint-config-next | 16.4.6 → 16.5.1 | Bajo: minor, sin alerta | Cambio de runtime; subir en un ticket propio con regresión completa |
| react, react-dom | 19.2.8 → 19.3.1 | Bajo: minor, sin alerta | Igual; va junto a Next |
| tailwindcss, @tailwindcss/postcss | 4.3.3 → 4.3.5 | Bajo: patch de herramienta | Sin necesidad; entra con el próximo `npm update` |
| @commitlint/* | 21.2.3 → 21.3.0 | Nulo: solo hook local | Sin necesidad |
| @types/react, @types/react-dom | 19.2 → 19.3 | Nulo: solo tipos | Van junto a React 19.3 |
| prisma, @prisma/client | 6.19.3 → 7.10.1 (8 en RC) | Bajo mientras 6.x reciba parches | Mayor: cambia generador, configuración y adaptadores; necesita su propio ticket y ensayo de migración |
| typescript | 5.9.3 → 7.0.2 | Bajo: solo compilación | Mayor (compilador nuevo); revisar compatibilidad de Next y del lint |
| eslint | 9.39.5 → 10.16.0 | Bajo: solo desarrollo; ESLint 9 avisa fin de soporte | Esperar a que eslint-config-next declare soporte de ESLint 10 |
| vitest | 4.1.12 → 5.1.2 | Bajo: solo pruebas | Mayor; sin necesidad |
| @types/node | 20.19 → 26.6 | Bajo: los tipos son de Node 20 y el runtime es Node 24 (`.nvmrc`, CI) | Alinear a `^24` en un cambio aparte; puede exponer tipos nuevos |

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

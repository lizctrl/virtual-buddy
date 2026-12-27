# Validación comercial P0

## Entorno y alcance de evidencia

Las pruebas de servidor utilizan una base nueva y desechable en localhost cuyo
nombre termina en `_test`. `vitest.config.ts` ejecuta `prisma db push` y las
restricciones de correo; `isolation.test.ts` trunca todas las tablas. Nunca usar
la base de desarrollo, una base compartida ni una URL remota para estas suites.
La suite frontend excluye expresamente `commercial.test.ts`.

La mera existencia de estas pruebas no acredita su ejecución. Los resultados,
fecha, comando y base aislada se registran al terminar la validación. Los mocks
de sesión permiten ensayar contratos de handlers; la comprobación del rol y
permisos comerciales debe consultar filas reales, incluso con una sesión
obsoleta o manipulada.

## Escenarios de seguridad

- Anónimo: las operaciones comerciales privadas responden 401. Cliente y owner
  reciben 403 al intentar administración, pagos o activación de suscripciones.
- Registro y actualización propia no permiten asignar un rol, autorizarse ni
  activar una suscripción mediante campos adicionales.
- Un administrador revocado en la base pierde acceso con la misma cookie.
- Un owner con dos negocios autorizados accede a ambos, pero no a un tercero.
  Una autorización de cuenta no debe habilitar automáticamente otros negocios.
- La solicitud pertenece a la sesión; el cliente no puede consultar ni editar
  la de otra cuenta manipulando IDs.
- Activación, pago y auditoría deben persistirse de forma coherente. Repetir una
  operación o enviarla simultáneamente no duplica pagos ni autorizaciones.
- Un fallo durante activación revierte la operación completa.
- El vencimiento es exclusivo: si `now >= periodEnd`, no se admiten nuevas reservas.
  El control se repite dentro de la transacción de reserva. Una respuesta antigua
  de disponibilidad no concede derecho a reservar tras suspensión o vencimiento.
- Revocar permisos o vencer no elimina reservas ni las cancela automáticamente.
  El historial personal del cliente permanece accesible bajo su autorización.
- Errores de validación producen 4xx y nunca filtran errores Prisma, secretos,
  hashes ni datos de otra organización.

## Metodología de indicadores

Toda cifra debe declarar su fuente y período. El intervalo temporal se expresa
como `[desde, hasta)` y se presenta en la zona horaria del negocio; actualmente
la aplicación utiliza Costa Rica. Un cero verificado se distingue de un dato
desconocido.

El resumen del Owner delimita los días a medianoche de Costa Rica. El resumen
comercial del Super Admin usa días UTC para los filtros de cobros y reservas;
MRR y ARR representan el instante actual, aunque se filtre un período de caja.
La tendencia de cobros usa los seis meses UTC hasta el instante actual exclusivo.

- Pagos de Virtual Buddy: sumar exclusivamente pagos verificados registrados,
  agrupados por moneda; los pendientes no son ingresos cobrados.
- MRR: importe recurrente de suscripciones vigentes normalizado por período y
  agrupado por moneda. ARR equivale a MRR×12; no son cobros bancarios efectivos.
  No sumar monedas distintas sin conversión aprobada.
- Negocios activos, autorizaciones y vencimientos: usar registros comerciales
  reales y límites temporales, sin equiparar `Business.state` a pago vigente.
- Reservas: contar filas autorizadas según estado y período declarado; una
  sesión grupal y sus participantes requieren definiciones distintas.
- Ingresos estimados del Owner: no disponibles mientras falten precios verificables
  y su moneda. El inventario no representa el precio de servicios.
- Reservas autónomas: solamente registros con origen explícito. El histórico
  sin origen queda desconocido y no se convierte automáticamente en autónomo.
- Reservas fuera de horario y tiempo ahorrado: no disponibles sin horarios
  históricos y una metodología acordada. Nunca deducirlos de horarios actuales.
- Crecimiento de usuarios: solo fechas de creación fiables; una fecha añadida
  al migrar no representa el registro histórico del usuario.

## Recorrido manual

Registrar cliente → solicitar negocio → revisar solicitud como Super Admin →
registrar/verificar pago → activar → entrar como Owner → configurar/publicar →
consultar enlace público/QR → reservar como cliente → comprobar agenda e
historial → vencer/suspender → intentar nueva reserva con disponibilidad
previamente cargada → comprobar rechazo y conservación de citas existentes.

Repetir escritorio, tablet y móvil; comprobar foco, etiquetas, errores, estados
vacíos y navegación persistente desde 768 px CSS. Las comprobaciones con navegador
y las pruebas de integración se documentan separadamente.

## Comprobaciones estáticas del agente de QA — 2026-12-15

- Node 24.23: `tsc --noEmit` finalizado con código 0 después de incorporar las
  18 pruebas comerciales, sus fixtures y las rutas nuevas.
- ESLint focalizado sobre las pruebas comerciales, helper, fuzz, aislamiento,
  seguridad, backend y configuración frontend: código 0 sin advertencias.
- La primera solicitud de ejecución de integración del agente fue abortada
  durante la aprobación; no produjo sesión ni resultados verificables. La
  ejecución de integración y el registro de su evidencia se coordinan con el
  agente principal para evitar procesos simultáneos sobre la misma base.

## Resultado ejecutado por root

2026-12-15: 18 pruebas comerciales aprobadas; 58 pruebas backend únicas entre todas las suites. Frontend421/421 en Node24; buildWebpack43páginas, TS0 y lint0errores (una advertencia anterior). Ensayo SQL y comparación Prisma correctos en base nueva aislada. Recorridos Chrome y limitaciones: COMMERCIAL_DASHBOARDS_P0_2026-12-15.md. Ninguna base compartida migrada.

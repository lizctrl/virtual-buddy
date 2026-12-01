# Definition of Done — propuesta de trabajo Jira VB

**Estado:** la organización del backlog fue aprobada y aplicada. Este DoD queda como referencia de aceptación; ningún ticket fue cerrado por ello. Roles confirmados: Lizbeth FE/PO; German Alonso, cuenta alonso montero, BE.

2026-11-30. Referencia incluida en el plan de organización aprobado; verificar su cumplimiento por ticket. No reemplaza criterios particulares del ticket ni permite aprobarse a sí mismo.

## Entrada al desarrollo

Ticket Jira y responsable real confirmados, criterios sin ambigüedad, alcance/dependencias revisados, contrato FE/BE acordado si cambia. Rama `codex/VB-<clave-real>-<tema>`; nunca usar HU-xxx como si fuese una clave Jira. Reutilizar implementación existente y respetar cambios del otro desarrollador.

## Completitud por ticket

- Todos los criterios aprobados tienen evidencia éxito/error/permisos/límite, con SHA, entorno, fecha y resultado real. Separar código local, pruebas en staging y operación externa.
- Revisión por la otra persona; sin hallazgos bloqueantes ni regresiones conocidas no aceptadas. Contrato y documentación actualizados.
- Para código: instalación reproducible, generación Prisma si corresponde, lint/tipos/build y pruebas pertinentes. No imponer suites destructivas para cambios documentales; verificar enlaces, mapeos y conteos.
- Para APIs: validación consistente y 4xx ante entradas inválidas, autorización por sesión, aislamiento, proyección pública activa, errores genéricos/request-id; no filtrar secretos ni datos privados.
- Para reservas: mismo motor, timestamps de slots, hora de Costa Rica y serialización existente; prueba concurrente de último cupo, duplicado y liberación. Preservar citas históricas.
- Para UI: textos españoles, estados carga/vacío/error/éxito, foco/teclado/etiquetas y móvil/escritorio; compartir componentes existentes. Mocks identificados y nunca usados como prueba de operación real.
- Para datos: migración revisada, ensayo aislado y recuperación comprobada; sin reset, seed ni pruebas de truncado sobre bases con datos útiles.
- Para servicios externos: evidencia real de entrega/restore/alerta/pool; un 200 del proveedor o configuración de archivo no prueba funcionamiento completo. No guardar PII/secretos en evidencias.
- Preparar comentario Jira: implementación, archivos, pruebas/resultados, criterios cumplidos, riesgos/pendientes y PR real (o «pendiente», sin URL inventada). Publicarlo únicamente con aprobación.

## Revisión y cierre

Proponer Code Review tras completar implementación; actualmente ese estado no existe en VB. Configurarlo solo con aprobación, o acordar un marcador de revisión que no sea Done. No mover a Listo/Terminado automáticamente. Requiere revisión humana y validación de aceptación. Merge, despliegue, cambio de prioridad/responsable, publicación de versión y cierre de sprint requieren autorización correspondiente.

## Gate de beta privada

Todos los P0 aplicables de JIRA_MAPPING.md están verificados en el entorno de release: seguridad, aislamiento, integridad, migraciones, respaldo/restauración, correo real, privacidad, soporte, monitoreo/rollback y pruebas críticas. Aprobación conjunta documentada en QA-012. El piloto acompañado no elimina estos requisitos.

Recuperación y cancelación autónoma pueden quedar fuera del piloto solo por decisión explícita, con atención manual y límites visibles; son obligatorias antes de apertura sin acompañamiento. El piloto no prueba capacidad masiva ni habilita cobros, staff o IA.

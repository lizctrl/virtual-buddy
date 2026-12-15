# Composición visual de dashboards

Referencia aportada por la propietaria el 15 de diciembre de 2026: tarjetas blancas, sombras sutiles, fondo frío, cinco métricas superiores y paneles de diferentes anchuras.

## Cambios

- `app/components/dashboard/OwnerHome.tsx`: indicadores de clientes e ingresos, tarjetas con acentos pastel, agenda de hoy, próximas citas, automatización, actividad y accesos reales. Conserva filtros, cálculos de API y advertencias por precios ausentes.
- `app/(app)/admin/page.tsx`: misma composición visual para los contadores, atención operativa, ingresos de suscripciones y cobros mensuales. Conserva la limitación de fechas de alta desconocidas y las tablas equivalentes al gráfico.
- No se cambian APIs, permisos, esquema ni reglas comerciales en este ajuste visual. No se agregan porcentajes de crecimiento, mapas o datos ficticios.

## Validación

Chrome local, base QA aislada, datos sintéticos identificados: Owner muestra 2 clientes únicos en los tres períodos, CRC 15 000 y USD 25 separados; advierte una cita sin precio hoy y dos en el mes. Administración muestra los contadores y cobros reales de esa base de prueba.

En ambos dashboards a 320, 768 y 1440 px el ancho del documento coincide con el viewport útil, sin desbordamiento horizontal global. Sidebar y navbar conservados; sesión TI QA restaurada después de la comprobación. Sin VoiceOver.

TypeScript y ESLint de ambos archivos pasan. La suite frontend completa pasa: 430 pruebas en 42 archivos, tras conservar el aviso histórico de Administración. Preview y revisión humana pendientes: no se ha publicado este cambio.

Commit local autorizado del rediseño en `codex/frontend-sprint-1`, con trazabilidad VB-71. Sin push; PR #15 intacto. No se cambian los archivos previamente pendientes de otras tareas ni el índice preparado por la propietaria.

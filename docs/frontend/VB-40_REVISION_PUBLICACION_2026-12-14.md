# VB-40 — Revisión antes de publicar disponibilidad

Fecha: 2026-12-14. Base: `44c1061`. Rama: `codex/frontend-sprint-1`. Incremento local sin commit, push, merge ni cambio en Jira.

## Alcance y diagnóstico

Jira consultado directamente: VB-40/HU-016, Por hacer, Lizbeth Montero, P1. Aperturas por fecha y precedencia sobre horario habitual; conservar datos ante reservas activas/409. Su dependencia VB-39 figura Listo. VB-46 se descartó como siguiente tarea porque ya figura Listo. VB-23 conserva dependencia global VB-18 pendiente: no se declara resuelto ese trabajo de backend.

El editor ya validaba y resumía fechas, rangos de 62 días, excepciones y turnos. Guardar enviaba inmediatamente la configuración; faltaba una oportunidad explícita de revisar el conjunto de fechas y el reemplazo del horario habitual antes de publicar varios días.

Plan ejecutado: reutilizar DatedEditor, sus validadores y la API actual; guardar una instantánea validada para revisión; conservar el borrador montado; probar confirmación, regreso, errores y concurrencia de clics. No se añadieron contratos ni dependencias.

## Resultado

- Una disponibilidad individual con varias fechas, o que reemplaza el horario habitual, abre «Revisa antes de publicar» sin escribir en el servidor.
- Muestra servicio, lugar, horarios, fechas incluidas (desplegables), turnos previstos y hora de Costa Rica. Advierte si reemplaza el horario habitual de todo el negocio solo en esas fechas. Los turnos son estimaciones, no cupos garantizados.
- La confirmación envía la instantánea revisada al mismo POST/PUT. El servidor conserva la autoridad sobre conflictos, permisos y reservas.
- «Volver a editar» o Escape conserva fechas, excepciones y opciones, limpia el error y restaura el foco. La revisión es una región en la página, no un diálogo modal. Los campos ocultos permanecen montados y deshabilitados.
- Mientras se publica, no permite volver ni repetir la solicitud. Un fallo conserva la revisión y enfoca el error; permite corregir el borrador o reintentar deliberadamente.
- La creación grupal y una apertura individual aditiva de un solo día conservan su recorrido anterior.

Archivos: `app/components/dashboard/schedule-editors.tsx`, `tests/frontend-publication-review.test.ts` y este informe. AGENTS.md/MEMORY.md registran continuidad local.

## Pruebas y criterios

Node 24.23.0, suite sin preparación de base de datos:

| Comprobación | Resultado |
| --- | --- |
| Revisión exacta sin escribir; submit implícito no publica | Pasa |
| Escape conserva borrador, no cierra editor y restaura foco | Pasa |
| Doble clic: una solicitud; bloquea regreso durante petición | Pasa |
| 409 y 503: error enfocado, borrador conservado y corrección/reintento | Pasan, transporte simulado |
| Reemplazo de un solo día exige revisión; apertura aditiva simple continúa | Pasa |
| Regresión de creación grupal | Pasa |
| Rango con fecha excluida: revisión y payload solo incluyen las elegidas | Pasa |
| Rango superior a 62 días no llega a revisión/publicación | Pasa |
| `npm run test:frontend` | **305/305, 26 archivos**, 9 pruebas nuevas |
| `npm run lint` | 0 errores; advertencia previa en commitlint.config.mjs |
| `npm run build -- --webpack` | Correcto; TypeScript y 39 páginas |

Navegador local en `http://localhost:3150`, base localhost dedicada `vb12_1797030208839_ui_test`, sesión QA existente. Negocio QA VB12 Integración, servicio Sesión QA VB12, Sala QA Integración. Elegidas 25 y 26 de diciembre de 2026, 09:00–17:00: revisión con dos fechas/32 turnos; foco inicial en título; Escape devuelve foco a Guardar disponibilidad y conserva ambas fechas. Reabierta revisión, desplegadas fechas correctas, «Volver a editar» y Cancelar comprobados. Formulario de 901 px con scrollWidth 901 px en viewport predeterminado. No se cambió el viewport ni se acredita una nueva matriz responsive. Registro del servidor: lecturas GET; no se confirmó publicación ni se modificaron reservas/configuraciones. Servidor detenido y pestaña QA cerrada.

Los tests de componente simulan transporte y selector de fechas sueltas; el caso de rango usa el DateRangePicker real. No certifican autorización, transacciones, conflictos reales, entrega de email ni la suite completa de backend. No se usó VoiceOver ni se certifica WCAG. Los checks remotos del PR #11 siguen correspondiendo a 44c1061, no a estos cambios locales.

## Pendientes y borrador para Jira — no enviado

Revisión humana, publicación autorizada y validación en Preview pendientes. No cerrar VB-40 por este incremento: sus criterios completos de reservas, precedencia y aislamiento requieren la evidencia global correspondiente.

Se añadió revisión previa para disponibilidad de varias fechas o reemplazo del horario habitual, con instantánea confirmada, regreso conservando borrador y protección de doble clic. Nueve pruebas nuevas; 305 pruebas frontend, build/TypeScript y lint correctos (una advertencia previa). Recorrido local real de revisión/regreso sin publicar configuraciones. Base 44c1061; aún no existe commit ni PR específico de este incremento. El PR #11 existente no contiene estos cambios.

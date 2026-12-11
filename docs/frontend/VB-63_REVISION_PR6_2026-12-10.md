# VB-63 — Asociación de errores del horario semanal

Fecha: 2026-12-10 (Costa Rica). Rama: `codex/frontend-sprint-1`.

## Integración previa verificada

La propietaria autorizó el merge del [PR #6](https://github.com/lizctrl/virtual-buddy/pull/6). Se comprobaron la [aprobación de German/XDextX](https://github.com/lizctrl/virtual-buddy/pull/6#pullrequestreview-6292737313), los tres checks verdes y ausencia de conflictos. GitHub confirmó Merged y cerrado. Main contiene el merge `61de2000e0eb7993cb2d8f3bf1c29f594e7f86d9`. No se eliminó la rama ni se actualizaron tickets Jira.

La rama frontend se sincronizó mediante `492ba9b`, conservando VB-62 `9f0bcb4`. Los cambios previos ajenos se guardaron temporalmente y restauraron con su índice original. Se conserva el stash como respaldo. No se hizo push de la nueva entrega. La integración puede activar la automatización existente de Vercel; no se afirma una verificación de producción ni se lanzó un despliegue separado.

## Problema y solución

German señaló un detalle no bloqueante: si el mensaje visible correspondía al servicio o al lugar y un intervalo era inválido, ese intervalo heredaba `aria-invalid` y `aria-describedby` hacia un mensaje ajeno. También podía suceder tras un rechazo de la API al modificar las horas sin volver a enviar.

En `app/components/dashboard/schedule-editors.tsx`, WeeklyEditor conserva un único estado de error con mensaje y procedencia (`hours` o `general`). Solo la validación local del horario marca la procedencia `hours`; selección de servicio/lugar y respuestas del servidor usan `general`. La invalidez de cada día sigue calculándose mediante `weeklyHoursError`, de modo que corregir un día no borra la indicación de otro. El foco y el ID estable de la alerta se conservan. DatedEditor y los contratos/backend no cambian.

Se releyó VB-63 en Jira, En curso; no se modificó su estado. Se consultó la guía instalada use-client antes de editar.

## Regresión de interacción

Banco temporal `/private/tmp/vb63-review`, localhost3130, WeeklyEditor real y CSS de producción. Servicios/lugares sintéticos en memoria; `/no-api` rechaza con405. No se conecta a la base ni se prueba un guardado real. El aviso visible diferencia este banco del producto.

| Caso | Entrada y acción | Resultado verificado |
| --- | --- | --- |
| Servicio retirado y horas inválidas | Filas lunes/martes09:00–08:00; selección inicial incluye servicio1 activo y99 ausente. Guardar horario mediante Enter | Alerta de servicio/lugar recibe foco; ambos inputs sin aria-invalid ni aria-describedby |
| Error exclusivo del horario | Solo servicio1 y lugar1 activos;09:00–08:00. Guardar | Ambos extremos tienen aria-invalid=true y apuntan al ID de la alerta de intervalos; foco en alerta |
| Corrección de un día | Activar personalización; cambiar solo martes a09:00–10:00 | Lunes conserva dos campos inválidos asociados; martes elimina ambas asociaciones |
| Rechazo general seguido de edición |09:00–10:00 válido; guardar recibe405 sintético; cambiar fin a08:00 sin reenviar | Mensaje general permanece visible; campos no quedan asociados a él ni se marcan inválidos |

Estos casos verifican el comportamiento del componente, además de las pruebas automatizadas existentes. No se añade un test que se limite a buscar clases o cadenas del código fuente. No se usó VoiceOver.

## Verificación local

- `npx vitest run --config vitest.frontend.config.mjs`:80/80,11archivos.
- `npm run lint`:0errores; advertencia previa de exportación anónima en commitlint.config.mjs.
- `npm run build -- --webpack`: compilación, TypeScript y38páginas correctos.
- `git diff --check`: correcto.

Sin nuevas dependencias, esquema, API, reglas de reserva o datos reales. Falta CI/Preview del nuevo SHA cuando se autorice publicar. Las limitaciones de VB-62 y de accesibilidad general siguen vigentes; no se declara Done ni certificación WCAG.

## Siguiente PR preparado (todavía no creado)

Título propuesto: `fix(ui): improve booking reflow and field errors (VB-62, VB-63)`

Base: `main`. Rama: `codex/frontend-sprint-1`. Publicar inicialmente como Draft.

Descripción preparada:

Los nombres largos sin espacios desbordaban la cabecera de reserva en móvil; ahora se ajustan dentro del ancho disponible y la confirmación permite envolver el lugar completo (VB-62). El editor semanal asocia los campos de hora únicamente a mensajes de validación del horario, corrigiendo la observación de German en el PR#6 (VB-63). Los errores de servicio/lugar/servidor conservan su alerta sin marcar campos ajenos.

Verificación:80pruebas frontend,lint,build y TypeScript correctos. Regresión de los cuatro casos de error anteriores. VB-62 incluye evidencia320–1440px y Safari200%/300% en banco sintético; ver docs/frontend/VB-62_2026-12-10.md. Pendientes CI/Preview del nuevo SHA y las limitaciones documentadas de navegadores/dispositivos. No hay cambios de backend/API. PR#6 ya integrado en61de200; la siguiente entrega incluye solo VB-62 y esta corrección. Sin push ni PR remoto aún.

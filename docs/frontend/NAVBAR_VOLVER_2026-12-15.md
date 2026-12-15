# Regreso global desde navbar — 2026-12-15

Solicitud directa PO: botón de regreso siempre disponible en la barra superior.
Implementado en AppLayout compartido, con etiqueta «Volver a la página anterior»,
icono AppIcon.back y altura 44 px. Usa router.back() con historial; sin entrada
anterior usa router.replace('/explore'). No calcula una ruta padre fija.
La barra superior ahora se muestra también en móvil (sticky); desde 768 px sigue
fuera del main desplazable. Se conservan Menú, cuenta, notificaciones y foco.

Archivos: AppLayout.tsx, AppIcon.tsx, CONSTITUTION.md,
tests/frontend-persistent-shell.test.ts. Notas locales en AGENTS/MEMORY.

Pruebas: 6/6 shell (historial real con router.back y fallback sin entrada),
TypeScript sin errores y ESLint focalizado limpio. Navegador local real:
negocio 9101→servicio 9302→Volver→negocio 9101. 320/390/768/1440px: botón 44 px,
barra visible y scrollWidth=clientWidth. Viewport restaurado. Sin escribir datos.
No se repitieron suites backend/build por este cambio acotado del shell.
No se acredita Preview ni revisión humana. Commit local autorizado por PO en codex/frontend-sprint-1; sin push, merge, cambios a PR #15 ni Jira.

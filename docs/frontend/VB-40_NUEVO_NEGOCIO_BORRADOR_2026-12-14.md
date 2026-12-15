# VB-40 — Proteger disponibilidad al abrir Nuevo negocio

Fecha: 2026-12-14. Rama: `codex/frontend-sprint-1`.

## Problema y cambio

Nuevo negocio ocultaba el Panel sin consultar el borrador de disponibilidad por fechas. Crear otro negocio después podía cambiar el contexto y perderlo. Una prueba de regresión reprodujo la apertura sin diálogo antes de la corrección.

Se amplía la guardia existente de VB-40 con el destino `create`, reutilizando DiscardDraftDialog. Seguir editando y Escape conservan el editor y devuelven el foco al botón. Descartar abre el onboarding con foco en el nombre. Durante una publicación pendiente se impide abrirlo y se enfoca el aviso; tras 409/503 el borrador continúa protegido. Una publicación correcta no ejecuta automáticamente una salida rechazada anteriormente.

El Panel se oculta durante onboarding. Por eso, solo al descartar explícitamente se cambia la clave del AvailabilityPlanner: cancelar después la creación no resucita el borrador descartado. Abrir y cancelar con un editor intacto conserva su instancia y no vuelve a consultar horarios. Los demás paneles mantienen su comportamiento.

## Archivos

- `app/(app)/dashboard/page.tsx`: destino create, mensaje pendiente y reinicio del planner tras descarte explícito.
- `tests/frontend-business-draft-switch.test.ts`: siete casos nuevos; 25 casos en este archivo.
- `AGENTS.md`, `MEMORY.md`: continuidad de trabajo. Este informe registra la evidencia.

## Criterios comprobados

- Se solicita una decisión antes de ocultar un borrador al crear otro negocio.
- Conservar/Escape mantienen fechas, exclusiones, horas y capacidad grupal, con retorno de foco.
- Descartar limpia la protección beforeunload y evita recuperar el borrador al cancelar onboarding.
- Editor intacto abre directamente y se conserva al regresar.
- Publicación pendiente bloquea la salida; fallo conserva protección; éxito requiere una nueva acción del usuario.
- La navegación y el descarte no envían publicaciones.

## Pruebas y resultados

- Suite frontend: **372/372**, 34 archivos, con Vitest y Node 24.
- `npm run lint`: cero errores; una advertencia previa en commitlint.config.mjs.
- `next build --webpack` con Node 24: compilación, TypeScript y generación de 39 páginas correctas.
- `git diff --check`: correcto.
- Índice previo conservado: SHA-256 `de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952`.

Navegador local: Dashboard y componentes reales en un banco temporal Vite, **transporte API simulado y señalado como tal**, sin base de datos. Se eligió 25 de diciembre de 2026, se abrió Nuevo negocio, se comprobó el diálogo nativo, Escape conservó la fecha y devolvió foco. Descartar abrió onboarding con foco en el nombre; Cancelar regresó al Panel sin editor ni borrador resucitado, con foco en Nuevo negocio. Contador final: cero publicaciones simuladas. No se crearon negocios ni reservas. Esta prueba no valida integración remota ni persistencia real.

La suite completa de base de datos no se repitió para este incremento de navegación. Las 405 pruebas del informe anterior corresponden a aquella revisión, no a esta ampliación. No se usó VoiceOver. Los cambios previos del navbar persistente siguen conservados; este banco de Dashboard no los vuelve a validar.

## Entrega y límites

Sin commit, push, merge ni modificaciones en Jira. PR #13 conserva su alcance publicado; estos cambios permanecen locales junto con los anteriores de VB-40/VB-62. No hay cambios de API, backend, esquema ni dependencias. Esta guardia cubre disponibilidad por fechas, no todos los formularios ni enlaces globales. No implica terminar VB-40 ni sustituye revisión humana/Preview.

## Borrador de comentario Jira — no publicado

VB-40: se protege el borrador de disponibilidad al abrir Nuevo negocio, reutilizando el diálogo existente. Se conserva en Escape/Seguir editando; el descarte explícito impide recuperarlo al cancelar onboarding. Se bloquea la salida durante publicación. Siete regresiones nuevas; 372 pruebas frontend, build/TypeScript correctos y lint sin errores. QA de navegador con transporte simulado sin escrituras. Pendiente revisión humana e integración en Preview. Sin PR nuevo ni push; PR #13 no contiene este incremento.

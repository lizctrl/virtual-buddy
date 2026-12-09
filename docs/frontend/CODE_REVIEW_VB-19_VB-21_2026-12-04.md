# Revisión de código — VB-19 y VB-21

2026-12-04. Rama conservada: `codex/frontend-sprint-1`. HEAD funcional `f19ffda`. Comparados cambios originales `5e585fe` (VB-19) y `59084db` (VB-21) con sus consumidores actuales y criterios Jira releídos. Cambios documentales locales previos conservados.

## Hallazgos

**No se identificaron defectos nuevos accionables atribuibles a estos dos cambios en el alcance inspeccionado.** No se proponen correcciones artificiales ni se declara ausencia de cualquier defecto del producto. Esta revisión técnica asistida no sustituye la revisión humana por la otra persona exigida en Jira.

## VB-19

- `group-session-form.ts:4–14`: horas HH:mm estrictas, duración entera1–480, capacidad entera positiva Int32, final hasta24:00. Contraste con `scheduleInput` y `generateSlots` en flexible-schedule.ts: se permite terminar exactamente a medianoche y no cruzarla. Preview no decide permisos o disponibilidad definitiva.
- `schedule-editors.tsx:149–183`: guard ref antes de petición, validación de servicio/lugar/fecha, protección de entradas reservadas, cliente API común, resultado real y finally. Resultado fallido conserva estado y usa error enfocado. Backend sigue revalidando conflicto/cupo.
- El formulario no permite editar cupos restantes por separado; deriva su vista previa de capacidad y ocupación recibida. Duplicar usa ocupación cero para la configuración nueva, no copia participantes. Edición con reservas activas continúa protegida.
- `AvailabilityPlanner.tsx:54–61`: retorno a disparador conectado o heading enfocable si aquel desaparece. Cambios de HoursFields mantienen propiedades opcionales para consumidores no grupales. Parent remonta el planner por business.id.

Resultado: **sin hallazgos nuevos; preparado para revisión humana**, no Done. No se exige resolver VB-124 para aprobar el formulario de creación VB-19; la integración personal/histórica corresponde a VB-125.

## VB-21

- `auth-navigation.ts:3–12`: destino admitido solo /services/ID positivo; excluye hosts externos, queries y arrays. Servicio tiene precedencia sobre intención empresarial, la cual solo cambia navegación.
- `BookingReturnNotice.tsx:4–15`: recibe destino validado desde ambos formularios; aviso y enlace compartidos sin consultar APIs privadas ni añadir permisos. Explica comprobación posterior de cupos y no promete retención. Altura44px y foco visible.
- LoginForm y RegisterForm conservan navegación al resultado autenticado, query contextual y cliente API existentes. El nuevo componente no altera registro, JWT, cuenta dual ni motor de reservas.
- El montaje de la página de servicio vuelve a consultar slots mediante su efecto; el contexto preserva servicio y no una selección de cupo garantizada. El servidor vuelve a comprobar al reservar. Se verificó el consumidor, no se interpreta conservar servicio como conservar fecha/hora.

Resultado: **sin hallazgos nuevos; preparado para revisión humana**, no Done.

## Pruebas y límites

Prueba nueva en esta revisión: `npx vitest run --config vitest.frontend.config.mjs tests/group-session-form.test.ts tests/booking-auth-context.test.ts tests/frontend-ui.test.ts`: **14/14, tres archivos**. Cubren límites numéricos/horarios, medianoche, continuidad de destinos, aviso SSR, destinos inseguros y proyección de grupos.

La ejecución anterior del mismo4dic, con idéntico HEAD y sin cambios funcionales posteriores, pasó67frontend/101totales, build/TypeScript y lint con advertencia previa; incluyó navegador y base de integración nueva. Evidencia detallada en [ejecución](EJECUCION_SPRINT_1_2026-12-04.md). No se repitieron esos comandos completos o navegador en esta revisión; no se suman sus conteos. SSR y helpers no prueban por sí solos interacción/foco real o entrega remota.

Riesgos residuales: revisión humana independiente, staging/CI remoto, dispositivos/lector reales y verificación externa de correo siguen pendientes según informes. VB-124/125 y acuerdo VB-25 siguen siendo brechas separadas del calendario personal/histórico, no hallazgos nuevos en estos commits. No se realizó auditoría completa de backend/autenticación o de todas las rutas.

Sin cambios funcionales, commits, ramas nuevas, escrituras Jira, PR, merges o despliegues en esta revisión. Solo este informe, nota AGENTS y memoria local. Recomendación: que German revise los dos diffs y sus evidencias para aprobar criterios; mantener ready-for-review hasta esa validación humana.

# VB-62 — Navegación con poca altura y confirmaciones accesibles

Fecha: 2026-12-14. Rama `codex/frontend-sprint-1`, HEAD `f448974f624a4f5f2c4f202ceb5b684234b71ea4` más cambios locales previos sin commit. No describe exclusivamente el árbol publicado del PR #13.

## Alcance y Jira

Consulta en vivo de [VB-62](https://lizmonram.atlassian.net/browse/VB-62): En curso, Lizbeth Montero, High, Sprint 2. Dependencias VB-52 y VB-53 aparecen Listo. Se leyeron descripción, criterios y comentarios. El criterio pide recorridos entre 320 y 1440 px, confirmaciones accesibles con zoom/textos largos y sin scroll horizontal global. Zoom real y matriz multinavegador figuran pendientes en la evidencia anterior. No se modificó Jira.

Plan ejecutado: intentar zoom real con control nativo; comprobar navegación con teclado en poca altura; verificar revisión de disponibilidad y descarte en móvil; documentar resultados y límites. No cambiar contratos ni permisos ni añadir funcionalidades.

## Resultado

Las seis comprobaciones de la tabla pasaron. No se encontró un fallo nuevo en estos recorridos y no se modificó código fuente del producto. Se probaron los componentes reales AppLayout/Dashboard y sus editores en un banco temporal Vite con CSS de la compilación existente, API simulada explícitamente señalada y ninguna base de datos. Esta evidencia valida presentación, teclado y reflujo; no confirma integración, reservas ni persistencia.

| Tamaño CSS | Recorrido | Evidencia |
| --- | --- | --- |
| 960 × 400 | Ayuda → Tab → perfil → Tab → Cerrar sesión | Sidebar se desplaza 158 px; botón visible entre y340–384; navbar fijo entre y0–69; ancho documento 960. |
| 320 × 568 | Enter abre Menú; Escape cierra | Foco vuelve a Menú; documento/clientWidth 305; sin overflow horizontal. |
| 320 × 568 | Dos fechas → revisión → Tab hasta Confirmar publicación | Botón de 44 px, x59–235.58, y314–358; documento/clientWidth 305; ninguna publicación enviada. |
| 360 × 200 | Nuevo negocio con revisión → Tab a Descartar → Escape | Diálogo dentro de y12–188, scroll interno 103; botón visible y130–174; Escape vuelve a Nuevo negocio y conserva revisión; documento/clientWidth 345. |
| 768 × 400 | Tab hasta Confirmar publicación | Botón y212.5–256.5; main scroll1072.5; navbar y0–69; ancho768 sin overflow. |
| 1440 × 400 | Tab hasta Cerrar sesión | Botón y340–384; navbar y0–69; ancho1440 sin overflow. |

Fechas sintéticas elegidas: 25 y 26 de diciembre de 2026; revisión muestra dos fechas y 32 turnos previstos, no cupos garantizados. Se descartó al terminar únicamente ese borrador. No se pulsó Confirmar publicación, Crear negocio ni Cerrar sesión.

## Zoom real: pendiente explícito

El atajo solicitado mediante el navegador no cambió las medidas: innerWidth1492, innerHeight745, devicePixelRatio2 antes y después. El acceso a controles nativos de Chrome agotó su tiempo; bundle ambiguo por dos instalaciones y ruta explícita tampoco resolvieron el acceso. No se modificaron preferencias de zoom ni se afirma 200 % o 400 %. Los tamaños de viewport de la tabla prueban reflujo con poca altura y **no sustituyen zoom real**. Se mantiene este criterio pendiente de una prueba con controles nativos disponibles.

## Verificación y entrega

No hubo código nuevo que requiriera repetir suite/build. La validación de código anterior (372 pruebas frontend, build Webpack/TypeScript y lint sin errores) continúa como evidencia de la misma implementación previa; no se presenta como ejecutada nuevamente en esta tarea. `git diff --check` correcto. Índice ajeno conservado: SHA-256 de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952.

Solo se agregan este informe, sus medidas JSON y notas de continuidad en AGENTS.md/MEMORY.md. Viewport restaurado, pestaña temporal cerrada y servidor3154 detenido. Sin VoiceOver, commit, push, merge, despliegue, comentario remoto o transición Jira. PR #13 no se modificó ni volvió a consultar.

Pendientes: zoom real, matriz de otros navegadores/dispositivos físicos y revisión humana. No se certifica WCAG ni se declara VB-62 terminado.

## Borrador de comentario Jira — no publicado

VB-62: ampliada evidencia de teclado/reflujo con poca altura y revisión de disponibilidad. Seis casos pasan, incluidos 320×568, 360×200 y desktop/tablet de400pxdealto. Acciones alcanzables con Tab y scroll interno; navbar permanece visible en escritorio. Transporte simulado sin escrituras, no validación de backend. No hubo cambios de producto. Zoom real sigue pendiente por falta de control nativo efectivo, sin sustituirlo por viewport. Evidencia docs/frontend/VB-62_ALTURA_REDUCIDA_2026-12-14.md y JSON. No push/PR nuevo ni cambio de estado.

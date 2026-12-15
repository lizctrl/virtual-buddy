# VB-62 — Zoom nativo y segundo motor de navegador

Fecha: 14 de diciembre de 2026. Rama `codex/frontend-sprint-1`, head publicado `09c1950781f935ba83b15a63ef3762da42a5b607`.

## Objetivo y alcance

Continuar el pendiente de zoom real y comprobación en otro navegador mientras German revisa PR #13. Se reutilizan los criterios consultados de VB-62: acciones accesibles, reflujo y ausencia de scroll horizontal global. No se cambia el alcance de Jira ni se declara terminado el ticket.

Se probaron Safari y Firefox nativos de macOS en localhost3154. El banco temporal carga componentes reales AppLayout, Dashboard, AvailabilityPlanner, DatedEditor y DiscardDraftDialog y el CSS compilado actual. Transporte API **simulado**, claramente rotulado; ninguna base de datos. Se mide presentación, foco y navegación, no reservas reales, permisos ni persistencia.

La escala se cambió desde los menús nativos Visualización/Acercar y View/Zoom In. No se usó un viewport pequeño, CSS zoom, transform ni cambio del tamaño de fuente como sustituto del zoom. Un panel temporal muestra medidas del navegador. Los registros JSON adjuntos conservan valores observados.

## Resultados

| Navegador / nivel nativo | innerWidth × innerHeight | clientWidth / scrollWidth | DPR | Resultado |
| --- | --- | --- | --- | --- |
| Safari,100% |1512×803|1512/1512|1|Base medida.|
| Safari,200% |756×401|748/748|2|Menú adaptado y revisión alcanzable con teclado.|
| Safari,300% |504×267|498/498|3|Diálogo de descarte y acciones dentro de la ventana; sin overflow global.|
| Firefox,100% |1280×694|1280/1280|2|Base medida.|
| Firefox,200% |640×347|633/633|4|Menú y disponibilidad accesibles.|
| Firefox,400% en barra nativa |341×185|337/337|7.5|Confirmación enfocada visible; diálogo permite scroll interno y retorno de foco.|

Safari deshabilita Acercar al300% en esta instalación: no se afirma prueba400% en Safari. Firefox mostró400% en su control nativo; las medidas reportadas fueron341×185/DPR7.5, no320×173/DPR8. Se registran ambos hechos sin inventar la reducción aritmética exacta de un cuarto. No se presenta como medición400% de Chrome.

### Recorrido Safari

A200% se abrió/cerró Menú, luego Disponibilidad y Agregar fechas. Se eligieron25y26de diciembre de2026; Guardar disponibilidad abrió revisión con2fechas/32turnos previstos, sin publicar. El foco pasó al título. Con la navegación completa de Safari (Option+Shift+Tab) se alcanzó Confirmar publicación, visible y enfocado sin activarlo. Tab simple de esta configuración omite botones por su política de teclado; no se cambió la preferencia del navegador ni se atribuye a un fallo del producto.

A300% se volvió a abrir la revisión y se solicitó Nuevo negocio: el diálogo nativo enfocó Seguir editando y mostró ambas opciones sin desbordamiento horizontal. Descartar abrió onboarding; Cancelar regresó al Panel sin recuperar el borrador descartado. No se envió ninguna publicación ni alta de negocio.

### Recorrido Firefox

Se descartó el aviso inicial de navegador predeterminado con Not now, sin marcar opciones ni cambiar preferencias. Se usó una pestaña vacía para QA. A200% se comprobó el menú adaptado y la apertura de Disponibilidad.

Con400% indicado por la barra nativa: Agregar fechas→25/26dic→revisión. Desde el título, tres Tab llegaron a Confirmar publicación; el botón quedó completo y visible mediante scroll vertical. Nuevo negocio abrió el diálogo con foco en Seguir editando; Tab alcanzó Descartar y salir y desplazó su contenido internamente. Escape devolvió foco a Nuevo negocio y conservó la revisión2fechas/32turnos. Finalmente se descartó el borrador y se canceló onboarding. Sin confirmar publicación.

## Incidencias de la comprobación y limpieza

El primer intento en Chrome sufrió cambios de selección de pestaña y no produjo medidas válidas de zoom. Llegó a navegar una pestaña existente a la URL de QA; se restauró su URL previa y no se realizaron operaciones en el sitio original. No se cuenta ese intento como prueba Chrome. La comprobación útil continuó en Safari/Firefox separados.

Se restauró Safari a1512×803/DPR1 y Firefox a1280×694/DPR2; se cerraron su ventana/pestaña QA. El banco temporal se detuvo y su instrumentación se retiró. Ningún cambio del navegador predeterminado, traducción, publicación o dato real. Sin VoiceOver.

## Entrega y pendientes

No se encontró un fallo nuevo que justificara editar el producto. Solo evidencia y notas de continuidad en AGENTS.md/MEMORY.md; no se repitió suite/build porque el código permanece en09c1950. Se conservan como evidencia anterior419tests/12regresiones/build/lint y checks remotos, sin presentarlos como reejecutados aquí.

Esta ejecución aporta zoom nativo y dos motores para **los recorridos descritos**. No cubre toda la matriz de rutas, dispositivos físicos, zoom de Chrome actual ni certifica WCAG. El recorrido owner autenticado completo en Preview y la revisión humana siguen pendientes. No implica que VB-40/VB-62 estén Listo.

Sin commit,push,merge,cambiosJira o modificación del PR #13. El informe queda local para la siguiente entrega.

## Borrador de comentario Jira — no publicado

VB-62: verificados zoom nativo Safari200/300 y Firefox200/400indicado en UI, con medidas reales y sin CSSzoom/viewportemulado. Menú, revisión de fechas, foco enConfirmar y diálogo de borrador accesibles, sin overflow global. Transporte simulado; sin escrituras reales. No nuevo código. Métricas y límites en VB-62_ZOOM_SAFARI_FIREFOX_2026-12-14.md/.json. No cubre todas las rutas/dispositivos ni ownerPreview; pendiente revisión humana. Sin actualización del PR en revisión ni cambio de estado.

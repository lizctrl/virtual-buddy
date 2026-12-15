# VB-40 y VB-62 — Recorrido del dueño en Preview

Fecha: 14 de diciembre de 2026, hora de Costa Rica. Rama `codex/frontend-sprint-1`, HEAD local y publicado previamente `09c1950781f935ba83b15a63ef3762da42a5b607`. PR [#13](https://github.com/lizctrl/virtual-buddy/pull/13), sin merge.

## Entorno y método

Prueba manual mediante Chrome y la UI real del [Preview de la rama](https://virtual-buddy-git-codex-frontend-sprint-1-virtual-buddy.vercel.app/). Este alias se publicó previamente con deployment `J2rzvB5qx3xAqWK6YDNFSDZDqBuA`; no se volvió a consultar Vercel ni los checks en esta ejecución. No se afirma una nueva comprobación del SHA servido desde el navegador.

Se inició sesión con la cuenta QA existente mediante el formulario con credenciales ya rellenadas por el navegador. No se extrajeron ni cambiaron contraseñas. Se usaron las APIs y persistencia reales a través de la aplicación: sin interceptores, mocks, SQL ni cambios de esquema. La creación de datos QA en Preview estaba autorizada. No se usó VoiceOver.

Se creó un negocio separado para no modificar las reservas previas del propietario. Las pruebas entre owner y cliente usaron la misma cuenta, comportamiento permitido por el producto; no sustituyen una prueba de aislamiento entre cuentas distintas.

## Datos identificables

| Recurso | Identificación observada |
| --- | --- |
| Negocio | ID 4, `QA VB40 VB62 — No reservar — 2026-12-14` |
| Descripción pública | `Negocio sintético para pruebas de disponibilidad y responsive del PR13. No es un negocio real. No reservar.` |
| Catálogo | `QA disponibilidad VB40`; no se obtuvo su ID |
| Servicio | ID 4, `QA VB40 VB62 — Cita de prueba — No reservar`, 30 minutos |
| Lugar | ID 4, `QA lugar VB40 — No asistir` |
| Reserva | #7, 25 diciembre de 2026, 14:00–14:30 Costa Rica; terminó cancelada |
| Nota sintética | `QA VB40 VB62 — prueba de conservación — no asistir` |

## VB-40: resultados reales

| Caso | Acciones y evidencia visible | Resultado |
| --- | --- | --- |
| Alta y horario habitual | Crear negocio, catálogo, servicio y lugar; viernes 09:00–10:00. Aviso `Horario habitual guardado.`. Página pública con dos turnos de 30 minutos el 18 y el 25 de diciembre. | Pasa |
| Rango con exclusión y horas exactas | Del 25 al 27 de diciembre, excluir 26, inicio exacto 14:00, reemplazar habitual. Revisión mostró `2 fechas · 2 turnos previstos`, lista 25/27 y alcance de reemplazo. Publicación explícita produjo `Disponibilidad guardada.`. | Pasa |
| Precedencia y exclusión | Tras actualizar la página pública: 18 con dos horarios habituales; 25 y 27 con uno; 26 sin horarios publicados. Detalle del dueño mostró reemplazo del habitual y 14:00–14:30. | Pasa |
| Guardia al cambiar sección | Desde revisión, Agenda abrió `Salir de disponibilidad sin guardar`; Seguir editando conservó revisión y fechas. | Pasa |
| Guardia Nuevo negocio | Abrió `Crear negocio con disponibilidad sin guardar`; Escape devolvió foco a Nuevo negocio y conservó revisión. | Pasa |
| Guardia entre negocios | Elegir el otro negocio abrió `Cambiar de negocio con disponibilidad sin guardar`; conservar mantuvo negocio 4 y revisión. | Pasa |
| Reserva automática | Se reservó el turno del 25 a las 14:00 desde el servicio público. Confirmación `Cita confirmada`, `Reserva #7`, lugar y fecha correctos. | Pasa |
| Conflicto surgido durante edición | Antes de reservar se abrió edición del 25 y se cambió a 14:30 sin publicar. Después de reservar, Guardar → revisión → Confirmar produjo `Esta disponibilidad tiene reservas. Cancélalas explícitamente antes de modificarla.` con foco en alerta y revisión 14:30 conservada. | Pasa en UI; no se capturó el código HTTP |
| Lectura posterior del horario reservado | Descartar borrador y recargar: 25 con `1 confirmadas · 0 turnos disponibles`, 14:00–14:30 Reservado y aviso de cancelar primero. | Pasa |
| Eliminación de fecha libre | En 27, confirmación contextual de servicio/lugar/fecha/hora; Conservar devolvió foco a Eliminar y mantuvo fila. Confirmar produjo `Disponibilidad eliminada.`; público 27 sin horarios, 25 aún conservado. | Pasa |
| Agenda del dueño | Un evento y un elemento de lista para #7, 14:00–14:30, cliente QA. Detalle incluyó estado, cliente/contactos QA, lugar y nota sintética. | Pasa |
| Cancelación y cupo | Conservar reserva no canceló. Confirmar cancelación produjo estado Cancelada y `Reserva #7 de QA PR2 Preview cancelada.`; Escape restauró foco a su botón de detalles. Recargar servicio devolvió un turno libre a las 14:00 del 25. | Pasa |
| Apertura puntual anterior | Crear apertura extra del 26, 10:00–11:00: `Apertura agregada.` y fila fecha/hora. Con otro formulario abierto en 08:30, Quitar mostró confirmación contextual; Conservar mantuvo formulario 08:30. Confirmar retiró únicamente esa fila; `No hay aperturas puntuales.` y borrador 08:30 siguió montado. Después se canceló el borrador. | Pasa |
| Bloqueo de día completo | Crear bloqueo solo del 18, extremos inclusivos iguales: `Horario bloqueado.`, fila Día completo/18 dic. Público pasó de dos horarios a ninguno. Conservar no retiró el bloqueo; Confirmar quitar bloqueo produjo `Bloqueo eliminado.` y público volvió a dos horarios. | Pasa |
| Recuperación del habitual | Ya cancelada #7, eliminar configuración fechada del 25. Público volvió a dos horarios de 09:00–10:00; dueño marcó Horario habitual para 25. | Pasa |

No se capturó HAR ni inspección HTTP. El rechazo de modificación se acredita por la respuesta mostrada y lectura posterior, sin atribuir un 409 observado en red. La eliminación legacy se comprobó con una apertura sin reservas, no con conflicto de reservas activas.

## VB-62: resultados en Preview

Medidas de la UI autenticada obtenidas del DOM; `clientWidth == scrollWidth` indica ausencia de desbordamiento horizontal de la página en esos estados. Los viewports no se presentan como zoom nativo.

| Viewport | clientWidth / scrollWidth | Estado |
| --- | --- | --- |
| 320×568 | 305 / 305 | Agenda mensual, semanal y Lista de disponibilidad |
| 390×844 | 375 / 375 | Lista de disponibilidad |
| 768×850 | 768 / 768 | Lista de disponibilidad |
| 1440×900 | 1440 / 1440 | Disponibilidad y aperturas |

- A 320, Enter abrió Menú; Escape lo cerró y restauró foco en Menú.
- La agenda semanal expuso una región enfocables de 234 px con contenido de 944 px y alternativa para abrir cada día. No se atribuye un desplazamiento de teclado probado a esa región: una lectura inmediata tras ArrowRight aún mostró scrollLeft 0.
- En la semana pública a 320, región de 254 px/contenido 944 px; End produjo scrollLeft 433. Enter en viernes 18 abrió su día con dos horarios reales. Sin scroll global: 305/305.
- La columna pública del viernes midió 127 px; el eje duplicado oculto midió ancho 0 y padding horizontal 0. No reapareció el fragmento de horas reportado anteriormente.
- En escritorio, navbar quedó en y=0–69 y menú principal x=0–255 antes y después de desplazar el contenido. `main` quedó y=69–900, alto 831, contenido 2483, scrollTop 1117; navbar y menú conservaron sus rectángulos. Verifica persistencia real al bajar, no solo CSS esperado.
- Zoom nativo y otros motores se documentan separadamente en [VB-62_ZOOM_SAFARI_FIREFOX_2026-12-14.md](VB-62_ZOOM_SAFARI_FIREFOX_2026-12-14.md): Safari 200/300 y Firefox 200/400 indicado en UI, con transporte simulado. No se hizo zoom nativo en Preview ni se declara una matriz completa de navegadores/rutas o certificación WCAG.
- Se restauró el viewport al tamaño normal al terminar.

## Incidencias y límites

1. **Correo sin configurar:** la confirmación de #7 informó: `Tu reserva quedó guardada. El envío de correos todavía no está configurado. Puedes consultar tu confirmación en Mis citas.` No se probó entrega a cliente/dueño ni se afirma que funcione.
2. **Transición después de crear lugar:** al guardar habitual inmediatamente después del alta inline del lugar apareció `Selecciona al menos un servicio y un lugar activo de este negocio.` mientras se recargaba la lista de servicios. Tras terminar la carga, los campos y selección seguían y Guardar funcionó. Posible carrera de carga/validación a reproducir; no se comprobó su causa interna ni se capturó error HTTP. No bloqueó el resto del recorrido y no se cambió código para ocultarla.
3. El primer intento automatizado `check()` sobre el radio público no lo seleccionó. Space sobre el control sí lo seleccionó y permitió reservar. Se registra como incidencia de interacción de la herramienta; no se concluye un fallo de clic del producto sin reproducción manual independiente.
4. No se hicieron dobles reservas concurrentes, permisos entre cuentas distintas, fallos de red inducidos, reintentos con correos, ni ensayo exhaustivo de todos los modos grupales. Las pruebas automatizadas anteriores son evidencia separada; no se reejecutaron aquí por no cambiar código.

## Limpieza y entrega

La reserva #7 quedó cancelada. Se retiraron las dos configuraciones fechadas del 25/27, la apertura puntual del 26 y el bloqueo del 18. No quedan borradores abiertos. Permanecen negocio/catálogo/servicio/lugar QA y el habitual viernes 09:00–10:00 para repetir las pruebas. No se borraron cuentas ni datos originales.

En la otra vista del mismo propietario, el negocio QA anterior ID 1 seguía mostrando dos citas el 10 y un bloqueo los días 14/15 de diciembre. No se editaron esos recursos; esta comprobación visual no sustituye una comparación exhaustiva de la base.

Sin cambios de producto, commit, push, merge, comentario remoto ni transición Jira. La evidencia queda local. El recorrido owner que faltaba queda cubierto para los casos descritos; queda pendiente revisión humana del head ampliado del PR #13. El aviso de correo y la transición de carga anterior deben quedar explícitos al aceptar la entrega.

## Borrador para Jira / revisión — no publicado

VB-40/VB-62: recorrido real de owner completado en Preview con negocio QA aislado. Publicación de rango 25–27 excluyendo 26, revisión y reemplazo habitual correctos; guardias conservan borrador/foco; reserva #7 confirma, impide editar su disponibilidad y cancelación libera cupo; retirada contextual de fechas/apertura y bloqueo pasan. Cuatro anchos sin overflow global; barras persistentes y semana pública móvil con horarios reales. Fixtures transitorios retirados, reserva cancelada. Evidencia en este informe; zoom/multinavegador separado con mocks explícitos. No se verificó entrega de correo (Preview sin configurar) y se observó validación transitoria tras crear lugar. PR #13 pendiente revisión del head ampliado; no merge ni cambio a Listo.

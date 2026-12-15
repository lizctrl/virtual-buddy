# Sprint 2 — Verificación de aceptación de VB-40, VB-62 y VB-63

Fecha: 14 de diciembre de 2026, Costa Rica. Rama `codex/frontend-sprint-1`, HEAD `328099b035d4ad6547a61608b86493adeeb48743` más el test local descrito abajo. Alcance confirmado por la propietaria: frontend del Sprint 2 (VB-40 y VB-62), conservando la petición explícita de pruebas de VB-63. No incluye los tickets backend VB-45 y VB-92 ni el resto del backlog.

La fase de pruebas no realizó commit. Posteriormente se autorizó confirmar las pruebas y este informe localmente; sin push, merge, despliegue ni escrituras Jira. El [PR #13](https://github.com/lizctrl/virtual-buddy/pull/13) conserva su head publicado y revisión independiente. Este informe describe trabajo local posterior, aún fuera del PR.

## Plan y criterios revisados

Se reutilizaron los criterios Jira leídos en la revisión inmediatamente anterior: VB-40 (aperturas, precedencia semanal, 409, aislamiento y conservación); VB-62 (320–1440, zoom, textos largos y acciones); VB-63 (teclado, foco, nombres, contraste y asociación de errores). Se revisaron DoD, pruebas e informes existentes y las guías instaladas Next de accesibilidad/use-client.

La respuesta anterior describía el zoom como pendiente sin distinguir toda la evidencia histórica: ya existían Safari200/300 y Chrome200/400 en informes del 10 y 11 de diciembre. Aquí se vuelve a comprobar el código actual en Safari200/300 y se mantiene la evidencia histórica de400 separada; no se inventa una prueba actual al400 ni Firefox/dispositivos físicos.

## Entorno aislado y reproducibilidad

El PostgreSQL anterior en127.0.0.1:5432 no estaba disponible. Los dos primeros intentos de setup fallaron antes de ejecutar tests; no se ocultaron ni se tocaron bases existentes. Se creó un contenedor desechable `vb-sprint2-qa-20261214`, imagen oficial `postgres:17-alpine`, enlazado solo a127.0.0.1:55432 y base `vb_sprint2_acceptance_20261214_01_test`. Sin volúmenes del proyecto ni configuración remota; `.env` no se editó.

El runner temporal carga configuración local, exige hostname localhost, cambia únicamente sus variables de proceso a ese puerto/base de prueba, y ejecuta Vitest con el config existente. Éste valida hostname/sufijo_test, aplica schema y CHECK de emails. No se cambió `vitest.config.ts`. Para repetir: crear otro PostgreSQL desechable y pasar su URL mediante `TEST_DATABASE_URL` al ejecutar `npm test`, conservando el sufijo_test y sin apuntar nunca a una base útil.

Después de finalizar la suite se ejecutó el seed existente únicamente en ese contenedor para probar la UI. Next Webpack enlocalhost:3150 usó esa misma base aislada. La reserva con textos deliberadamente largos se probó además en un banco Vite separado enlocalhost:3129, con API/navegación/imagen de Next adaptadas exclusivamente en archivos temporales; no acredita escritura real ni la carga de imágenes de producción.

Al terminar: Next y Vite detenidos, contenedor detenido y retirado por `--rm`, viewport IAB restaurado y zoom Safari100% (DPR1) verificado. Las bases habituales y remotas quedan intactas.

## VB-40 — Disponibilidad por fechas

### Regresión nueva persistida

`tests/isolation.test.ts`, caso `VB-40 keeps dated slots and bookings unchanged after 409 and unauthorized edits`:

1. Publica apertura EXACT real con reemplazo del horario semanal y fecha futura relativa al día de ejecución.
2. Consulta slots públicos y usa el timestamp/slotId devueltos para reservar como cliente.
3. Guarda snapshot completo de configuraciones flexibles con slots, reservas, horarios semanales y lugares, incluidos registros de otros negocios.
4. PUT y DELETE con reserva activa responden409; cada snapshot posterior coincide exactamente con el inicial.
5. Otro dueño obtiene404 en lectura/edición/eliminación; usar su propio businessId con el ID ajeno tampoco autoriza el cambio. Snapshot idéntico.
6. Sin sesión, GET/PUT/DELETE responden401 y los datos siguen idénticos.

Se ejecutaron también las pruebas existentes de adición/reemplazo de horarios, prioridad de turnos publicados frente a semanal, conservación de fechas independientes, doble reserva concurrente, último cupo, liberación, conflictos y accesos de otros negocios. Son handlers reales con Prisma/PostgreSQL reales; la sesión se simula mediante getCurrentUser en el contrato de la suite. No equivale a probar cookies/origen en cada caso; el login y las lecturas de la revisión UI sí pasan por HTTP real.

### Navegador real

- Owner fixture, AcmeStudio. Alta de un lugar QA con nombre largo sin espacios.
- Evento grupal25dic2026,15:00–16:00CR,60min,15plazas publicado en la base desechable. Aparece como un evento en agenda con0/15 y en disponibilidad con15cupos.
- La API pública de9301 muestra el evento de60min entre turnos individuales, sin duplicar turnos semanales15:00/15:30 superpuestos.
- Selección por teclado del grupo: resumen conserva servicio, negocio, fechaCR, duración, lugar y15/15; Confirmar habilitado. No se confirmó una reserva desde esta UI ni se envió correo.
- Cambiar capacidad del editor a14 crea borrador. Cambiar de negocio abre diálogo modal; Tab/Shift+Tab permanecen entre sus dos acciones, Escape conserva el editor. Cancelar también pide descarte; descarte explícito conserva la sesión publicada15plazas.

**Resultado local:** criterios funcionales y regresiones cubiertos por evidencia real y pruebas. **Cierre pendiente:** revisión humana de PR13 y aceptación final; no se marca Listo ni se afirma prueba owner en Preview.

## VB-62 — Responsive, ampliación y textos largos

### Matriz actual con API real

| Superficie |320|390|768|1440|
|---|---|---|---|---|
| Disponibilidad con nombre largo de lugar |305/305|375/375|768/768|1440/1440|
| Mis citas |305/305|375/375|768/768|1440/1440|
| Mi perfil, editor y error visibles |305/305|375/375|768/768|1440/1440|
| Reserva pública, semana con grupo seleccionado |305/305|375/375|768/768|1440/1440|

Cada celda es clientWidth/scrollWidth del documento: sin scroll horizontal global. Semana mantiene su desplazamiento interno permitido y alternativa Lista. El detalle de sesión con lugar largo, abierto antes de redimensionar, conserva caja/contenido iguales:279/279 en320,349/349 en390,335/335 en768y1440; límites horizontales12…293,12…363,12…364y12…364.

Semana owner a320: viewport x27…278, día25seleccionado x135…262, scrollLeft453 y scrollTop672. Columna de horas fija; día seleccionado visible. En reserva, la selección permanece al cambiar a Semana y todos los anchos mantienen Confirmar habilitado. Mis citas del owner muestra0citas personales, sin copiar sus reservas como dueño.

### Textos largos y zoom real actuales

Banco separado, página real de reserva con servicio/negocio/lugar/dirección sintéticos sin espacios. API simulada explícitamente; botón Confirmar mide231px a320,301a390,679a768 y262a1440. Sin desbordamiento global en los cuatro tamaños. Enter elige día y Espacio elige horario.

Safari, menú nativo Zoom:

| Zoom real |ViewportCSS|client/scroll|Resultado|
|---|---|---|---|
|200%|756|748/748|Fecha y horario seleccionables; resumen y Confirmar accesibles|
|300%|504|498/498|Confirmación simulada completa con textos largos; foco en Cita confirmada|
|100% restaurado|1512|1512/1512|DPR1, escala original restaurada|

DPR2y3 confirman ampliación de página, no cambio de fuente o viewport emulado. Los intentos de atajos de Chrome no modificaron DPR y su automatización nativa no respondió; no se contabilizan como prueba de zoom. Se utilizó Safari para esta verificación. El banco necesitó actualizar la ruta CSS y adaptar next/image antes de funcionar; eso no fue un defecto del producto ni un cambio de su implementación.

**Resultado:** matriz y ampliación actual completadas para estas superficies. **Límites:**400% actual no repetido (existe evidencia histórica Chrome400), Firefox, dispositivos físicos y auditoría universal de cada pantalla no verificados. Revisión de German y validación de aceptación pendientes.

## VB-63 — Teclado, foco, nombres y contraste

- Login real con controles etiquetados. El grupo identifica Servicio/Lugar/Fecha/Duración/Capacidad y muestra cupos en texto.
- Duración0: aria-invalid=true, rango nativo>=1, aria-describedby enlaza resumen y ayuda, Guardar deshabilitado. Capacidad0: aria-invalid=true y descripción explica entero positivo. Corregir ambos recupera el guardado.
- Diálogo de descarte real con nombre y descripción, modal nativo, Tab/Shift+Tab contenidos. Foco visible2pxindigo comprobado. Escape conserva borrador y retorna al control disparador activo.
- Detalle grupal abierto con Enter: foco Cerrar detalle, Tab contenido en el único botón; Escape cierra. Contenido incluye ocupación/capacidad y ausencia de participantes en texto.
- Menú móvil → Mis citas con Enter cierra menú y enfoca main. Ir a fecha → Escape retorna a Ir a fecha.
- Perfil: Editar datos enfoca Nombre. Nombre en blanco al guardar produce error Escribe tu nombre, aria-invalid=true, aria-describedby=account-name-error y foco en el campo. Sin guardado de datos. Cancelar edición devuelve foco a Editar datos.
- Consola limpia en el contexto IAB revisado (consulta final sin errores/advertencias). Sin VoiceOver ni otro lector, ni afirmación de anuncios audibles.

### Contraste medido de muestras actuales

Se leen colores computados del DOM y el primer fondo opaco heredado; se calcula luminancia relativa (OKLCH→OKLab→sRGB lineal oRGB) y razón `(Lmayor+.05)/(Lmenor+.05)`. Muestras de texto sin opacidad/rellenos complejos; no es un escáner universal de accesibilidad ni comprobación de todos los bordes/estados/colores de la app.

| Muestra |Razón medida|
|---|---:|
|Título del diálogo / ámbar50|17,21:1|
|Descripción del diálogo / ámbar50|9,98:1|
|Seguir editando (indigo800/blanco)|10,09:1|
|Descartar y salir (blanco/indigo700)|8,07:1|
|Leyenda Editar disponibilidad / blanco|17,84:1|
|Etiqueta Hora exacta / blanco|7,56:1|

Todas estas muestras superan4,5:1. El foco indigo700 sobre blanco también tiene8,07:1. En perfil se registraron el color de error OKLCH(.455,.188,13.697), el borde y foco nativo; no se asigna una razón al fondo transparente sin resolverlo ni se certifican todos los estados.

**Pendiente explícito:** asociación y anuncio con lector de pantalla real. DOM/árbol accesible y tests no sustituyen esa prueba. La petición de no usar VoiceOver se respetó; no se elimina el criterio de Jira ni se declara WCAG. VB-63 conserva este límite y la dependencia de aceptación deVB-62.

## Resultado de herramientas

- Suite completa con base aislada: **389/389**, **37archivos**,44,18s. Incluye el nuevo testVB-40; el resultado es distinto de las349pruebas solo frontend anteriores.
- Lint global:0errores;1warning previo de export anónimo encommitlint.config.mjs.
- Build Webpack/TypeScript: correcto,39páginas.
- `git diff --check`: correcto.
- Índice ajeno SHA256preservado: `de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952`.
- Cambios de código del producto: ninguno. Cambios persistentes: test de integraciónVB-40, este informe y registros de continuidadAGENTS/MEMORY. No APIs/esquema/dependencias/contratos nuevos.

## Comentarios de Jira preparados — no publicados

### VB-40

Ampliada evidencia de aceptación sobre328099b más testlocal: precedencia y reserva real con slotId;409enPUT/DELETEy404/401sin cambios en snapshots de fechas/slots/reservas/horarios/lugares.389tests completos,build/tipos/lint correctos. UI real con grupo25dic60min15cupos;descarte conserva publicado. ReferenciaPR13; Prueba confirmada localmente en `275508a`; informe incluido en el commit documental posterior, ambos sin push. Revisión humana pendiente; no cerrar automáticamente.

### VB-62

Reverificada matriz320/390/768/1440 en disponibilidad, detalle, Mis citas, perfil y reserva semanal con APIreal. Textos largos y Safari200/300reales en banco declarado con confirmaciónsimulada, foco y escalarestaurada. Evidencia histórica400separada; sinFirefox/dispositivos físicos. PR13,aceptaciónhumana pendiente. No se cambiaestado.

### VB-63

Verificados teclado/modal/focovisible/retorno, controlesinválidos y erroresasociados en grupo/perfil;6muestrascontrastemedidas>4,5. Sinlectorrealporrestricciónexplícita,nocertificaciónWCAG. PR13;lectoryrevisiónhumanapendientes,nopropuestadecierreintegral.

## Confirmación local autorizada

La propietaria autorizó confirmar pruebas y evidencia en la misma rama, sin push mientras German revisa el PR #13. El commit `275508a` contiene exclusivamente las 40 líneas nuevas de `tests/isolation.test.ts`. Este informe se confirma por separado para VB-40, VB-62 y VB-63. No se repitieron suites destructivas para una operación de Git y documentación: la validación anterior corresponde al mismo código. El límite de lector real y la revisión humana pendientes se conservan.

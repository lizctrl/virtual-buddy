# VB-63 — Navegación por teclado de los calendarios compartidos

## Selección y plan

Jira consultado el 2026-12-11: VB-63, HU-044, En curso, Lizbeth, P1; revisión de teclado, foco, nombres e instrucciones en recorridos críticos. La dependencia HU-041/VB-62 tiene entregas previas; el PR #11 de responsive permanece en revisión. Este cambio utiliza esas entregas locales y no necesita ampliaciones de backend. No declara VB-62 ni VB-63 completos.

Se revisaron también VB-41, VB-46, VB-53 y VB-54, ya Listo, y la posible ampliación de lugares VB-111: su modalidad virtual continúa sujeta al contrato BE/VB-110. Se descartó introducir esa integración pendiente.

Plan ejecutado: mejorar MonthGrid existente, separar el cálculo comprobable del destino del foco, añadir regresiones, revisar sus consumidores en navegador y documentar resultados. Misma rama codex/frontend-sprint-1, base32be6c3. Sin commit, push, modificación de PR, merge, despliegue o cambios Jira.

## Problemas corregidos

Antes, cada fecha habilitada era una parada de Tab. Con varios calendarios en un formulario había que recorrer muchas fechas para llegar al siguiente campo. Además, arriba/abajo saltaban una semana pero, si la fecha estaba deshabilitada, buscaban linealmente y podían terminar en otro día de la semana. Inicio/Fin podían salir de la fila al buscar una fecha disponible.

Ahora MonthGrid conserva una única fecha en la secuencia de Tab: última fecha enfocada si sigue disponible, fecha seleccionada, hoy o primera habilitada, en ese orden. Los demás días se recorren con flechas. Tab y Shift+Tab salen del calendario y el retorno conserva la última fecha enfocada. Si no hay fechas habilitadas, no se añade ninguna parada ficticia.

Las flechas horizontales recorren días; las verticales avanzan por semanas conservando columna y saltando fechas deshabilitadas. Inicio/Fin buscan dentro de la misma semana. En los bordes se conserva el foco; cambiar de mes sigue usando los botones existentes. Mover el foco nunca selecciona, cambia una reserva ni ejecuta el callback del día: Enter/Espacio conservan la activación nativa del botón. Las combinaciones Alt/Ctrl/Meta no se interceptan.

La ayuda visible en español está asociada al grupo con aria-describedby. Se conservan botones, nombres, aria-pressed, aria-current, referencias, eventos y estilos actuales; no se introduce un rol grid incompleto ni se reconstruyen componentes. Los cuatro consumidores actuales pasan botones de fecha directos, que MonthGrid reconoce por data-calendar-day.

## Archivos

- app/components/calendar/MonthGrid.tsx: foco itinerante, asociación de ayuda y evento compartido.
- app/components/calendar/month-keyboard.ts: cálculo puro del destino, sin datos de reservas ni APIs.
- tests/accessibility.test.ts: seis regresiones de límites, fechas deshabilitadas, filas, activación y entrada por Tab.
- AGENTS.md / MEMORY.md: continuidad local de la entrega.

## Pruebas y criterios de esta entrega

| Caso | Evidencia observada |
| --- | --- |
| Entrada única por Tab | Desde mes siguiente entra al14dic; solo un botón del selector tiene tabindex0 |
| Salida y retorno | Tab desde16dic pasa a Escribir fecha manualmente; Shift+Tab vuelve a16dic |
| Flechas no seleccionan |14dic→ArrowRight enfoca16dic saltando15deshabilitado, selección sigue14dic |
| Vertical con fechas deshabilitadas |14dic→ArrowDown enfoca28dic, saltando21dic deshabilitado; ArrowUp vuelve14dic, conserva lunes |
| Selección explícita |Enter en16dic actualiza selección; Espacio en Mis citas abre el día13dic |
| Inicio y Fin |Mis citas:11dic→Home enfoca7dic, End enfoca13dic; selección conserva11hasta activar |
| Ningún día habilitado |Febrero sin disponibilidad: cero botones de fecha con tabindex0; Tab pasa al control manual |
| Cambio de mes |Botón mes siguiente conserva foco en toolbar; no se enfoca ni selecciona automáticamente otra fecha |
| Regreso al mes |Reserva14dic y Mis citas13dic: volver restaura foco al botón de esa fecha, tabindex0 |
| Owner |Agenda: ArrowLeft desde13dic enfoca12dic, sin cambiar selección13dic |
| Disponibilidad |11dic→ArrowRight enfoca12dic, selección sigue11dic, una entrada Tab |
| Móvil y escritorio |Disponibilidad a320/390/768/1440px sin desbordamiento horizontal; selector, reserva, Mis citas y owner revisados también a320px; foco visible e instrucciones conservadas |

Banco explícitamente sintético: /private/tmp/vb63-month-keyboard, localhost:3136. DatePicker, BookingCalendar, AppointmentCalendar y AvailabilityPlanner reales; datos y lecturas HTTP simulados. El transporte rechaza escrituras. No se creó, canceló o modificó ninguna reserva ni se escribió en base de datos. Se cerró el banco y se restauró el viewport al terminar.

Validación automatizada:

- npx vitest run --config vitest.frontend.config.mjs:22archivos,221/221 pruebas correctas, seis nuevas.
- npm run build -- --webpack:compilación y TypeScript correctos,39páginas estáticas.
- npm run lint:cero errores, una advertencia preexistente en commitlint.config.mjs. El primer lint detectó una regla de children en un test; se corrigió justificando el overload tipado como en la prueba existente, y se repitió correctamente.
- git diff --check:correcto. Índice previo de tres archivos ajenos conservado byte a byte.

No se usó VoiceOver. No se certifican lectores de pantalla, WCAG integral, zoom real ni otros navegadores/dispositivos. Los datos simulados no acreditan permisos, conflictos, entrega de correos, PostgreSQL ni APIs reales; no cambió ninguno de esos contratos. La suite destructiva de base de datos no se ejecutó para este cambio de navegación. VB-63 permanece En curso y pendiente de revisión humana; no se actualizó Jira ni el PR #11.

## Commit autorizado

El 2026-12-11 la propietaria autorizó un commit local de esta entrega en la misma rama, sin push mientras German revisa el PR #11. Incluye MonthGrid, month-keyboard, las regresiones de accesibilidad y este informe. No hubo cambios funcionales posteriores a las pruebas documentadas; los archivos ajenos y su índice se conservan.

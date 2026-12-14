# VB-62 — Nombres públicos y controles horarios estrechos

2026-12-12 · rama `codex/frontend-sprint-1` · base `84dac8e`.

Corrección solicitada por la propietaria a partir de los dos hallazgos de German en la [revisión del PR #11](https://github.com/lizctrl/virtual-buddy/pull/11#pullrequestreview-6313618042). Esa aprobación correspondía a `93927fa`; no acredita los commits posteriores. Jira no se modifica.

## Cambios

- `app/(app)/businesses/[id]/page.tsx`: el h4 del servicio dentro del flex tiene `min-w-0 max-w-full`, además de `break-words`. Conserva el nombre completo, el badge de duración y el enlace de reserva.
- `app/components/calendar/TimePicker.tsx`: sustituye las columnas fijas por `repeat(auto-fit,minmax(min(100%,3.5rem),1fr))` en tramos, horas y minutos. Reorganiza las filas según el ancho real del contenedor, incluso en formularios anidados. Los botones mantienen altura mínima 44 px; texto sin saltos y números tabulares. En un contenedor inferior a 56 px, la columna puede reducirse al 100%; no se promete legibilidad para anchos arbitrariamente pequeños.
- Solo presentación. No cambian handlers, valores de hora, estado, validación, permisos, contratos, esquema o dependencias. No se oculta el desbordamiento global ni se truncan nombres.

## Reproducción y comprobación en navegador real

IAB sobre `http://localhost:3150`, base local aislada `vb12_1797030208839_ui_test`, correos deshabilitados. Se cambió temporalmente únicamente el nombre del servicio QA 9306 del negocio 9104 a 100 caracteres sin espacios. Se restauró **QA Consulta VB93** al terminar. No se guardaron formularios de disponibilidad ni se enviaron reservas.

El defecto del nombre se reprodujo a 320 px: título de 1044 px dentro de un flex de 205 px, cortado por el contenedor exterior. Después del ajuste:

| Viewport | Ancho de h4 | scrollWidth de h4 | Caracteres conservados |
| --- | --- | --- | --- |
| 320 | 205 | 205 | 100 |
| 375 | 260 | 260 | 100 |
| 768 | 191 | 191 | 100 |
| 1280 | 415 | 415 | 100 |

A 320 px el título ocupa seis líneas (144 px de alto). El documento no desborda y Ver horarios navega al servicio correcto.

El recorte exacto de `09:0` informado por German **no se reprodujo** en las variantes iniciales de este navegador: los botones horarios medían 60 px en habitual y 52 px en bloqueos anidados. Se hizo el ajuste adaptable para evitar depender de un número fijo de columnas cuando se reduce el contenedor. Después, en el formulario de bloqueo por horas:

| Viewport | Menor ancho interior de botón horario | Botones con scrollWidth mayor al ancho interior |
| --- | --- | --- |
| 320 | 81 | 0 |
| 375 | 70 | 0 |
| 768 | 64 | 0 |
| 1280 | 58 | 0 |

También se midió el texto mediante Range: a 320 px, tramos y horas del horario habitual tienen ancho de texto de aproximadamente 30–34 px y botones de 60 px interiores. Se mantuvo el documento sin desbordamiento horizontal en los cuatro tamaños.

Regresión funcional, sin guardar:

- Habitual: Espacio sobre 09:00 y minuto 45 produce input 09:45, mantiene Hasta 17:00.
- Grupal: cambiar a tramo 18–23, elegir 21:00 y minuto 15 produce 21:15 y botón seleccionado con aria-pressed=true.
- Disponibilidad individual por intervalos: Espacio en 24:00 · Fin del día conserva cierre 24:00, input readonly de texto y Desde 09:00.
- Se cancelaron los tres editores; el formulario anidado de bloqueos se abrió y canceló sin publicar cambios. Viewport restablecido. Sin errores de consola al finalizar.

## Comprobaciones de código

- 278/278 pruebas frontend en 24 archivos, Node 24, configuración temporal que excluye las cuatro suites destructivas de base.
- Build Webpack y TypeScript correctos; 39 páginas generadas.
- Lint: 0 errores y una advertencia previa en `commitlint.config.mjs`.
- `git diff --check` correcto. No se añadieron pruebas que únicamente repitan clases CSS.

Servidor QA detenido y nombre temporal restaurado. No se modificaron `.env`, Neon, datos de desarrollo, APIs, esquema o credenciales. No se enviaron correos ni se utilizó VoiceOver. Sin nueva certificación WCAG, zoom real u otros navegadores; Preview y checks del nuevo commit deben comprobarse tras publicar. Se conserva el resto del índice y los archivos sin commit.

# VB-70 — QR de reserva en formato vectorial

Fecha: 2026-12-11. Rama: `codex/frontend-sprint-1`. Trabajo local, sin commit ni push en esta tarea; PR #11 sin actualizar.

## Alcance y estado comprobado

Se consultó Jira antes de implementar: VB-70 (HU-051, generar códigos QR de reserva), asignado a Lizbeth, Por hacer, P2/Futuro. Su dependencia VB-69 está Listo. La descripción todavía indica que no hay generador, pero el repositorio ya incluye generación y descarga PNG para negocios y servicios. Esta entrega mejora esa implementación; no modifica prioridades, sprint ni estado de Jira.

Se agrega descarga SVG para imprimir y ampliar sin perder nitidez. Se conserva PNG, la vista previa, el enlace público, los mensajes existentes y el comportamiento de cierre y foco. No requiere cambios de backend, APIs, base de datos ni dependencias.

## Archivos y criterios

- `app/lib/booking-qr.ts`: genera ambos formatos con la biblioteca `qrcode` existente, igual margen de cuatro módulos, colores y corrección M. Reutiliza `publicShareData` para construir únicamente la ruta pública del negocio o servicio. Conserva los campos PNG anteriores y agrega `svg` y `svgFilename`.
- `app/components/directory/BookingQr.tsx`: dos enlaces de descarga identificados por formato, disposición adaptable y explicación breve de su uso. No incorpora nombres en el archivo ni texto privado en el SVG.
- `tests/booking-qr.test.ts`: conserva decodificación real del PNG de negocio y servicio; comprueba nombres SVG, estructura vectorial y ausencia de scripts, referencias externas y fragmentos privados en su marcado.

La generación ocurre localmente en el navegador, sin enviar la sesión a servicios de QR externos. Las verificaciones de publicación y permisos siguen siendo responsabilidad de las rutas existentes; un QR no concede acceso ni conserva disponibilidad.

## Pruebas y resultados

- Suite frontend: 248/248 pruebas, 22 archivos, correcta.
- ESLint completo: cero errores; una advertencia preexistente en la configuración de commitlint.
- Compilación de producción con Webpack y TypeScript: correcta, 39 páginas estáticas.
- Banco de pruebas local con el componente y generador reales, negocio/servicio ficticios y adaptadores temporales para Next Image/Link: ambos formatos aparecen con nombres específicos `business-23` / `service-23`; la URL pública elimina la ruta de perfil, query y fragmento del origen ficticio.
- Escape cierra el panel y devuelve foco a Código QR; Enter vuelve a abrirlo. Ambos enlaces caben sin desbordamiento horizontal a 320, 390, 768 y 1440 px.
- No se usó VoiceOver, no se crearon datos en la base ni se hicieron escrituras remotas.

## Limitaciones y comprobaciones pendientes

La automatización del navegador bloqueó la descarga SVG por tratarse de un enlace `data:`. No se eludió esa restricción: se verificaron el marcado generado y los atributos de descarga, pero no un archivo descargado desde ese navegador. Queda pendiente descargar ambos formatos manualmente, abrir el SVG y escanearlo con un teléfono, incluyendo una impresión real. La decodificación automatizada de esta entrega cubre el PNG; no acredita una lectura óptica del SVG impreso.

La prueba de navegador usa datos ficticios y adaptadores temporales fuera del repositorio; no sustituye una prueba de integración en Preview ni verifica nuevamente la retirada de negocios/servicios. No se declara el ticket completo ni se modifica Jira sin revisión y aprobación.

## Borrador para Jira — no publicado

VB-70: ampliada la generación de QR existente con descarga SVG y ayuda de formato, manteniendo PNG y destinos públicos seguros. Archivos y evidencia arriba. 248 pruebas frontend correctas; lint y compilación correctos. Pendientes: descarga manual, escaneo e impresión, revisión humana y referencia a un PR futuro. Esta entrega sigue local y no está incluida en PR #11.

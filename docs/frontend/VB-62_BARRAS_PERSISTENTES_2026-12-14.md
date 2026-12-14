# VB-62 — Menú lateral y navbar persistentes en escritorio

14 de diciembre de 2026, Costa Rica. Rama `codex/frontend-sprint-1`, sobre `f448974`; sin commit ni push. Requisito explícito de la propietaria: «en pc el menu lateral y el navbar siempre deben de estar presentes».

## Implementación

`app/components/layout/AppLayout.tsx` sigue siendo la única instancia compartida por las rutas internas. El lateral conserva la altura de viewport y su desplazamiento independiente. Se añade una barra superior al mismo layout, fuera del área desplazable de main; la columna derecha tiene min-height:0 y flex para limitar ese scroll al contenido.

- Escritorio/tablet desde 768 px: lateral y navbar visibles simultáneamente. Navbar muestra sección activa, acceso a notificaciones y perfil según la sesión existente.
- Usuario anónimo: muestra acceso a iniciar sesión conservando el servicio seleccionado. No ofrece controles privados.
- Móvil: conserva el menú desplegable existente. La barra de escritorio no duplica el menú completo ni añade una segunda comprobación de sesión.
- Las páginas internas no crean su propio navbar/sidebar. Portada, login y registro conservan su layout independiente.
- Los cambios de ruta conservan el shell y actualizan título/estado activo; el foco pasa al contenido. Los accesos tienen nombre accesible y tamaño mínimo de 44 px.

Archivos: `app/components/layout/AppLayout.tsx`, `tests/frontend-persistent-shell.test.ts` y `FRONTEND_GUIDELINES.md`. La regla queda registrada como decisión permanente del producto en las guías de frontend.

## Pruebas

Cuatro nuevas pruebas de interacción: menú principal único y accesos rápidos con una sola petición de sesión del layout; identidad de header/aside/main al cambiar ruta; login de invitado con next del servicio y ausencia de accesos privados; menú móvil, Escape y enlace Saltar al contenido.

La suite frontend pasa **365/365 (34 archivos)**. La suite completa pasa **405/405 (38 archivos)** en PostgreSQL desechable. Build Webpack/TypeScript correcto, 39 páginas. Lint global: 0 errores, 1 advertencia previa. Sin cambios de APIs, esquema, dependencias o permisos.

## Navegador real

Next Webpack localhost:3150, cookie de cuenta owner QA y seed en contenedor efímero postgres17-alpine, enlazado solo a127.0.0.1:55432; base vb_sprint2_acceptance_20261214_01_test. No se editó .env ni se tocaron bases habituales/remotas.

- Escritorio1440×850, editor de disponibilidad abierto: main tiene781px de alto y2677px de contenido. Tras Control+End, scrollTop896,5; navbar permanece en y0…69 y lateral en y0…850. Documento sin overflow horizontal.
- Panel → Abrir mi perfil (navbar) → Abrir notificaciones: ambos elementos siguen visibles y título cambia correctamente. Foco termina en MAIN; sidebar conserva la ruta activa. No se enviaron formularios de perfil ni reservas.
- Responsive con editor abierto:

| Ancho |Sidebar|Navbar|Ancho main|scrollWidth documento|
|---|---|---|---:|---:|
|320|Menú móvil|Oculto|305|305|
|390|Menú móvil|Oculto|375|375|
|768|208px|Visible|560|768|
|1440|256px|Visible|1184|1440|

- A320, Enter abre Menú y Escape lo cierra devolviendo el foco a Menú. Sin desbordamiento.
- Consulta final de consola en IAB: sin errores/advertencias.
- Viewport restaurado y pestaña temporal cerrada; Next detenido y PostgreSQL temporal retirado. Sin VoiceOver.

## Límites

La revisión verifica estos recorridos en Chromium/IAB. No afirma matriz exhaustiva de dispositivos/navegadores ni lector real. No verifica un navbar nuevo en Preview: el código permanece local, por instrucción de no hacer push mientras German revisa el PR #13. Las pruebas de sesión del componente usan mocks; el recorrido del navegador usa cuenta y API reales del entorno QA.

## Borrador Jira, no publicado

Requisito explícito PO implementado en AppLayout: menú lateral y navbar persistentes en escritorio, scroll limitado a main y accesos según sesión, conservando móvil. Cuatro pruebas nuevas y verificación real de scroll y navegación Panel/perfil/notificaciones; 320/390/768/1440 sin overflow. 405 suite completa, build/tipos/lint correctos. Cambios locales posteriores a PR #13, aún sin commit/push; revisión humana pendiente. No cerrar automáticamente VB-62.

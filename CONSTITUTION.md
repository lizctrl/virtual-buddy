# Constitución de frontend — Virtual Buddy

Estas reglas permanentes reflejan decisiones explícitas de la propietaria. Aplican junto con AGENTS.md, FRONTEND_GUIDELINES.md y DESIGN_SYSTEM.md. Una refactorización o cambio de estilo debe conservarlas.

## Navegación siempre presente en tablet y PC

Decisión ratificada el 15 de diciembre de 2026:

- En tablet y PC, el menú lateral y el navbar (barra superior) permanecen visibles mientras se desplaza el contenido y se navega entre rutas de la aplicación.
- Desde 768 px de ancho de viewport CSS (`md`), el menú lateral se muestra sin tener que abrir un botón. En tablet puede ser compacto; en PC conserva su ancho de escritorio.
- El navbar pertenece al layout compartido y queda fuera del área de scroll del contenido. No debe desaparecer al bajar por la agenda, formularios o listas, ni ocultarse automáticamente al desplazarse.
- Solo el contenido principal tiene scroll vertical independiente; el menú puede tener su propio scroll si la altura disponible lo requiere, sin desplazar el navbar fuera de la pantalla.
- Reutilizar una única instancia de AppLayout. No duplicar menús, barras, consultas de sesión ni controles de cuenta por página.
- Mantener foco visible, acceso por teclado, enlace para saltar al contenido, sección activa y controles accesibles. El layout no debe tapar acciones ni generar desbordamiento horizontal global.
- En móvil, o cuando el zoom reduce el viewport CSS por debajo de 768 px, mantener el menú adaptable y sus opciones equivalentes. No forzar columnas laterales que impidan usar el contenido.
- La regla aplica a Panel, Explorar, negocio público, reserva de servicio, Mis citas, notificaciones, perfil y ayuda dentro del shell. Login, registro y portada mantienen sus layouts específicos.

Implementación de referencia: app/(app)/layout.tsx y app/components/layout/AppLayout.tsx. No sustituir por barras desplazables dentro de main.

Criterio de revisión: comprobar tablet (768/1024 px) y PC (1440 px), con contenido suficientemente largo y scroll real del main, además de cambio de ruta. Verificar ambos elementos visibles antes/después y ausencia de pérdida de acciones. Una captura sin scroll no acredita persistencia.

## Estilo del calendario

Referencia aprobada el 15 de diciembre de 2026: blanco limpio, líneas sutiles, acciones/selección verde petróleo y citas pastel con texto legible. Conservar estados textuales, horas de Costa Rica, navegación mes/semana/día/lista, foco, detalles y controles existentes. Los colores no sustituyen las etiquetas ni alteran reglas de reserva o permisos.

## Regreso desde la barra superior

Decisión de PO del 15 de diciembre de 2026: el navbar compartido siempre ofrece
«Volver», también en móvil. Usa la entrada anterior del historial del navegador;
no sustituye el regreso por una ruta padre fija. Si una pestaña se abrió sin
historial anterior, lleva a Explorar. Control de 44 px, etiqueta accesible y foco
visible. En móvil la barra superior permanece sticky; desde 768 px conserva su
posición fuera del scroll independiente del contenido.

## Identidad visual aprobada — 17/12/2026

Paleta verde petróleo/turquesa, Inter e iconos Lucide. No usar morado, violeta ni lila en componentes. La nueva identidad sustituye las referencias cromáticas anteriores; conserva navegación persistente desde 768px, Volver, permisos, estados textuales y funcionamiento de reservas.

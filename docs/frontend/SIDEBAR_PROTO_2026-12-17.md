# Menú lateral y distribución del prototipo — 17/12/2026

## Cambio autorizado

Rama codex/uxui-teal-redesign. Referencia visual: https://virtual-buddy-diseno-uxui.auroracord1.chatgpt.site/. Menú petróleo oscuro, selección menta, identidad del negocio, grupos Gestión / Tu cuenta, iconos Lucide. El contenido mantiene superficies claras. No se copiaron datos del prototipo.

Las acciones originales de SectionNavigation se presentan una sola vez en el lateral mediante un portal React y SidebarSlotsContext. La página conserva la selección, permisos, consultas, handlers y protecciones existentes. Fuera del shell se conserva la barra original. Durante la solicitud de activación se retira el contenido del portal para que no queden controles activos provenientes de una sección oculta.

El dashboard coloca el resumen y las acciones de agenda en una cabecera petróleo, con tarjeta informativa a la derecha; indicadores en tonos suaves; agenda de hoy y resumen a la izquierda, próximas citas/automatización/enlace público a la derecha. Se conservan los tres indicadores de clientes y las dos estimaciones de ingresos, sin inventar ingresos, reservas, pagos ni estados. El orden DOM coincide con el visual.

## Archivos de esta tarea

- app/components/layout/AppLayout.tsx: shell oscuro y destinos para contenido del dashboard, cierre móvil y retorno de foco sin desplazar el de diálogos.
- app/components/layout/SidebarSlots.tsx: identidad del negocio y contexto de los espacios de presentación.
- app/components/ui/SectionNavigation.tsx: reubica las acciones existentes, sin duplicarlas.
- app/components/ui/AppIcon.tsx: iconos para cada sección de gestión.
- app/(app)/dashboard/page.tsx: iconos e identidad a partir del negocio real; portal desactivado durante creación/activación.
- app/components/dashboard/OwnerHome.tsx y app/globals.css: distribución, tonos y contraste del shell/tarjetas.
- tests/frontend-persistent-shell.test.ts y tests/design-theme.test.ts: regresión de acciones, retirada al ocultar la sección, cierre/foco móvil y contraste del lateral.
- AGENTS.md, MEMORY.md y DESIGN_SYSTEM.md: notas y reglas vigentes.

## Validación

- 444/444 pruebas frontend, 43 archivos. Incluye dos casos nuevos de integración del shell y tres pares nuevos de contraste AA; las 439 anteriores se conservan.
- Build Webpack y TypeScript correctos: 43 páginas generadas.
- ESLint sin errores; advertencia previa de commitlint.config.mjs conservada.
- Navegador con sesión Owner real y PostgreSQL local en localhost:3167: dashboard, Servicios, catálogo QA existente, Disponibilidad y Agenda responden desde el lateral. Cuenta, selector y métricas reales conservados.
- Escritorio observado a 1492px CSS: lateral oscuro con identidad, iconos y una sola navegación de gestión; tarjetas y acciones visibles.
- Tablet 768×1024: sidebar 208px, altura 1024px, navbar top=0; scrollWidth=innerWidth=768; un único menú de gestión.
- Móvil 390×844: scrollWidth=375 sin overflow global; Menú abre y una acción de gestión cierra el menú y cambia la sección. La corrección final de foco queda cubierta también por la regresión automatizada.
- Disponibilidad: cambiar servicio marca un borrador; intentar Agenda muestra Salir de disponibilidad sin guardar. Seguir editando conserva la selección; cancelar el editor exige Descartar y salir. Se descartó únicamente ese borrador QA sin publicar horarios.
- Viewport temporal restaurado. Sin uso de VoiceOver ni afirmación de certificación WCAG integral.

## Alcance y pendientes existentes

No se cambiaron APIs, autenticación, base de datos ni contratos. No se creó una reserva nueva ni se guardaron cambios de servicios/horarios/perfil durante esta tarea. La prueba de reserva/cancelación real previa sigue documentada en PRUEBAS_REALES_OWNER_CLIENTE_2026-12-17.md.

La protección de borradores de Catálogos y servicios conserva su alcance previo: cambios internos de editor/catálogo y aviso antes de recargar. Salir a otra sección del dashboard no estaba protegido por ese módulo; se observó esta limitación preexistente y no se amplió la lógica en el ajuste visual. La protección de disponibilidad entre secciones sí fue verificada.

Sin commit, push, merge, publicación, cambios en Neon ni modificaciones del PR #15. Quedan pendientes de revisión humana las diferencias de detalle visual y la validación de otros navegadores.

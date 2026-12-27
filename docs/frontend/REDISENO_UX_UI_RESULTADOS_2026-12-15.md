# Rediseño UX/UI — implementación y validación

Fecha: 2026-12-15. Rama: `codex/frontend-sprint-1`. Implementación validada localmente. Commit autorizado posteriormente por la
propietaria; sin push, merge, despliegue ni modificaciones al PR #15 o Jira.

## Diagnóstico y decisiones

La auditoría previa se conserva en REDISENO_UX_UI_AUDITORIA_2026-12-15.md.
El perfil anteponía una portada decorativa y múltiples acciones de compartir al
catálogo. El directorio tenía un hero oscuro sobredimensionado; la página de
reserva mezclaba compartir, refrescar y confirmar con la misma prominencia.
Se priorizó nombre → servicio → horario → resumen → confirmación automática.
Se mantuvo la identidad blanca/índigo y el calendario pastel aprobado.

Trabajo con tres subagentes expresamente solicitados: diseño compartido, perfil
público y auditor UX/QA independiente. El principal revisó sus diffs, coordinó
el flujo y realizó validación real de navegador. No se cambiaron APIs, modelos,
autenticación, permisos, duraciones ni disponibilidad del servidor.

## Cambios por archivo

| Archivo | Resultado |
| --- | --- |
| app/globals.css | Tokens claros de superficie, tinta, marca, bordes, radios, sombra y Geist efectiva |
| app/components/ui/Button.tsx | Primario, secundario y peligro coherentes, controles44px |
| app/components/layout/AppLayout.tsx | Navegación activa, superficies y líneas sutiles; misma geometría persistente |
| app/(app)/businesses/[id]/page.tsx | Identidad compacta, filtros reales, selección única por radio, resumen y CTA contextual; lg dos columnas/móvil acceso temprano |
| app/components/directory/PublicShare.tsx | Compartir/copia/WhatsApp/QR agrupados, Escape y copia manual preservados |
| app/(app)/services/[id]/page.tsx | Progreso real de tres pasos, cabecera compacta, resumen lg, salto móvil al resumen y refresco secundario; handlers intactos |
| app/(app)/explore/page.tsx | Cabecera breve, resultados más cerca y tarjetas sin portada sintética |
| app/(app)/notifications/page.tsx | Bandeja blanca y estados con iconos/colores semánticos; total no confundido con no leídos |
| app/(app)/profile/page.tsx | Identidad clara, datos y foto URL con jerarquía consistente |
| app/components/help/HelpCenter.tsx | Superficies, ayudas y acciones coherentes sin cambiar contacto/recorrido |
| tests/frontend-business-profile.test.ts | Cuatro pruebas de selección, categorías, negocio sin reservas y compartir/Escape |
| DESIGN_SYSTEM.md | Tokens, patrones y decisiones reutilizables actualizados |
| AGENTS.md / MEMORY.md | Trazabilidad de tarea y limitaciones |

TimeGrid.tsx ya tenía el cambio de clic simple solicitado previamente; se
preservó y no se atribuye a este rediseño. También se preservaron documentos,
cambios e índice ajenos. No se añadieron dependencias ni imágenes comerciales.

## Pruebas automatizadas

- Node24.23.0: `node node_modules/vitest/vitest.mjs run --config vitest.frontend.config.mts`: **396/396, 38 archivos**. Repetida tras corregir acceso móvil/progreso, sin fallos.
- `npx tsc --noEmit`: correcto.
- Build Next16.4.6 Webpack con Node24: compilación y TypeScript correctos,
  generación39/39. Se detuvo temporalmente el servidor de pruebas para evitar
  colisiones de .next y se reinició en localhost3158.
- `npm run lint`: cero errores; advertencia preexistente en
  commitlint.config.mjs:9 import/no-anonymous-default-export. Lint focalizado de
  los archivos de esta entrega limpio.
- `git diff --check`: correcto.
- Las pruebas frontend incluyen APIs simuladas para ramas controladas. No son
  certificación de base, correo ni concurrencia real. No se ejecutó una suite
  backend destructiva para cambios exclusivamente de presentación.

## Navegador real — localhost3158

Datos de desarrollo existentes: Acme Studio9101 y servicios9301/9302. Cuenta
seed owner usada también como cliente, sin cambiar sesión de la propietaria.
No se muestran esos datos como contenido comercial real de producción.

1. Antes/después del perfil y reserva inspeccionados y capturados en el chat.
2. Categorías Cortes/Barba actualizan servicio, duración y URL correcta.
   Flecha de teclado entre radios actualiza selección y resumen; foco visible.
3. Compartir despliega sus acciones; QR conserva explicación de enlace local;
   Escape cierra y devuelve foco. No se enviaron mensajes WhatsApp.
4. Perfil y reserva:320/360/390/768/1024/1440/1920px, scrollWidth igual a
   clientWidth al finalizar. En móvil con scrollbar el clientWidth es menor al
   viewport; no se confundió esa diferencia con overflow.
5. Explorar, Notificaciones, Mi perfil y Ayuda revisados a
   360/390/768/1024/1440/1920px sin overflow horizontal observado. Capturas de
   cada pantalla emitidas en la conversación. No hay archivos JPG de captura
   guardados en el repositorio por el adaptador usado.
6. Hallazgo propio: «Confirmación» desbordaba320/360px con selección activa.
   Se corrigió distribución del progreso y se verificó320px sin overflow.
7. Tablet768px: al enfocar la nota al final del formulario, main pasó a
   scrollTop904 (contenido1735px/alto831px). Barra superior top0 y menú top85
   permanecieron visibles. Viewport override restaurado al finalizar.
8. E2E real: negocio → categoría Cortes →9301 →16dic2026 09:00–09:30 CR →
   resumen/nota QA → Confirmar. Respuesta visible **Cita confirmada #9407**,
   automáticamente, sin intervención de owner. Mensaje correcto de correo no
   configurado; no se acreditó envío ni entrega de correo.
9. Mis citas mostró la cita9301/Acme Studio el16dic09:00. Panel mostró la
   misma reserva y detalle con nota QA. Owner canceló exclusivamente9407 tras
   confirmación contextual; detalle verificó **Cancelada**. La disponibilidad
   del día volvió a18 horarios. La fila cancelada y sus notificaciones quedan
   como evidencia QA; no se borraron datos ni se alteraron otras citas.
10. La cuenta vio avisos internos «Cita confirmada» y «Cita cancelada» de9407.
    Como owner y cliente son la misma cuenta, esto no acredita entrega a dos
    cuentas independientes.

## Revisión independiente final

El auditor UX encontró CTA potencialmente enterrado bajo catálogos largos y
retorno de40px. Se corrigieron dos columnas desde lg, acceso móvil arriba y
retorno44px. Revisión final: sin nuevos bloqueantes en el diff, selección,
contratos y recuperación409 preservados. Repetición intencional del enlace de
continuar arriba/en resumen en móvil; no se repite en cada tarjeta.

## Límites y pendientes reales

- Sin Preview ni validación multibrowser en esta entrega; no certificación
  WCAG completa, VoiceOver ni pruebas con usuarios. Teclado, foco, labels,
  contraste visual y responsive revisados localmente en Chrome.
- El API público no entrega fotos/banner/logo reales, precios, profesionales
  ni horario general del negocio: se omiten. Foto personal sigue siendo URL,
  no subida de archivo. No se inventan reviews ni datos comerciales.
- Multiservicio sigue sujeto a VB-173/VB-174 y contrato backend; selección actual
  es única. Cancelación por cliente y avisos externos conservan contrato actual.
- La consola del navegador con extensiones mostró hidratación por atributo
  inyectado `cz-shortcut-listen` en body; no se amplió suppressHydrationWarning
  ni se ocultó el aviso. Requiere comparación en navegador limpio para aislarlo.
- Nombres largos tienen min-w-0/break-words. No se cambió nombre de negocios
  locales ni se acreditó un fixture visual exhaustivo de cadenas límite.
- Sidebar/navbar mantienen su contrato desde768px; móvil conserva Menú.
- Servidor manual disponible en http://localhost:3158/businesses/9101.

## Preservación

Rama conservada. Hash SHA256 de `git diff --cached` antes/después:
`de39d757f6023c262898d9f7d218a2b71e838d0f101b2a33b0abfefc87727952`.
El commit autorizado del rediseño incluye sus diez archivos de aplicación,
DESIGN_SYSTEM.md, las dos evidencias del rediseño y la nueva suite de perfil.
TimeGrid y las notas mezcladas de AGENTS.md permanecen locales para conservar
el trabajo previo. El índice ajeno se conserva mediante commit --only.
Sin push ni cambios a PR #15. La aprobación comercial final
corresponde a revisión humana; no se marca ningún ticket como Listo.

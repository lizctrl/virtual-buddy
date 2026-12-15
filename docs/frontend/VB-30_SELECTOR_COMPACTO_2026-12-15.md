# VB-30 — Selector compacto de negocios (2026-12-15)

Petición expresa: búsqueda y selección en una sola línea horizontal fina, inspirada en la referencia visual aportada. Jira VB-30 leído en vivo: Por hacer, Lizbeth, High; dependencia VB-16 Listo. Sin cambios Jira.

Se reutiliza BusinessSelector y sus Input/Select nativos. Se sustituye la tarjeta vertical por una barra de 46 px totales (controles de 44 px), ancho máximo 448 px, bordes discretos y extremos redondeados. Búsqueda con lupa, selección contigua y limpieza dentro del campo; sin títulos/párrafos visibles adicionales. Etiquetas accesibles y estado de resultados conservados. Sin cambios de filtro, API, permisos o protección de borradores.

Archivos: app/components/dashboard/BusinessSelector.tsx y BusinessSelector.module.css.

Validación: 39/39 pruebas existentes de business-selection y frontend-business-draft-switch pasan; ESLint del componente sin errores. Prueba visual con componente/CSS reales en fixture local sin API: escritorio 1920 px barra 448×46, input/select alineados y 44 px de alto. A 320 px barra 288×46, input y select y=111 y h=44, documento scrollWidth=320. Búsqueda jose encuentra Barbería San José; cambiar a negocio 2 limpia filtro; limpiar devuelve foco; nombre de estrés largo no aumenta scrollWidth. Fixture inicialmente usaba ruta CSS caducada; se corrigió a CSS compilado real antes de medir. Viewport restablecido, pestaña cerrada y servidor detenido. No certifica recorrido autenticado de Panel/Preview, ni build nuevo. Sin VoiceOver.

Preferencia visual adicional de la propietaria: calendario blanco y limpio, separadores ligeros, violeta en acciones y eventos pastel, según segunda referencia. No se ha hecho un rediseño global por esta preferencia; se conserva para próximos ajustes.

Misma rama codex/frontend-sprint-1; sin commit, push ni modificación del PR #15. Propuesta de comentario Jira disponible en este informe; no publicada.

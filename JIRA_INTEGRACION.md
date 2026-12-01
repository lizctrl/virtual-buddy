# Jira + Codex — conexión y permisos verificados

**Actualización posterior — Sprint 1 nativo (2026-11-30):** se habilitaron Sprints en Funciones de Virtual Buddy. Jira creó automáticamente **VB Sprint 1, ID35, board68**; se reutilizó sin duplicarlo. Se añadieron los nueve padres preparados: VB-13, VB-14, VB-16, VB-17, VB-19, VB-20, VB-21, VB-25 y VB-92. VB-20 conserva sus subtareas VB-124/125. Estado verificado **future**, sin fechas ni inicio; responsables y estados Por hacer conservados. [Abrir backlog](https://lizmonram.atlassian.net/jira/software/projects/VB/boards/68/backlog). Evidencia: [SPRINT_1_2026-11-30.json](docs/jira/SPRINT_1_2026-11-30.json). Las menciones anteriores al error «no admite sprints» describen el estado previo a esta habilitación, ya resuelta.

**Actualización posterior a aprobación:** OAuth de escritura completado, backlog aplicado y verificado. Lizbeth FE/PO y German Alonso (cuenta alonso montero) BE confirmados. Las afirmaciones de solo lectura/roles pendientes en el registro anterior describen la fase B; no el resultado actual. La allowlist persistente sigue restringida: escritura se habilitó solo en el cliente temporal, limitada a operaciones aprobadas. Detalle vigente en JIRA_MAPPING.md e INFORME_JIRA_BACKLOG.md. Sin borrados, transiciones ni publicaciones.

Actualización: 2026-11-30. Servidor oficial [Atlassian MCP](https://mcp.atlassian.com/v2/mcp), Streamable HTTP. OAuth completado; configuración personal en `/Users/lizbethmontero/.codex/config.toml`, nunca en variables de la app ni repositorio. No se extrajeron tokens del llavero ni se compartieron credenciales.

Documentación usada para la configuración: [Atlassian oficial](https://atlassian.github.io/atlassian-mcp-server/), [OAuth Atlassian](https://support.atlassian.com/atlassian-ai-gateway/docs/configure-oauth-2-1/) y [MCP Codex](https://developers.openai.com/codex/mcp).

## Registro histórico de fase B — acceso de lectura

- Sitio verificado: [lizmonram.atlassian.net](https://lizmonram.atlassian.net).
- Cloud ID: `d66b3ac4-f809-4679-be22-cae7c8c27e9a`.
- Proyecto **Virtual Buddy**, clave **VB**, ID **10067**, team-managed software. Board **68**.
- Lecturas exitosas: identidad, recursos accesibles, proyecto, 26 tickets completos en búsqueda, épicas, usuarios asignables, estados, metadata de creación y versiones. Snapshot mínimo sin correos ni secretos: [JIRA_INVENTARIO_2026-11-30.json](docs/jira/JIRA_INVENTARIO_2026-11-30.json).
- Usuarios asignables: Lizbeth Montero y MAURICIO ENRIQUE PILLAJO TITUAÑA. Roles de trabajo sin confirmar; la usuaria rechazó el mapeo inferido. No cambiar assignees actuales.

## Permisos originales de fase B

OAuth anuncia Jira `access: read-only`. Scopes solicitados: read:me, read:account, offline_access, read:jira:agent-interface, search:jira:agent-interface. Esto no afirma revocar concesiones históricas: no se consultaron ni modificaron.

Allowlist local: atlassianHome, atlassianUserInfo, discover, executeRead, getAccessibleAtlassianResources, getJiraIssue, listJiraIssueComments, searchJiraIssuesUsingJql. **executeWrite y executeDestructive excluidas**. Consultar proyectos con filtros action=create/edit devolvió VB; no demuestra posibilidad de escritura con OAuth actual ni permiso para editar cada campo. No se probó creando un ticket.

La configuración MCP es personal/global; trabajar solo en VB es instrucción de AGENTS.md, no aislamiento técnico del servidor a ese proyecto.

## Resolución de acceso y límites

Este chat no incorporó herramientas nativas del servidor añadido durante su ejecución. El catálogo OAuth sí respondió. El intento inicial de reutilizar el chat activo falló por bloqueo del escritor. La lectura se resolvió mediante un cliente determinista JSON-RPC del `codex app-server` oficial con contexto técnico **efímero y read-only**, sin turno de modelo, agente delegado, conversación persistente nueva ni extracción de secretos. Antes de cada llamada verificó readOnlyHint=true. Los resultados se inspeccionaron, no solo el catálogo.

Límites reales: board no admite sprints (400); no Code Review; cero versiones; creación no expone Sprint/fixVersions/puntos/estimación; metadata editable no habilitada para esta cohorte. Metadata/acciones exactas en [JIRA_MAPPING.md](JIRA_MAPPING.md). No inventar IDs ni usar Listo como Code Review.

## Secuencia que se siguió tras aprobación

El plan completo está preparado para aprobación de fase B. Antes de escribir: aprobar tabla, prioridades, asignaciones y configuración necesaria; confirmar identidades/capacidad; habilitar scopes/herramientas mínimos de escritura y verificar operaciones soportadas. Mantener borrado deshabilitado. Después ejecutar por lotes pequeños y reconsultar cada resultado, preservando historial. La autorización de organizar un backlog no habilita desplegar, cerrar sprints, publicar releases ni marcar Done.

**Resultado al terminar fase B:** cero escrituras. El resultado posterior aprobado consta en INFORME_JIRA_BACKLOG.md: 141 tickets creados, 13 existentes completados, 184 enlaces y dos versiones sin publicar; sin borrados ni transiciones.

# VB-63 — Visibilidad de contraseña (2026-12-15)

Petición expresa de la propietaria: agregar ojo para comprobar la contraseña escrita. Cambio de usabilidad/accesibilidad en el Input existente, sin otro formulario ni contrato de autenticación.

El campo permanece oculto por defecto. Solo inputs de tipo password muestran botón de 44 px para alternar password/text, con type=button para no enviar formularios, aria-label, aria-pressed y aria-controls. Estado independiente por campo. Se aplica a login, contraseña nueva y confirmación en registro. Se conserva label/error/disabled y se reserva espacio para el icono. No se registran contraseñas ni se persisten preferencias de visibilidad.

Archivo de producto: app/components/ui/Input.tsx.

Validación: 13/13 pruebas frontend-ui y suite completa 392/392 (37 archivos) con Node24.23.0; TypeScript y ESLint correctos. Navegador local3158: ojo alterna password/text/password, botón no envía, URL permanece login; registro primer campo visible mientras confirmación sigue oculta. No se inició sesión, creó cuenta ni envió formulario. El texto de prueba del campo es redactado por el entorno de automatización; no se usa comparación de literal como evidencia de conservación exacta. No se guardan valores del campo en el informe. Sin VoiceOver. No se repitió build de producción tras este cambio para preservar el servidor de prueba manual; TypeScript y compilación dev verificados.

Sin backend, API, cambios Jira, push, merge, despliegue o actualización PR #15. Commit local separado de calendario y selector, preparado por autorización posterior de la propietaria.

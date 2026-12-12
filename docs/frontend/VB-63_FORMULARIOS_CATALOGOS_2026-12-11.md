# VB-63 — Validación accesible de catálogos y servicios

Fecha: 2026-12-11. Rama `codex/frontend-sprint-1`, base `bc604a3`.

## Alcance

Se completa la validación de los formularios existentes de creación de catálogo, creación de servicio y edición de duración dentro del alcance de accesibilidad de VB-63. No se cambian contratos de API, permisos, modelos ni dependencias. Esta entrega no cierra automáticamente el ticket.

- `CatalogsServices.tsx`: errores asociados a cada campo mediante los componentes Input/Select existentes; foco en el primer campo inválido y mensajes en español. Las validaciones locales limpian los avisos generales anteriores.
- `catalog-form.ts`: nombres normalizados de hasta 100 caracteres, catálogo perteneciente a la lista del negocio y duración entera de 1 a 480 minutos. La autorización definitiva sigue en backend.
- Los formularios usan `noValidate` para mostrar los mensajes comunes. Se mantienen los borradores ante errores de API, el foco del aviso general, la protección contra doble envío y la restauración del foco al cerrar.
- `tests/catalog-form.test.ts`: límites de nombres/duración, catálogo ausente o ajeno, normalización y exclusión de campos no previstos del payload.

## Evidencia de pruebas

Verificación previa sobre estos mismos cambios: **272/272 pruebas frontend en 23 archivos**, build Webpack y TypeScript correctos con 39 páginas estáticas; ESLint sin errores y una advertencia previa en `commitlint.config.mjs`. No se atribuye esta cobertura a la suite backend ni a CI remoto.

Antes del commit se repitió la prueba focalizada: **4/4 aprobadas** con Node 24.23.0 y configuración frontend sin preparación destructiva de base. `git diff --check` limpio.

La comprobación anterior en navegador utilizó `localhost:3150` y exclusivamente la base aislada `vb12_1797030208839_ui_test`:

- Nombre de catálogo con espacios: rechazado sin petición, error vinculado y foco en el nombre.
- Servicio con catálogo ausente, nombre vacío y duración fraccionaria: tres errores vinculados y foco en el primer campo inválido.
- Catálogo QA temporalmente desactivado: POST real devolvió 404 «Catálogo no encontrado.»; el formulario mantuvo todos los valores y enfocó el error general. Después se restauró el catálogo.
- Doble clic al crear: una petición y una fila por operación. Catálogo QA 9205 y servicio QA 9305, negocio 20097. Nombre recortado correctamente.
- Edición de duración: cero rechazado con foco; guardado de 45 minutos produjo una sola petición y devolvió el foco al botón de edición.
- Sin desbordamiento horizontal global a 320, 390, 768 y 1440 px.
- El resultado persistido en `/private/tmp/vb63-catalog-results.json` confirmó un catálogo, un servicio, duración 45 y reservas existentes intactas.

El servidor temporal quedó detenido. No hubo cambios en `.env`, base de desarrollo, Neon ni correos. No se usó VoiceOver. No se certifica accesibilidad integral ni se afirma validación en Preview.

## Entrega

Commit local autorizado en la misma rama, limitado al componente, utilidad, pruebas y este informe. Los archivos e índice ajenos se conservan. Sin push mientras German revisa el PR #11; sin cambios de Jira, PR, merge o despliegue.

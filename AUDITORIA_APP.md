# Auditoría integral de Virtual Buddy

El diagnóstico siguiente es histórico. Los cambios posteriores, pruebas y bloqueantes vigentes se registran en [RELEASE_PLAN.md](RELEASE_PLAN.md) y [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md).

Fecha de referencia de la auditoría · 30 de noviembre de 2026  
Repositorio local · virtual-buddy  
HEAD al iniciar · 291a817  
Resultado · MVP funcional en local, con bloqueantes para apertura pública.

## 1. Dictamen y alcance

Virtual Buddy ya permite crear negocios y servicios, configurar disponibilidad semanal o por fechas y reservar citas automáticamente. El motor utiliza PostgreSQL y comprobaciones transaccionales para evitar solapamientos y sobreventa de eventos grupales. Estos comportamientos se verificaron con pruebas existentes, solicitudes HTTP reales y una reserva completada en navegador.

La aplicación puede utilizarse hoy para demostraciones y validación controlada. La apertura a usuarios reales debe pasar por los bloqueantes P0 del roadmap. Los principales son las alertas de dependencias, una publicación de datos incoherente en endpoints antiguos, la validación de entradas, la protección frente al abuso y la preparación operativa de producción.

Se revisó el árbol de aplicación, las 36 rutas API con 72 handlers exportados, las 10 páginas, los componentes, utilidades, los 16 modelos Prisma, el seed, las pruebas, el lockfile, configuración, recursos públicos y diseños de marca. La documentación se contrastó con la implementación. El árbol ya contenía cambios y archivos nuevos de tareas anteriores. El diagnóstico corresponde a ese árbol de trabajo, incluidos los archivos sin seguimiento, y no solamente al commit HEAD.

La auditoría creó una base PostgreSQL local exclusiva, `vb_audit_20261130_1796084860580_test`, e inició una instancia de producción en el puerto 3107. Allí se ejecutaron la suite y los flujos que escriben datos. Se preservaron las bases previamente existentes. Los correos externos estuvieron desactivados en la instancia aislada. No se editaron archivos de aplicación, esquema, dependencias ni pruebas durante esta fase. Los informes y las notas de agentes documentan el diagnóstico.

### Cómo interpretar la evidencia

| Marca | Significado |
| --- | --- |
| T | Verificado por la suite existente con PostgreSQL |
| H | Verificado mediante HTTP real contra la instancia de producción aislada |
| U | Observado en navegador |
| C | Confirmado por lectura de código o configuración |
| NV | Falta verificación en un entorno externo o con una prueba específica |

Los estados verdes describen una capacidad local delimitada. La preparación para producción se evalúa por separado. Las pruebas de esta auditoría usan fechas relativas calculadas durante su ejecución.

## 2. Propósito, propuesta de valor y arquitectura

El producto ofrece autoagendamiento para emprendimientos y profesionales. El dueño publica cuándo y dónde atiende. El cliente elige un turno realmente disponible y obtiene una reserva confirmada. La misma cuenta puede gestionar varios negocios y reservar como cliente. La automatización actual consiste en disponibilidad, reservas, cupos y avisos. La inteligencia artificial conversacional queda como posibilidad futura.

### Tecnologías observadas

| Capa | Implementación real |
| --- | --- |
| Aplicación | Next.js 16.3.3, App Router |
| UI | React y React DOM 19.2.8, TypeScript 5.9.3 |
| Estilos | Tailwind CSS v4, componentes propios, Geist |
| Persistencia | PostgreSQL, Prisma y Prisma Client 6.19.3 |
| Identidad | bcryptjs, JWT de una hora en cookie httpOnly |
| Correo | Llamada HTTP a Resend desde el servidor |
| Pruebas | Vitest 3.2.7, handlers directos y base local aislada |
| Calidad | ESLint 9, reglas React Compiler, Husky y commitlint |
| Dependencias | package-lock.json, npm |
| Entorno usado en auditoría | Node v25.8.1, npm 11.11.0 |

La aplicación es un monolito full stack. Las páginas interactivas llaman a las rutas versionadas mediante el cliente API compartido. Los handlers validan la sesión, consultan Prisma y devuelven envoltorios ApiResponse. Algunas rutas heredadas tienen contratos diferentes. La lógica de agenda se concentra en utilidades de servidor, mientras varios CRUD permanecen implementados directamente en los handlers.

```mermaid
flowchart LR
    Usuario[Navegador] --> UI[Páginas y componentes React]
    UI --> Cliente[Cliente API compartido]
    Cliente --> API[Rutas API v1]
    API --> Auth[Cookie JWT y usuario activo]
    API --> Agenda[Motor unificado de disponibilidad]
    Agenda --> PG[(PostgreSQL y locks)]
    API --> PG
    API --> Correo[Resend]
```

El modelo de concurrencia representa una cuenta de dueño como un profesional. Las reservas de sus negocios comparten un advisory lock. El sistema todavía carece de un modelo de empleados, recursos paralelos o permisos delegados. Esto es una decisión de producto relevante antes de incorporar negocios con varios trabajadores. Evidencia en [booking.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts:32), [calendar-conflicts.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/calendar-conflicts.ts:7) y [schema.prisma](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma:10).

### Mapa de páginas

| Ruta | Uso y comportamiento observado |
| --- | --- |
| / | Landing mínima, texto y accesos a registro e ingreso |
| /login | Formulario de ingreso, admite retorno validado a un servicio |
| /register | Registro, crea sesión y lleva al Panel |
| /dashboard | Onboarding y selector de negocio, Agenda, Resumen, Catálogos, Disponibilidad, Ubicación y Moderación |
| /explore | Directorio público con búsqueda, negocios, servicios, provincia y cantón |
| /businesses/[id] | Identidad del negocio y sus servicios publicados |
| /services/[id] | Horarios disponibles, lugar, cupos y confirmación de reserva |
| /my-appointments | Calendario personal mensual y diario |
| /notifications | Bandeja con iconos, agrupación por fecha y paginación |
| /profile | Datos de cuenta y foto mediante URL |

### Mapa de módulos y API

| Módulo | Rutas y piezas principales | Observación |
| --- | --- | --- |
| Autenticación | auth/login, auth/register, auth/logout, auth/me, lib/auth.ts | Cookie y consulta del usuario activo |
| Negocios | business, business/[id], business/[id]/clients | Lectura privada de colección, detalle público y modificación de ubicación |
| Directorio | directory, public-business.ts, costa-rica-locations.ts | Proyección pública explícita |
| Catálogos | catalog y catalog/[id], CatalogsServices | Creación en UI, edición y baja de catálogo en API |
| Servicios | service, service/[id], service/[id]/slots | Creación y cambio de duración, disponibilidad pública |
| Agenda | appointment y appointment/[id], AppointmentCalendar, AgendaDay | Lectura personal y empresarial, cambios del dueño |
| Disponibilidad | business-schedule, weekly, venues | Fechas, grupos, lugares y horario habitual |
| Compatibilidad | availability, workingHours y detalles | Horarios anteriores y aperturas puntuales |
| Bloqueos | schedule-block, ScheduleBlocks | Bloqueos por negocio |
| Moderación | moderation, moderation/[id], BusinessModeration | Bloqueo de clientes relacionados con el negocio |
| Perfil | user, user/[id], profile, profile/[id] | Datos propios y foto |
| Notificaciones | notification y notification/[id] | Solo lectura, registros vinculados a citas |
| Inventario | inventory, inventory/[id], item, item/[id] | Backend parcial, sin pantalla de gestión |
| Infraestructura | api/health, robots, sitemap, metadatos | Health conectado a base, SEO y marca |

AppLayout implementa la navegación efectiva. Header.tsx y Sidebar.tsx están vacíos y no son la navegación utilizada. Datatable y Pagination son componentes reutilizables con lógica real, pero no se encontró una pantalla de producto que importe Datatable. Sus filas placeholder son esqueletos de carga. Badge y recursos iniciales de Next constituyen piezas auxiliares. Evidencia en [AppLayout](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/layout/AppLayout.tsx:11), [Datatable](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/table/Datatable.tsx:89) y [diseños de marca](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/design/brand/icon-512.json).

## 3. Inventario de funcionalidades

| Funcionalidad | Estado | Evidencia y límite |
| --- | --- | --- |
| Registro y creación de sesión | 🟢 | H, T. Camino válido crea usuario y cookie |
| Login con contraseña correcta o incorrecta | 🟢 | H, T. Respuestas 200 y 401, respectivamente |
| Logout en navegador | 🟢 | H. Elimina cookie, auth/me vuelve a 401 |
| Validación completa del registro | 🔴 | H. Password null y email numérico producen 500 |
| Recuperar contraseña | ⚪ | C. Sin rutas, tokens ni formulario |
| Verificación de correo | ⚪ | C. Registro inicia sesión inmediatamente |
| Cambiar correo o contraseña | ⚪ | C. Perfil modifica nombre, apellidos y teléfono |
| Revocación individual de sesiones y listado de dispositivos | ⚪ | C. JWT sin registro de sesiones |
| Cuenta simultáneamente dueño y cliente | 🟢 | H, U. Cuenta dueña completó una reserva |
| Crear varios negocios y seleccionarlos | 🟢 | H, T, C. Sin límite de negocio por cuenta |
| Editar nombre, descripción, identidad o cerrar negocio desde UI | 🟡 | C. PATCH actual solo cambia cantonCode |
| Crear catálogo y servicio | 🟢 | H |
| Cambiar duración de servicio | 🟢 | T, C. Reserva existente conserva su duración |
| Renombrar y desactivar catálogo | 🟡 | C. API presente, controles de UI incompletos |
| Renombrar o desactivar servicio | ⚪ | C. PUT de servicio admite duración |
| Horario habitual para varios servicios y un lugar | 🟢 | H, T. Días e intervalos compartidos, personalización diaria |
| Intervalos por fecha y fechas múltiples | 🟢 | T, C |
| Horas exactas y reemplazo por fecha | 🟢 | H, T. El reemplazo afecta la recurrencia del negocio en esa fecha |
| Editar, duplicar y eliminar fechas sin reservas activas | 🟢 | T, C. Duplicación reutiliza la configuración en UI |
| Proteger configuración con reservas activas | 🟢 | H, T. Eliminación rechazada con 409 |
| Lugares con dirección, notas y estado | 🟢 | H, T, C. Cambios protegidos cuando afectan reservas |
| Bloquear días, semanas u horas | 🟢 | T, C. La UI convierte días inclusivos a un fin exclusivo |
| Reserva automática individual | 🟢 | H, U, T. Reserva confirmada, turno ocupado |
| Reserva grupal y cupos concurrentes | 🟢 | H, T. Dos cupos aceptaron dos de tres solicitudes |
| Evitar conflictos entre negocios del mismo dueño | 🟢 | T. Lock compartido y búsqueda de ocupación |
| Reservar desde una cuenta bloqueada | 🟢 | H. Rechazo 403 |
| Consulta de citas personales | 🟢 | H, U. Scoped a la sesión con mine=true |
| Agenda mensual, día y diálogo de detalle | 🟢 | U, C. Componente compartido con calendario personal |
| Cancelación por dueño | 🟢 | H, T. Libera el turno o cupo |
| Cancelación autónoma por cliente | ⚪ | H, C. Devuelve 404. La UI personal tampoco presenta la acción |
| Reprogramar cita | 🟡 | T, C. API del dueño disponible, falta flujo visual completo |
| Confirmación de correo a ambas partes | 🟡 | C, H. Integración real, respuesta local unconfigured |
| Correos de cancelación y reprogramación | ⚪ | C. Esos handlers generan avisos internos |
| Bandeja de notificaciones | 🟢 | H, U, C |
| Avisos leídos, contador de no leídos, push y tiempo real | ⚪ | C. El número mostrado es el total de avisos |
| Perfil editable y foto por URL | 🟢 | H, U. No hay carga de archivos |
| Provincia, cantón y búsqueda | 🟢 | H para ubicación, U y C para directorio y controles |
| Filtrado geográfico por cada lugar de atención | 🟡 | C. Directorio filtra cantonCode del negocio. Venue usa texto libre |
| Identidad visual de negocios | 🟡 | C. Iniciales, colores y nombres. No hay logo/foto/categoría persistidos |
| Resumen y métricas del negocio | 🟡 | C. Totales calculados sobre las primeras 100 filas |
| Inventario e ítems | 🟡 | T para aislamiento, C para CRUD. Sin UI y PUT de ítem solo cambia inventario |
| Metadatos, robots, sitemap e imágenes sociales | 🟡 | C, build. Origen local y contenido principal cargado en cliente |
| Pagos, facturación, planes y suscripciones | ⚪ | C. Sin modelos ni integración |
| Google Calendar, Outlook y exportación ICS | ⚪ | C. Sin integración |
| Recordatorios y lista de espera | ⚪ | C. Sin jobs ni modelos |
| Empleados y permisos de equipo | ⚪ | C. Propiedad por cuenta y negocio |
| Soporte de plataforma y administración global | ⚪ | C. Sin rol de administrador |

Los registros del seed son fixtures de desarrollo. Contienen cuentas con contraseña conocida, negocios de ejemplo y citas con distintos estados, incluido pending. Las nuevas reservas del flujo actual se confirman automáticamente. Un pending del seed no demuestra que el flujo actual espere aprobación. El seed no debe incorporarse a la población de producción. Evidencia en [prisma/seed.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/seed.ts:22) y [POST de reservas](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/route.ts:246).

## 4. Ejecución y pruebas realizadas

| Identificador | Comprobación | Resultado |
| --- | --- | --- |
| V01 | npm ls --depth=0 | Dependencias principales instaladas. Seis paquetes extraneous en el árbol local |
| V02 | npm run lint | Exit 0, cero errores y diez advertencias |
| V03 | npx tsc --noEmit | Exit 0 |
| V04 | npm run build -- --webpack | Exit 0, páginas y rutas generadas |
| V05 | npm test en base nueva exclusiva | 15 de 15 pruebas aprobadas |
| V06 | next start en puerto 3107 y api/health | Arranque y consulta PostgreSQL correctos |
| V07 | 42 comprobaciones HTTP de auditoría | 39 coincidieron con la expectativa y tres documentaron hallazgos |
| V08 | Comprobaciones adicionales de publicación y ordenamiento | Servicio de negocio desactivado visible por endpoint antiguo. sortBy=state devuelve 500 |
| V09 | Navegador de escritorio y móvil | Login, agenda, disponibilidad, formularios, perfil, directorio y calendario personal observados |
| V10 | Reserva desde UI | Cita confirmada, lugar visible y mensaje de correo no enviado |
| V11 | npm audit --omit=dev --json | Siete dependencias reportadas, una crítica y seis altas |
| V12 | npm audit --json | Veinte dependencias reportadas, tres críticas, ocho altas y nueve moderadas |

Las 42 comprobaciones V07 son un guion HTTP temporal de auditoría. Sus tres discrepancias fueron cancelación del cliente, acceso anónimo al endpoint heredado y entrada malformada de registro. No representan tres regresiones de la suite existente. Los conteos de npm describen paquetes afectados en su grafo y no una cantidad de ataques ni de vulnerabilidades independientes.

La suite existente llama handlers con getCurrentUser simulado. Comprueba aislamiento entre cuentas, restricciones sobre usuarios, registro, normalización de correo, reserva concurrente y configuración flexible. También prueba cupos, cancelación por dueño y conflictos entre negocios. Su resultado no verifica por sí solo cookies, renderizado o entrega de correo. Las comprobaciones HTTP y de navegador complementan esa cobertura. Evidencia en [tests/isolation.test.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/isolation.test.ts:32) y [vitest.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/vitest.config.ts:7).

Se utilizó el modo webpack para el build de producción. El build predeterminado con Turbopack, una instalación limpia con npm ci, un runner CI y un despliegue Vercel quedan pendientes de validación independiente.

### Reproducciones concretas

| Hallazgo | Petición o acción | Observación comprobada |
| --- | --- | --- |
| F01 | Cliente autenticado, DELETE /api/v1/appointment/{su-cita} | 404. Mismo recurso cancelado por dueño devuelve 200 |
| F02 | Negocio sintético desactivado con catálogo desactivado y servicio activo | GET business/{id} devuelve 404. GET service?state=true&catalog=true&limit=100 incluye su servicio |
| F03 | POST auth/register con email numérico y password null | 500 en lugar de error de validación 4xx |
| F04 | Sesión válida, GET notification?sortBy=state | 500. El parámetro está permitido por el handler pero el modelo carece de ese campo |
| F05 | Tres reservas concurrentes de un evento de dos cupos | Dos respuestas 201 y una 409. Evento lleno desaparece de slots |
| F06 | Reserva confirmada seguida de DELETE de su configuración | 409, reserva preservada |
| F07 | Nuevo intento de reserva con cliente bloqueado | 403 |
| F08 | Cuenta dueña reserva desde la página pública | Confirmación visible y registro guardado en la base aislada |

### Lo que falta verificar

Entrega real en bandejas de correo, rebotes, DNS del remitente, HTTPS y dominio real, red de producción, credenciales y roles del proveedor de base, backups y restauración, logging centralizado, alarmas, carga sostenida, navegadores adicionales, lector de pantalla y conformidad WCAG. Las integraciones o configuraciones que podrían existir fuera del repositorio se consideran NV.

## 5. Hallazgos de seguridad y robustez

### S01. Dependencias con alertas · P0

Next.js 16.3.3 está dentro de rangos afectados publicados. El registro npm propuso Next 16.4.6 como corrección para el conjunto consultado. El lockfile también contiene sharp y dependencias transitivas con alertas. Prisma y Vitest requieren análisis separado porque algunas remediaciones propuestas cambian de versión mayor. La actualización deberá validar el motor de agenda y la compatibilidad de esquema.

El advisory de ImageResponse requiere contenido controlado por el atacante en generación de imágenes. No se encontró uso de next/og en el código de aplicación. El advisory de optimización de SVG depende de la ruta de procesamiento y del entorno Linux. No se ejecutaron exploits. La presencia de una dependencia afectada está comprobada, mientras la explotabilidad concreta de cada advisory requiere evaluar sus precondiciones. Evidencia de versiones en [package.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package.json:19) y [package-lock.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package-lock.json). Fuentes del mantenedor consultadas para [ImageResponse](https://github.com/vercel/next.js/security/advisories/GHSA-vcvr-r3jv-pc5j) y [optimización de imágenes](https://github.com/vercel/next.js/security/advisories/GHSA-2464-fhr4-w9xw).

| Alcance del audit | Paquetes reportados por severidad | Acción |
| --- | --- | --- |
| Producción | Crítica 1, alta 6 | Revisar next, sharp, source-map-js y cadena de Prisma |
| Árbol completo | Crítica 3, alta 8, moderada 9 | Añadir revisión de Vitest, tinypool y herramientas transitivas |

### S02. Frontera pública incoherente · P0

El directorio y las páginas públicas usan publicBusinessWhere. GET /service construye un filtro de servicio sin exigir negocio, dueño y catálogo activos y permite expansiones de relaciones. Se reprodujo la consulta de metadatos de un servicio asociado a negocio y catálogo desactivados. Las lecturas antiguas de availability y workingHours también deben alinearse con la política pública o con permisos de dueño. No se demostró exposición de contraseñas ni de datos de otros clientes en esta prueba. Evidencia en [service/route.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/service/route.ts:103), [public-business.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/public-business.ts:5), [availability](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/availability/route.ts:16) y [workingHours](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/workingHours/route.ts:15).

### S03. Validación y errores inconsistentes · P0

Registro utiliza operaciones de string y password.length antes de comprobar tipos. Varias escrituras heredadas usan req.json sin una conversión controlada de JSON inválido ni catch común. La lista permitida de ordenación de notificaciones incluye state, ausente en Prisma. El cliente API interpreta message, pero algunas rutas devuelven error. Esto transforma mensajes concretos de registro en errores genéricos de la interfaz. Se verificaron F03 y F04. Evidencia en [registro](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/register/route.ts:8), [notificaciones](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/notification/route.ts:79) y [cliente API](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/api/client.ts:29).

### S04. Protección frente a abuso y solicitudes de escritura · P0/P1

No se encontró rate limiting en login, registro, reservas ni consultas de slots. El límite de una reserva activa por cliente en un evento grupal no limita múltiples cuentas, reservas individuales masivas ni intentos de contraseña. No se encontraron validaciones explícitas de Origin, Fetch Metadata o un mecanismo CSRF propio. SameSite=Lax aporta protección en el navegador, pero queda por comprobar el comportamiento de los endpoints ante solicitudes cruzadas y tipos de contenido alternativos. No se confirmó un exploit CSRF. Incorporar límites de aplicación o del edge y pruebas de estas condiciones antes de apertura pública. Evidencia en [login](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/login/route.ts:6), [registro](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/register/route.ts:6), [reserva](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/route.ts:246) y [next.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/next.config.ts:3).

### S05. Autenticación y autorización

Las contraseñas se hashean con bcryptjs y coste 10. Las cookies de producción son Secure, HttpOnly y SameSite=Lax. El usuario activo se consulta al resolver la sesión. Las pruebas verifican aislamiento de escrituras entre dueños. El token tiene una hora de vigencia. Logout borra la cookie, mientras una copia del token sigue siendo válida hasta caducar o desactivar el usuario. Faltan recuperación, verificación de correo, rotación y revocación por sesión. Revisar el límite de entrada en bytes de bcrypt al definir la política de contraseñas. Evidencia en [auth.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/auth.ts:7), [login](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/login/route.ts:42) y [logout](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/auth/logout/route.ts:3).

Los permisos representan propiedad del negocio y titularidad de la cuenta. No hay roles persistidos de empleado o administrador. La falta de un rol global no invalida el aislamiento actual. Su incorporación debe diseñar permisos nuevos y pruebas específicas.

### S06. Datos, notas y privacidad

Las notas de cita, nombres, teléfono, correo, horarios y motivos de bloqueo son datos almacenados en PostgreSQL. La proyección pública nueva limita campos. Las imágenes de perfil admiten HTTP y HTTPS y se cargan desde un tercero en el navegador. Se debe definir HTTPS para imágenes en producción y reducir exposición de IP y referer según la política del producto. La carga de esa imagen en el navegador no demuestra SSRF del backend.

No hay política de retención, exportación o eliminación completa. DELETE de usuario desactiva la cuenta, conservando datos. No hay bitácora de actor, motivo y cambios de una reserva. No se encontraron páginas de privacidad, condiciones o soporte. La aprobación de textos y reglas sobre datos especialmente sensibles queda a cargo del negocio y de revisión aplicable. Evidencia en [esquema](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma:74), [perfil](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/profile/page.tsx:234), [parser de imagen](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/profile-picture.ts:1) y [baja de usuario](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/user/[userId]/route.ts:151).

### S07. Secretos y cabeceras

Se comprobaron únicamente presencia y nombres de variables, sin incluir valores en el informe.

| Variable | Entorno local al auditar | Interpretación |
| --- | --- | --- |
| DATABASE_URL | Configurada | PostgreSQL local accesible desde la instancia auditada |
| JWT_SECRET | Configurada | Fuerza, generación y rotación quedan por verificar |
| RESEND_API_KEY | Ausente | Entrega de correo local sin configurar |
| BOOKING_EMAIL_FROM | Ausente | Remitente local sin configurar |
| NEXT_PUBLIC_SITE_URL | Ausente | Fallback local activo |
| VERCEL_PROJECT_PRODUCTION_URL | Ausente | Entorno local |

git ls-files no encontró .env versionados. .gitignore excluye .env*. No se realizó una investigación exhaustiva de secretos en el historial Git ni en servicios externos.

En la respuesta HTTP local de producción se observó X-Powered-By: Next.js. No se observaron CSP, X-Frame-Options, Referrer-Policy ni HSTS. El proxy de un proveedor podría añadirlos, por lo que el dominio desplegado requiere verificación propia. Evidencia en [.gitignore](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/.gitignore), [next.config.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/next.config.ts:3) y [site.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/site.ts:3).

## 6. Integridad de agenda y reglas de negocio

availableSlots combina recurrencias, aperturas puntuales, reemplazos, bloques, reservas y turnos flexibles. La nueva reserva vuelve a comprobar el turno dentro del lock del profesional. Confirmed y pending ocupan capacidad. Cancelled y rejected la liberan. Los grupos comparten un FlexibleSlot con capacidad en FlexibleAvailability. La reserva guarda fin, lugar y referencia al turno.

Las fechas personalizadas con reservas activas rechazan modificación y eliminación. La modificación de datos del lugar también se protege ante reservas futuras. Las reservas ya guardadas conservan duración y lugar al cambiar el horario semanal. Evidencia en [booking.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts:64), [business-schedule](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business-schedule/route.ts:67), [venues](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business-schedule/venues/route.ts:29) y [mutación de cita](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/appointment/[appointmentId]/route.ts:124).

Quedan decisiones funcionales que deben validarse con el producto.

- Una cuenta dueña representa un solo profesional, incluso si tiene varios negocios.
- Los bloqueos se configuran por negocio.
- Reemplazar una fecha suprime los horarios semanales del negocio para ese día, conservando aperturas puntuales anteriores y otros horarios personalizados.
- El horario habitual nuevo comparte días, intervalos y lugar entre los servicios seleccionados.
- Los servicios sin un horario habitual nuevo pueden volver a utilizar filas semanales heredadas. Conviene comprobar la expectativa al retirar un servicio del conjunto.
- La ventana pública es de 60 días y la zona fija es America/Costa_Rica.
- La duración de cada configuración personalizada queda fijada al guardarla.
- Faltan antelación mínima configurable, política de cancelación, buffers de traslado y máximos de reservas por cliente.

Estas reglas son visibles en [weekly](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business-schedule/weekly/route.ts:43), [calendar.ts](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/calendar.ts:1) y [editores](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/schedule-editors.tsx:30).

## 7. UX, UI y accesibilidad

La línea índigo/lavanda y las tarjetas se reutilizan en agenda, disponibilidad, perfil y directorio. La navegación tiene iconos y aria-current. Se observaron estados de carga, errores y confirmaciones. La agenda ofrece detalle con botón además de doble clic, retorno al mes y restauración de foco. El diálogo nativo utiliza showModal y foco de cierre.

En escritorio se comprobó una ventana de 1440 píxeles. En móvil, a 390 píxeles, disponibilidad, editor de fechas, editor grupal, perfil, directorio y calendario personal no presentaron desbordamiento horizontal en las vistas observadas. No se certifica el conjunto de dispositivos a partir de esas muestras.

Las principales mejoras son las siguientes.

| Aspecto | Estado real | Mejora |
| --- | --- | --- |
| Idioma | Landing, login, registro, resumen y ciertos errores siguen en inglés | Unificar en español |
| Entrada del cliente | Registro lleva al Panel de creación de negocio | Mantener contexto del servicio y ofrecer una entrada clara a reservar |
| Recorrido público | Landing prioriza registro e ingreso | Incorporar acceso visible a explorar |
| Perfil | Datos básicos y URL de imagen funcionan | Recuperar cuenta y cambiar credenciales mediante flujo verificado |
| Citas personales | Consulta funciona, cancelación ausente | Acción y condiciones de cancelación claras |
| Navegación por pestañas | Botones con estado visual | Revisar semántica, foco y asociación con paneles |
| Validación accesible | Labels y varios role=alert presentes | Asociar mensajes con aria-describedby e invalidación de campo |
| Calendario | Días son botones con nombres accesibles | Evaluar recorrido con teclado y lector de pantalla |
| Grupos con muchos participantes | Cada reserva se coloca en una columna del timeline | Evaluar 15 o más reservas simultáneas en móvil y agrupación por evento |
| Estados de red | Hay manejo de errores, pero no timeout común | Añadir cancelación de solicitudes, sesión expirada y recuperación de operaciones |
| Conteos | Resumen usa límite de 100 | Contadores de servidor y estados explícitos |

La revisión del árbol accesible no detectó botones totalmente sin nombre en las muestras inspeccionadas. No se ejecutó una auditoría automatizada axe ni una validación con lector de pantalla, contraste y zoom ampliado. La conformidad WCAG queda NV. Evidencia en [Input](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/ui/Input.tsx:8), [Select](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/ui/Select.tsx:17), [AgendaDay](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/dashboard/AgendaDay.tsx:189), [AppLayout](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/layout/AppLayout.tsx:58) y [login](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/components/auth/LoginForm.tsx:96).

El cambio de suppressHydrationWarning en html acepta diferencias de atributos en esa etiqueta. Por sí solo no corrige la extensión que los añade ni acredita que todos los componentes tengan un render determinista. No se observaron avisos de hidratación en los recorridos limpios de esta auditoría. Evidencia en [layout](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/layout.tsx:35).

## 8. Rendimiento y escalabilidad

Las muestras locales de cinco solicitudes consecutivas por endpoint registraron estos rangos.

| Endpoint | Rango observado |
| --- | --- |
| /api/health | 0.68–1.41 ms |
| /api/v1/directory?limit=100 | 1.12–2.21 ms |
| /api/v1/service/4/slots | 4.07–10.81 ms |

Las muestras usan una base pequeña, conexiones locales y ninguna carga sostenida. No estiman latencia de producción, p95 real, capacidad máxima ni Web Vitals.

Los riesgos de crecimiento se identifican en el código.

1. Explore recorre todas las páginas de negocios y filtra en memoria. El límite visual no limita la descarga total de negocios y servicios.
2. El motor de slots obtiene configuración y ocupación de varios días y calcula candidatos en memoria. La ventana está acotada, pero su coste crece con la agenda del dueño.
3. Faltan índices explícitos para varias consultas frecuentes, incluidos usuario/fecha de cita, servicio/fecha, negocio propietario y notificaciones por fecha. Deben elegirse con EXPLAIN y datos representativos.
4. PrismaClient se instancia por importación sin un singleton de desarrollo. Tampoco existe una configuración comprobada de pooling para serverless.
5. El advisory lock serializa operaciones por profesional. Protege integridad, mientras requiere medir esperas y timeouts con carga.
6. La API espera hasta dos intentos de correo de 3.5 segundos. La reserva ya está guardada, pero la respuesta puede demorarse varios segundos.
7. AppLayout y las páginas repiten algunas lecturas de sesión. Clientes del negocio y ciertas relaciones expandidas no tienen una paginación completa.
8. Resumen limita resultados a 100 y calcula totales locales. Esta cifra puede resultar incompleta aunque la agenda paginada funcione.

Evidencia en [Explore](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/explore/page.tsx:26), [booking](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking.ts:64), [db](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/db.ts:3), [correo](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/lib/booking-email.ts:16), [clientes](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/api/v1/business/[businessId]/clients/route.ts:15), [esquema](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/schema.prisma) y [Resumen](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/app/dashboard/page.tsx:356).

## 9. Preparación para producción

| Área | Evidencia disponible | Pendiente o no verificado |
| --- | --- | --- |
| Hosting | Build y servidor de producción local pasan. Vercel figura como destino previsto | Proyecto, despliegue, dominio y configuración externa NV |
| Runtime | Node local 25.8.1. Sin engines ni versión fijada | Elegir una versión LTS compatible y comprobar build limpio |
| Base | PostgreSQL y Prisma funcionan en base aislada | Proveedor real, TLS, roles, límites y pooling |
| Cambios de esquema | db:push y SQL de CHECK de correo | Baseline y migraciones versionadas, ensayo de upgrade |
| Backups | No hay automatización comprobable en repositorio | Política del proveedor, restauración y responsables |
| Correo | Integración Resend implementada | Cuenta, clave, dominio verificado, entrega a ambas partes y rebotes |
| Observabilidad | console.error y api/health | Identificador de petición, alertas, logs centralizados y métricas |
| CI/CD | Husky y commitlint locales | Pipeline de build, pruebas, revisión de dependencias y gates |
| Secretos | Variables locales ignoradas por Git | Inventario por entorno, fuerza de JWT y rotación |
| Seguridad HTTP | Flags de cookie comprobados localmente | Cabeceras y controles del dominio final |
| Contenido público | SEO, marca, sitemap y metadatos | Origen canónico real, idioma e indexación del contenido |
| Operación | Acciones manuales del dueño | Soporte, política de cancelación y recuperación de cuenta |
| Datos reales | No se migraron datos del usuario durante auditoría | Exclusión de fixtures, tratamiento de notas y retención |

No existe carpeta prisma/migrations ni un pipeline .github/workflows en el árbol revisado. La ausencia de archivos de infraestructura no impide técnicamente usar un proveedor gestionado, pero la configuración externa aún debe acreditarse.

El CHECK de correos es SQL adicional al esquema Prisma. La futura migración debe incluirlo y comprobar duplicados antes de normalizar datos existentes. Los pasos de db:push y seed usados en desarrollo deben distinguirse del proceso de promoción de producción. Evidencia en [SQL de restricción](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/sql/users-email-lowercase.sql:9), [package.json](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/package.json:5), [seed](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/prisma/seed.ts:100) y [README](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/README.md:1).

## 10. Evaluación estimada por área

Estas puntuaciones son una herramienta de priorización. Cada área considera cinco criterios del mismo peso, con 20 puntos para un criterio resuelto, 10 para uno parcial y 0 para uno ausente o no acreditado. No son cobertura de código ni una certificación de seguridad. Los criterios aparecen resumidos en cada fila.

| Área | Preparación estimada | Criterios y evidencia |
| --- | --- | --- |
| Funcionalidad de citas | 80% | Agenda, configuración y grupos resueltos. Autoservicio de cliente y avisos parcialmente completos. V05–V10 |
| Arquitectura y permisos | 70% | Separación UI/API y motor compartido. Contratos, rutas heredadas y permisos operativos requieren ajustes. S02–S05 |
| Autenticación | 60% | Hash, cookie y acceso por sesión resueltos. Recuperación y controles de abuso pendientes. S04–S05 |
| Seguridad de aplicación | 40% | Secretos fuera de Git. Validación y proyecciones parciales. Cabeceras y remediación de dependencias pendientes. S01–S07 |
| Persistencia y cambios de datos | 50% | Modelos y locks resueltos. Bajas lógicas parciales. Migraciones y restauración pendientes. V05, sección 9 |
| UX y consistencia | 80% | Diseño, móvil y estados presentes. Idioma y recorridos de formularios parciales. Sección 7 |
| Accesibilidad | 60% | Etiquetas y diálogo presentes. Teclado y errores parciales. Conformidad completa NV. Sección 7 |
| Integraciones y comunicaciones | 20% | Correo y avisos de cambios parciales. Entrega, outbox y seguimiento sin acreditar. S01, V10 y sección 9 |
| Calidad y pruebas | 60% | Build y suite pasan. Lint con advertencias, E2E de navegador puntual. CI ausente. V02–V10 |
| Rendimiento y escala | 50% | Latencia local correcta. Paginación, índices y conexiones parciales. Prueba de carga pendiente. Sección 8 |
| Despliegue reproducible | 40% | Artefacto compila. Runtime y variables parciales. Pipeline y entorno real NV. Sección 9 |
| Operación | 20% | Health presente. Alertas, recuperación, backups acreditados y seguimiento de entrega pendientes. Sección 9 |
| SEO y adquisición | 60% | Metadatos y marca presentes. Sitemap y descubrimiento parciales. Origen público pendiente. Secciones 2, 7 y 9 |

Los porcentajes permiten comparar trabajo pendiente. Cerrar un P0 es condición de lanzamiento aunque otras áreas tengan una puntuación alta.

## 11. Camino más corto hacia una primera versión estable

El alcance inicial viable es autoagendamiento de un profesional por cuenta, negocios y servicios, disponibilidad habitual y flexible, eventos grupales, agenda personal y de negocio, moderación, perfil y confirmación por correo.

Primero se debe consolidar el árbol actual en una versión revisable, corregir dependencias y publicación de datos, endurecer validación y controles de abuso, y preparar una base con migraciones y restauración comprobada. Después se configura el correo y un staging HTTPS y se repiten los recorridos con cuentas de dueño y cliente. El piloto requiere soporte y reglas de cancelación explícitas.

La cancelación del cliente y la recuperación de cuenta son prioridades de la primera versión estable. Para un piloto cerrado se podría aprobar atención manual con responsable y tiempos definidos. Abrir autoservicio sin una vía de recuperación de cuenta o de gestión de incidencias dejaría operaciones esenciales sin resolver.

Pagos, IA, sincronización con calendarios externos y equipos pueden desarrollarse después de estabilizar el núcleo, de acuerdo con las prioridades comerciales.

Las tareas, sus dependencias y criterios de aceptación están en [ROADMAP_IMPLEMENTACION.md](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/ROADMAP_IMPLEMENTACION.md). La ejecución de correcciones queda sujeta a aprobación posterior a este diagnóstico.

## 12. Evidencia de ejecución y límites de conservación

Los guiones temporales usados fueron vb-audit-20261130.cjs, vb-audit-runtime.cjs y vb-audit-edge.cjs, bajo /private/tmp. Sus resultados HTTP se guardaron temporalmente como vb-audit-runtime-results.json y vb-audit-edge-results.json. Pueden desaparecer con la limpieza del sistema. Las reproducciones esenciales y los resultados se incorporaron a este informe.

La base aislada conserva fixtures sintéticos de suite y auditoría. La instancia del puerto 3107 se detiene al terminar la revisión. Las bases existentes y los servidores del usuario se preservan. La auditoría no envió correos externos ni publicó la aplicación.

Para repetir la suite, se debe usar una base nueva exclusiva con sufijo _test y TEST_DATABASE_URL. El beforeAll vacía todas las tablas de la base elegida. La salvaguarda de localhost por sí sola no distingue una base real de una base de pruebas. Evidencia en [configuración de Vitest](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/vitest.config.ts:7) y [preparación de pruebas](/Users/lizbethmontero/Documents/GitHub/virtual-buddy/tests/isolation.test.ts:53).

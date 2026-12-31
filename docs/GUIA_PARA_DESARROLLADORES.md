# Guía para desarrolladores de Virtual Buddy

Esta guía es para alguien que nunca ha trabajado en este proyecto, aunque esté
empezando a programar. No necesitas saberlo todo: cada palabra nueva se explica
la primera vez que aparece.

- **Última actualización:** 2026-12-31, con `main` en el commit `ae9da46`.
- Los comandos y los ejercicios se probaron en Windows desde una copia nueva
  del proyecto. La computadora ya tenía Git, Node y PostgreSQL instalados.

**Qué vas a lograr:**

1. [Entender qué hace la app](#1-qué-es-virtual-buddy)
2. [Entender sus piezas](#2-las-piezas-de-la-app)
3. [Encenderla en tu computadora](#3-instalar-el-proyecto)
4. [Saber dónde está cada cosa](#4-el-mapa-de-carpetas)
5. [Seguir una reserva de principio a fin](#5-el-viaje-de-una-reserva)
6. [Hacer tu primer cambio y tu primera prueba](#6-tu-primer-cambio)
7. [Conocer las reglas importantes](#7-las-reglas-que-no-se-rompen)
8. [Entregar tu trabajo](#8-cómo-entregar-un-cambio)
9. [Resolver los problemas más comunes](#9-si-algo-falla)

---

## 1. Qué es Virtual Buddy

Es una página web para reservar citas en negocios de Costa Rica. Piensa en una
barbería:

- El **dueño** crea su negocio, agrega servicios ("Corte clásico, 30 minutos")
  y dice en qué horario atiende.
- El **cliente** busca el negocio, elige un horario libre y reserva.
- La app evita que dos personas reserven el mismo espacio.

Una misma cuenta puede hacer las dos cosas.

También hay **sesiones grupales**, como una clase de yoga: un solo horario con
varios cupos.

## 2. Las piezas de la app

Imagina un restaurante:

| En el restaurante | En la app | Qué hace |
|---|---|---|
| El salón y el menú | **Frontend** | Lo que ves y tocas: páginas, botones, formularios |
| El mesero | **API** | Lleva tu pedido y trae la respuesta |
| La cocina | **Backend** | Revisa el pedido y aplica las reglas |
| La despensa | **Base de datos** | Guarda todo: cuentas, negocios, citas |

El cliente nunca entra a la despensa. Tiene que pedirle al mesero, y la cocina
decide si se puede.

### Las herramientas que usamos

| Herramienta | Para qué sirve |
|---|---|
| **TypeScript** | El lenguaje. Es JavaScript que avisa si usas mal un dato |
| **React** | Construye la pantalla con piezas llamadas *componentes* |
| **Next.js** | Une las páginas y la API en un solo proyecto |
| **Tailwind CSS** | Da estilo con clases cortas, como `text-xl` |
| **PostgreSQL** | La base de datos |
| **Prisma** | Permite usar la base de datos desde TypeScript |
| **Vitest** | Ejecuta las pruebas automáticas |
| **Git y GitHub** | Guardan la historia del código y permiten revisarlo |

> **Cuidado con Next.js:** usamos la versión 16, y muchos tutoriales explican
> versiones anteriores. Si dudas, lee la documentación que viene incluida en
> `node_modules/next/dist/docs/`.

## 3. Instalar el proyecto

Los comandos se escriben en **PowerShell**. Ejecútalos de uno en uno y espera a
que termine cada uno.

### Paso 1. Instala los programas

- [Git](https://git-scm.com)
- [Node.js](https://nodejs.org), versión **24**
- [PostgreSQL](https://www.postgresql.org/download/). La instalación te pide
  una contraseña para el usuario `postgres`: guárdala.
- [Visual Studio Code](https://code.visualstudio.com), para editar el código

Comprueba la versión de Node:

```powershell
node -v
```

**Debe decir** algo que empiece con `v24`.

### Paso 2. Descarga el proyecto

```powershell
git clone https://github.com/lizctrl/virtual-buddy.git
```

```powershell
cd virtual-buddy
```

```powershell
npm ci
```

`npm ci` descarga las piezas de otras personas que usa el proyecto. Puede
mostrar avisos `npm warn`. No son errores.

> Usa `npm ci` y no `npm install`. Así todos tenemos exactamente las mismas
> versiones.

### Paso 3. Crea tu usuario de base de datos

1. Abre **SQL Shell (psql)** desde el menú de Windows.
2. Pulsa Enter en cada pregunta hasta que pida la contraseña de `postgres`.
3. Escribe esto, cambiando `una_clave_tuya` por una contraseña inventada:

```sql
CREATE ROLE virtual_buddy LOGIN CREATEDB PASSWORD 'una_clave_tuya';
```

**Debe decir:** `CREATE ROLE`.

Usa solo letras, números y guion bajo. Otros símbolos pueden romper la
dirección del paso siguiente.

### Paso 4. Crea tu archivo `.env`

El archivo `.env` guarda datos secretos de tu computadora. Git lo ignora, así
que no se sube a internet.

```powershell
Copy-Item .env.example .env
```

Genera un secreto aleatorio:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Abre `.env` y cambia dos líneas:

- En `DATABASE_URL`, cambia `local_password` por la contraseña del paso 3.
- En `JWT_SECRET`, pega el texto que acabas de generar.

### Paso 5. Prepara la base de datos

| Comando | Qué hace |
|---|---|
| `npm run db:generate` | Prepara Prisma para este proyecto |
| `npm run db:push` | Crea la base y sus tablas |
| `npm run db:constraints` | Agrega la regla de los correos en minúsculas |
| `npm run db:rate-limits` | Prepara el control de intentos repetidos |
| `npm run db:seed` | Agrega cuentas y negocios de mentira |

```powershell
npm run db:generate
```

```powershell
npm run db:push
```

```powershell
npm run db:constraints
```

```powershell
npm run db:rate-limits
```

```powershell
npm run db:seed
```

> **Estos comandos son solo para tu computadora.** Nunca los ejecutes contra la
> base de producción, que es la que usan las personas reales.

### Paso 6. Enciende la app

```powershell
npm run dev
```

Abre <http://localhost:3000>. `localhost` significa "esta misma computadora":
nadie más ve tu copia.

Entra con una de las cuentas de mentira. La contraseña de todas es
`password123`:

| Correo | Quién es |
|---|---|
| `owner@virtualbuddy.test` | Dueño de dos negocios |
| `client@virtualbuddy.test` | Cliente |
| `banned@virtualbuddy.test` | Cliente bloqueado en Acme Studio |

**Prueba esto:** entra como cliente, abre **Explorar**, elige Acme Studio y
reserva un corte. Después sal, entra como dueño y busca la cita en la agenda.

Para apagar la app, vuelve a PowerShell y pulsa `Ctrl + C`.

## 4. El mapa de carpetas

```text
virtual-buddy/
├── app/
│   ├── (app)/          Páginas con menú lateral: Explorar, Panel, Mis citas...
│   ├── login/          Página para iniciar sesión
│   ├── register/       Página para crear una cuenta
│   ├── page.tsx        Página de inicio
│   ├── api/v1/         La API: recibe los pedidos
│   ├── components/     Piezas de pantalla que se reutilizan
│   ├── lib/            Reglas y funciones compartidas
│   └── types/          La forma que tienen los datos
├── prisma/
│   ├── schema.prisma   El plano de la base de datos
│   ├── seed.ts         Los datos de mentira
│   └── proposals/      Cambios propuestos para producción
├── tests/              Las pruebas automáticas
├── docs/               Documentos y evidencias
└── proxy.ts            Revisión de seguridad antes de la API
```

### Las carpetas son direcciones

En Next.js, la carpeta decide la dirección de la página:

| Archivo | Dirección |
|---|---|
| `app/page.tsx` | `/` |
| `app/login/page.tsx` | `/login` |
| `app/(app)/explore/page.tsx` | `/explore` |
| `app/(app)/services/[id]/page.tsx` | `/services/9301` |
| `app/api/v1/directory/route.ts` | `/api/v1/directory` |

- Los paréntesis, como `(app)`, agrupan páginas y **no** aparecen en la
  dirección.
- Los corchetes, como `[id]`, son un espacio que cambia: aquí, el número del
  servicio.

### Dónde busco si quiero...

| Quiero... | Busco en... |
|---|---|
| Cambiar un texto o un botón | `app/(app)/` o `app/components/` |
| Cambiar una regla de reservas | `app/lib/booking.ts` |
| Trabajar con fechas | `app/lib/calendar.ts` |
| Cambiar lo que responde la API | `app/api/v1/<nombre>/route.ts` |
| Agregar un dato que se guarda | `prisma/schema.prisma` |

**Truco:** copia un texto que veas en la pantalla y búscalo en VS Code con
`Ctrl + Shift + F`. Casi siempre llegas al archivo correcto.

### Los datos principales

```mermaid
flowchart LR
    Cuenta[Cuenta<br/>User] -->|es dueña de| Negocio[Negocio<br/>Business]
    Negocio --> Catalogo[Catálogo<br/>Catalog]
    Catalogo --> Servicio[Servicio<br/>Service]
    Servicio --> Cita[Cita<br/>Appointment]
    Cuenta -->|reserva| Cita
```

Ejemplo: German es dueño de *Acme Studio*, que tiene el catálogo *Cortes*, con
el servicio *Corte clásico*. Ana reserva una cita de ese servicio.

## 5. El viaje de una reserva

Esto pasa cuando Ana pulsa el botón para reservar:

```mermaid
sequenceDiagram
    participant P as Pantalla
    participant A as API
    participant B as Base de datos
    P->>A: Quiero este horario
    A->>A: ¿Inició sesión? ¿Los datos son válidos?
    A->>B: Aparta la agenda de este negocio
    A->>B: ¿Sigue libre?
    alt Está libre
        A->>B: Guarda la cita
        A-->>P: 201, cita confirmada
    else Alguien llegó antes
        A-->>P: 409, elige otro horario
    end
```

Abre estos archivos y sigue el camino:

1. **La pantalla:** `app/(app)/services/[id]/page.tsx`. Busca `apiPost`: ahí se
   envía el pedido.
2. **El ayudante:** `app/lib/api/client.ts`. Todas las pantallas lo usan para
   hablar con la API.
3. **La puerta de la API:** `app/lib/api/endpoint.ts`. Rechaza pedidos mal
   formados o demasiado repetidos.
4. **La reserva:** `app/api/v1/appointment/route.ts`, función `handlePOST`.
5. **Las reglas del horario:** `app/lib/booking.ts`.

### ¿Y si dos personas pulsan a la vez?

Imagina un baño con una sola llave. Aunque lleguen dos personas juntas, solo
una puede tomarla; la otra espera.

`lockCalendar` es esa llave. Mientras se guarda una reserva, las demás del
mismo dueño esperan. Cuando les toca, la app vuelve a revisar si el horario
sigue libre. Por eso **nunca quites `lockCalendar`** ni crees una cita sin
usarlo.

### Los números de respuesta

| Número | Significa | Ejemplo |
|---|---|---|
| 200 / 201 | Todo bien / se creó algo | Cita confirmada |
| 400 | El pedido está mal hecho | Falta la fecha |
| 401 | No sabemos quién eres | No iniciaste sesión |
| 403 | Sabemos quién eres, pero no puedes | Cliente bloqueado |
| 404 | No existe, o no es tuyo | Negocio de otra persona |
| 409 | Choca con otra cosa | Horario ya ocupado |
| 429 | Demasiados intentos | Contraseña incorrecta muchas veces |
| 500 | Falló nuestro código | Un error que debemos corregir |

## 6. Tu primer cambio

### Ejercicio 1. Cambia un texto

1. Crea una rama para practicar. Una **rama** es una copia de trabajo donde
   puedes equivocarte sin afectar a nadie:

```powershell
git switch -c practica-mi-nombre
```

2. Con la app encendida, abre `app/page.tsx`.
3. Busca `Tu próxima cita, sin ir y venir por mensajes.` y cámbialo.
4. Guarda y mira <http://localhost:3000>. El texto cambia solo.
5. Mira qué cambiaste:

```powershell
git diff
```

6. Deshaz el ejercicio. Este comando descarta lo que cambiaste en ese archivo:

```powershell
git restore app/page.tsx
```

### Ejercicio 2. Escribe una prueba

Una **prueba** es código que revisa otro código. Si mañana alguien rompe algo,
la prueba avisa.

Costa Rica está 6 horas detrás de la hora universal (UTC). Vamos a comprobar
que la app lo sabe. Crea `tests/mi-primera-prueba.test.ts`:

```ts
import { expect, it } from "vitest";
import { calendarInstant } from "@/app/lib/calendar";

it("las 9 de la mañana en Costa Rica son las 15:00 en hora UTC", () => {
    const cita = calendarInstant("2027-01-15", "09:00");
    expect(cita.toISOString()).toBe("2027-01-15T15:00:00.000Z");
});
```

Ejecútala:

```powershell
npm run test:frontend -- tests/mi-primera-prueba.test.ts
```

**Debe decir:** `Tests  1 passed (1)`.

Ahora cambia `15:00:00` por `14:00:00` y ejecútala otra vez. Falla y te muestra
lo que esperaba (*Expected*) y lo que recibió (*Received*). Así se lee un
error.

Al terminar, borra el archivo y vuelve a `main`:

```powershell
Remove-Item tests/mi-primera-prueba.test.ts
```

```powershell
git switch main
```

## 7. Las reglas que no se rompen

### Seguridad

1. **No confíes en lo que manda la pantalla.** Una persona puede cambiar el
   pedido a mano. El backend debe revisar siempre quién es y si el dato es
   suyo.

```ts
// ❌ Cualquiera podría poner el número de un negocio ajeno
where: { id: businessId }

// ✅ Solo lo encuentra si es del usuario que inició sesión
where: { id: businessId, ownerId: currentUser.id, state: true }
```

2. **Escribe `await` con las funciones de `app/lib/auth.ts`.** `await`
   significa "espera la respuesta". Sin él, una contraseña incorrecta podría
   parecer correcta. Ya nos pasó.
3. **No subas secretos:** ni `.env`, ni contraseñas, ni conexiones.
4. **No muestres datos privados** (correos, teléfonos, notas) en respuestas
   públicas.

### Datos

5. **No borramos filas: las apagamos.** Las tablas tienen un campo `state`.
   "Borrar" es ponerlo en `false`, y al leer se filtra con `state: true`. Así
   no se pierde el historial.
6. **Las horas son de Costa Rica.** Usa las funciones de
   `app/lib/calendar.ts`. Si usas la hora de la computadora, alguien en otro
   país verá otra hora.

### Código

7. **En las pantallas, no uses `fetch`.** Usa `apiGet`, `apiPost` y los demás
   de `app/lib/api/client.ts`, y muestra el mensaje si falla:

```ts
const result = await apiGet<Datos>("/api/v1/directory");
if (result.ok) {
    mostrar(result.data);
} else {
    mostrarError(result.message);
}
```

8. **Busca antes de crear.** Quizá ya existe un botón, un calendario o una
   función que hace lo que necesitas.
9. **La app debe poder usarse con teclado y en un teléfono.**

Antes de tocar una pantalla, lee
[FRONTEND_GUIDELINES.md](../FRONTEND_GUIDELINES.md) y
[DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md).

### Si cambias la base de datos

1. Edita `prisma/schema.prisma`.
2. Ejecuta `npm run db:generate` y `npm run db:push`.
3. Apaga y enciende la app.
4. Avisa en el Pull Request: producción necesita un cambio aparte y con
   respaldo. Mira el ejemplo en
   [la guía de Neon](GUIA_MIGRACION_NEON_PR15.md).

### Si creas una ruta de la API

1. Crea `app/api/v1/<nombre>/route.ts`. Usa
   `app/api/v1/directory/route.ts` como ejemplo corto.
2. Exporta la función con `apiEndpoint(...)`.
3. Responde siempre con `ApiResponse`.
4. Agrega un pedido válido en `tests/api-input-fuzz.test.ts`. Esa prueba
   revisa todas las rutas y falla si falta la tuya.
5. Si cambia lo que reciben las pantallas, actualiza
   [API_CONTRACTS.md](../API_CONTRACTS.md).

## 8. Cómo entregar un cambio

### 1. Lee el ticket

Las tareas están en **Jira** y se llaman `VB-` más un número. Léelo completo,
sobre todo los *criterios de aceptación*: dicen cuándo está terminado. Si algo
no se entiende, pregunta antes de programar.

### 2. Crea una rama

```powershell
git switch main
```

```powershell
git pull
```

```powershell
git switch -c VB-123-que-hace-el-cambio
```

Así se trabaja en backend. En frontend se comparte una rama por sprint:
pregunta cuál es la actual.

### 3. Revisa tu trabajo

| Comando | Qué revisa |
|---|---|
| `npm run lint` | Errores comunes y estilo |
| `npx tsc --noEmit` | Que los tipos de datos coincidan |
| `npm run test:frontend` | Pruebas rápidas, sin base de datos |
| `npm test` | Todas las pruebas |
| `npm run build` | Que la app se pueda publicar |

`npm run lint` muestra hoy **1 advertencia** que ya conocemos. Lo importante es
que diga `0 errors`.

> `npm test` **borra los datos de la base de pruebas**. Usa otra base, con un
> nombre terminado en `_test`, así que tu base normal no se toca. No cambies
> esa configuración.

### 4. Guarda con un commit

Un **commit** es una foto de tus cambios con una explicación. El mensaje va en
inglés, en minúsculas y con este formato:

```text
tipo(parte): qué cambia
```

| Tipo | Cuándo |
|---|---|
| `feat` | Algo nuevo |
| `fix` | Corregir un error |
| `docs` | Documentos |
| `test` | Pruebas |
| `refactor` | Ordenar el código sin cambiar lo que hace |

```text
✅ fix(api): reject bookings in the past for VB-123
❌ arreglos
```

Un programa revisa el formato y rechaza el commit si está mal. Haz un commit
por cada idea.

### 5. Abre un Pull Request

Un **Pull Request** (PR) es pedir que revisen tu cambio antes de unirlo a
`main`. Explica:

- qué cambia y por qué;
- cómo probarlo, paso a paso;
- qué probaste y qué **no** probaste.

GitHub repite las revisiones automáticamente; eso se llama **CI**. Tiene que
quedar en verde y otra persona debe aprobarlo.

> **Unir a `main` publica la app para personas reales.** No lo hagas sin
> aprobación, y revisa antes si la base de producción necesita cambios.

## 9. Si algo falla

Primero lee el mensaje completo. Casi siempre dice el archivo y la línea.

| Qué ves | Qué suele ser | Qué hacer |
|---|---|---|
| `running scripts is disabled` | Windows bloquea los comandos de npm | Escribe `npm.cmd` y `npx.cmd` en lugar de `npm` y `npx` |
| `JWT_SECRET environment variable is not set` | Falta el `.env` | Repite el paso 4 |
| `Can't reach database server` | PostgreSQL está apagado | Ábrelo desde *Servicios* de Windows |
| `Authentication failed` | La contraseña de `DATABASE_URL` no coincide | Revisa los pasos 3 y 4 |
| `Cannot find module` | Faltan piezas instaladas | `npm ci` y después `npm run db:generate` |
| La API responde 500 después de un `git pull` | Tu base quedó atrasada | `npm run db:generate`, `npm run db:push`, y reinicia la app |
| Error 403 al iniciar sesión | Entraste por `127.0.0.1` | Usa `http://localhost:3000` |
| La app te saca de la cuenta | La sesión dura una hora | Vuelve a entrar |
| Error 429 | Demasiados intentos seguidos | Espera un momento |
| `Another next dev server is already running` o puerto 3001 | Ya hay otra copia encendida | Apaga la otra con `Ctrl + C` |

Para saber si la app llega a la base, abre
<http://localhost:3000/api/health>. Debe decir `success`.

### Cómo pedir ayuda

Pedir ayuda es parte del trabajo. Copia y completa esto:

```text
Quería: ...
Hice estos pasos: ...
Esperaba: ...
Pasó esto (mensaje completo): ...
Ya intenté: ...
```

Antes de enviarlo, revisa que no incluya contraseñas ni datos de personas.

## 10. Para seguir aprendiendo

| Documento | Cuándo leerlo |
|---|---|
| [AGENTS.md](../AGENTS.md) | Las reglas técnicas completas |
| [BUSINESS_RULES.md](../BUSINESS_RULES.md) | Cómo debe comportarse el negocio |
| [API_CONTRACTS.md](../API_CONTRACTS.md) | Qué recibe y responde la API |
| [USER_ROLES_PERMISSIONS.md](../USER_ROLES_PERMISSIONS.md) | Quién puede hacer qué |
| [DEFINITION_OF_DONE.md](../DEFINITION_OF_DONE.md) | Cuándo está terminada una tarea |

Algunos documentos cuentan etapas anteriores. Si uno contradice al código, el
código dice lo que pasa hoy. Avísanos para corregir el documento.

## Cómo mantener esta guía

Actualízala **en el mismo Pull Request** cuando cambie alguna de estas cosas:

- los pasos para instalar o encender la app;
- los comandos de `package.json` o las variables de `.env.example`;
- las carpetas principales;
- las cuentas de prueba;
- las reglas de la sección 7 o la forma de entregar;
- un problema que ya le pasó a más de una persona.

Al hacerlo:

1. Prueba los comandos que cambies.
2. Usa frases cortas y explica cada palabra nueva.
3. Cambia la fecha y el commit del inicio.

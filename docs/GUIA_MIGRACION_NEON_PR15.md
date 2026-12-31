# Guía para migrar Neon antes de integrar el PR 15

Esta guía explica cómo preparar la base de datos de producción (Neon) para el
[PR 15](https://github.com/lizctrl/virtual-buddy/pull/15).

- **Preparada:** 2026-12-31, con el PR 15 en el commit `e948894`.
- **Estado:** ensayada en una base local. **Todavía no se ha aplicado en Neon.**
- **Quién la ejecuta:** una persona con acceso a Neon, a GitHub y a Vercel, y
  con el visto bueno de German y Liz.

> Si el PR 15 recibe commits nuevos, revisa antes si cambió la carpeta
> `prisma/proposals/`. Si cambió, hay que actualizar esta guía.

## Por qué hace falta

El código del PR 15 usa tablas y columnas que Neon todavía no tiene. Al hacer
merge a `main`, Vercel publica el código nuevo. Si la base no está lista,
fallan el inicio de sesión, el registro y los negocios.

Por eso el orden es siempre: **respaldo → ensayo → Neon → merge**.

## Los cinco scripts

Están en `prisma/proposals/`, dentro de la rama del PR 15. Se aplican en este
orden:

| Orden | Archivo | Qué agrega | ¿Se puede repetir? |
|---|---|---|---|
| 1 | `0002_commerce.sql` | Planes, pagos, permisos y `pilotAccess` | **No**, da error |
| 2 | `0003_service-pricing.sql` | Precio y moneda | Sí |
| 3 | `0004_legal-acceptances.sql` | Registro de textos legales aceptados | Sí |
| 4 | `0005_business-whatsapp.sql` | WhatsApp del negocio | Sí |
| 5 | `0006_calendar-feeds.sql` | Enlace privado de calendario | Sí |

Los cinco solo agregan cosas: no borran tablas, columnas ni filas. Cada uno se
aplica completo o no se aplica.

## Tres reglas

1. **Nunca uses `npm run db:push` contra Neon.** Dejaría `pilotAccess` en
   `false` en todos los negocios actuales: dejarían de aparecer en Explorar y no
   recibirían reservas.
2. **No pegues la conexión de Neon** en el chat, en un archivo, en Jira ni en
   GitHub. Contiene la contraseña.
3. **Si algo no sale como dice la guía, detente.** No improvises ni repitas
   comandos. Copia el mensaje de error, sin la conexión, y pregunta.

---

## Parte 1. Preparar

### 1.1 Elegir el momento

Elige una hora con poco uso. Entre aplicar los scripts y publicar el código
debe pasar el menor tiempo posible: un negocio creado en ese intervalo queda
con `pilotAccess = false`, no aparece en Explorar y no recibe reservas.

El PR 15 debe estar aprobado, sin conflictos y con el CI en verde **antes** de
empezar. Si el CI falla por la alerta de `js-yaml`, corrígelo primero.

### 1.2 Crear el respaldo en Neon

En Neon, una *branch* es una copia de la base. Crearla no afecta a la original.

1. Entra a [console.neon.tech](https://console.neon.tech) y abre el proyecto.
2. En el menú lateral, abre **Branches** y pulsa **New branch**.
3. En **Parent branch**, elige la de producción.
4. Elige copiar datos y estructura (**Branch data and schema**).
5. Nómbrala `respaldo-antes-pr15`.
6. En **Auto-delete**, desactiva el borrado automático. Por defecto Neon la
   borraría después de un día.
7. Créala y comprueba que aparece en la lista.

### 1.3 Crear la copia para ensayar

Repite los pasos anteriores con el nombre `ensayo-pr15`. Aquí sí puedes dejar
**Auto-delete** en 1 día.

> Las dos copias tienen datos reales de personas y las mismas contraseñas de
> base que producción. Cuídalas igual.

### 1.4 Preparar tu computadora

Abre PowerShell en la carpeta del proyecto. `git status` no debe mostrar
cambios sin guardar.

```powershell
git status
```

```powershell
git switch main
```

```powershell
git pull
```

```powershell
npm ci
```

---

## Parte 2. Ensayar en la copia

### 2.1 Conectarte a la copia

1. En Neon, pulsa **Connect** y elige la branch `ensayo-pr15`.
2. Apaga la opción **Connection pooling**. La dirección **no** debe contener
   `-pooler`: para cambiar la estructura se usa la conexión directa.
3. Copia la conexión.
4. Ejecuta esto y pégala cuando te la pida:

```powershell
$env:DATABASE_URL = Read-Host "Pega la conexion"
```

La conexión vale solo en esa ventana. No cambia tu archivo `.env`.

5. Comprueba a dónde estás conectado. Este comando no muestra la contraseña:

```powershell
node -e "const u=new URL(process.env.DATABASE_URL);console.log(u.hostname,u.pathname)"
```

La dirección debe ser la misma que muestra Neon para `ensayo-pr15`. Anótala.

### 2.2 Comprobar el punto de partida

Sigues en `main`. Este comando solo lee: compara la base con el código actual.

```powershell
npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code
```

**Debe decir:** `No difference detected.`

Si muestra diferencias, **detente**: Neon no está como esperamos.

### 2.3 Contar los datos antes

En Neon, abre **SQL Editor**, elige la branch `ensayo-pr15` y ejecuta:

```sql
SELECT
  (SELECT count(*) FROM users) AS usuarios,
  (SELECT count(*) FROM businesses) AS negocios,
  (SELECT count(*) FROM services) AS servicios,
  (SELECT count(*) FROM appointments) AS citas,
  (SELECT count(*) FROM notifications) AS avisos;
```

Guarda los cinco números.

### 2.4 Aplicar los scripts

Pasa al código del PR 15:

```powershell
git fetch origin
```

```powershell
git switch --detach origin/codex/frontend-sprint-1
```

Ejecuta los scripts **de uno en uno**. Después de cada uno debe decir
`Script executed successfully.` Si no lo dice, no sigas con el siguiente.

```powershell
npx prisma db execute --file prisma/proposals/0002_commerce.sql --schema prisma/schema.prisma
```

```powershell
npx prisma db execute --file prisma/proposals/0003_service-pricing.sql --schema prisma/schema.prisma
```

```powershell
npx prisma db execute --file prisma/proposals/0004_legal-acceptances.sql --schema prisma/schema.prisma
```

```powershell
npx prisma db execute --file prisma/proposals/0005_business-whatsapp.sql --schema prisma/schema.prisma
```

```powershell
npx prisma db execute --file prisma/proposals/0006_calendar-feeds.sql --schema prisma/schema.prisma
```

### 2.5 Comprobar el resultado

**a) La base coincide con el código nuevo.** Debe decir
`No difference detected.`

```powershell
npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code
```

**b) No se perdió nada.** Repite la consulta de 2.3. En la copia, los cinco
números deben ser iguales.

**c) Los negocios conservan su acceso.** En el SQL Editor, `sin_piloto` debe
ser `0`:

```sql
SELECT
  count(*) FILTER (WHERE "pilotAccess") AS con_piloto,
  count(*) FILTER (WHERE NOT "pilotAccess") AS sin_piloto
FROM businesses;
```

### 2.6 Cerrar el ensayo

```powershell
Remove-Item Env:DATABASE_URL
```

Cierra esa ventana de PowerShell. Si las tres comprobaciones salieron bien,
sigue. Si falló alguna, producción no se ha tocado: corrige y ensaya otra vez
con una copia nueva.

---

## Parte 3. Aplicar en producción

**Antes de seguir, confirma con German y Liz que se hace ahora.**

1. Si pasó más de una hora desde el respaldo, crea uno nuevo (1.2) con otro
   nombre, por ejemplo `respaldo-antes-pr15-b`.
2. Abre una ventana **nueva** de PowerShell en la carpeta del proyecto.
3. Repite **2.1**, pero elige la branch de **producción**. La dirección debe
   ser distinta de la que anotaste en el ensayo.
4. Ejecuta `git switch main` y repite **2.2**.
5. Repite **2.3** en el SQL Editor, con la branch de producción.
6. Repite **2.4**, un script cada vez.
7. Repite **2.5**. Los números pueden ser un poco **mayores** si alguien usó la
   app mientras tanto. Nunca deben ser menores.
8. Borra la conexión con `Remove-Item Env:DATABASE_URL` y cierra la ventana.

## Parte 4. Integrar y comprobar

1. **Enseguida**, haz merge del PR 15 en GitHub.
2. En Vercel, abre **Deployments** y espera a que el de producción termine.
3. Prueba en la página real:
   - [ ] La página de inicio y Explorar cargan.
   - [ ] Se puede iniciar sesión con una cuenta que ya existía.
   - [ ] Aparecen los textos legales y, al aceptarlos, se puede continuar.
   - [ ] El dueño ve sus negocios y su agenda.
   - [ ] Un servicio muestra horarios disponibles.
4. Repite la consulta **2.5 c** en producción. Si `sin_piloto` no es `0`,
   alguien creó un negocio durante el cambio o después. Con el código nuevo es
   normal: los negocios nuevos esperan aprobación. No lo corrijas por tu cuenta:
   avisa a German para decidir si entra al piloto.
5. Vuelve a tu trabajo normal:

```powershell
git switch main
```

```powershell
git pull
```

```powershell
npm ci
```

Después de unos días sin problemas, borra las copias de Neon. Tienen datos
personales y cuentan para el límite del plan.

---

## Si algo sale mal

| Qué pasó | Qué hacer |
|---|---|
| Falla un script | Detente. Ese script no dejó cambios a medias; los anteriores sí quedaron. No hagas merge. La app actual puede seguir funcionando así |
| `column "createdAt" ... already exists` | El `0002` ya estaba aplicado. No lo repitas; averigua quién lo aplicó y cuándo |
| La base está bien, pero la app nueva falla | En Vercel, vuelve al despliegue anterior. **No hace falta restaurar Neon**: el código anterior ignora lo nuevo |
| Faltan datos o están dañados | Avisa a German y Liz antes de tocar nada. Restaurar es el último recurso |

### Restaurar Neon, solo como último recurso

Restaurar **borra todo lo que pasó después del respaldo**, incluidas las citas
nuevas. También corta las conexiones por un momento.

1. Abre la branch de producción y entra en **Backup & Restore**.
2. Elige **Restore from history** → **From another branch** y selecciona
   `respaldo-antes-pr15`.
3. Revisa los datos y confirma.

Neon guarda el estado anterior en otra branch, llamada `..._old_...`. La
conexión no cambia. Con la base restaurada, el código del PR 15 no funciona:
vuelve también al despliegue anterior en Vercel.

El plan gratuito guarda como máximo 6 horas de historial. Por eso usamos una
branch de respaldo y no dependemos de volver atrás en el tiempo.

## Qué se comprobó y qué falta

**Comprobado en una base local**, con la estructura de `main` y datos de
prueba:

- Los cinco scripts se aplican sin error y no se pierde ninguna fila.
- El resultado coincide con `schema.prisma` del PR 15.
- Los negocios existentes quedan con `pilotAccess = true`. Uno creado después
  queda en `false`.
- Repetir el `0002` da error y no cambia nada.
- El código de `main` puede leer y crear datos con la base ya migrada.

**Sin comprobar:**

- El estado real de Neon. Lo revisa el paso 2.2.
- Los scripts sobre una copia de Neon. Es la Parte 2.
- La restauración en Neon y la vuelta atrás en Vercel.
- Si los despliegues Preview usan la misma base que producción. Revísalo en
  las variables de entorno de Vercel.

Los botones de Neon pueden cambiar de nombre. Fuentes, consultadas el
2026-12-31: [branches](https://neon.com/docs/manage/branches),
[restauración](https://neon.com/docs/postgres/backup-restore/branch-restore),
[conexión directa](https://neon.com/docs/connect/connection-pooling) y
[límites del plan](https://neon.com/docs/introduction/plans).

# VB-108 — Propuesta de contrato: marca del negocio (logo, banner, fotos y color)

Estado: **propuesta, sin implementar**. Base: `main` en `3230471`. Ticket BE VB-108,
padre VB-32, FE VB-109. Nada de esto existe todavía en la API ni en la base.

Versión 2 (2026-12-16): responde a la revisión de Liz en el PR 17. Cambios respecto a la
versión 1:
- La marca ya no se guarda con URLs. Se guarda con identificadores de carga emitidos por
  el servidor, que solo existen después de comprobar el archivo real (P1, sección 2).
- Se agregan una versión de marca y estados de carga para guardados y limpiezas que
  ocurren al mismo tiempo (P2, sección 6).
- Se agrega qué cubre y qué no cubre este contrato (P3, sección 1.1).

## 1. Qué hay hoy

- `Business` (`prisma/schema.prisma`) solo tiene `name`, `description`, `cantonCode`,
  `ownerId` y `state`. No hay logo, banner, fotos ni color.
- La app no guarda archivos. La foto de perfil es una URL que escribe el usuario
  (`app/lib/profile-picture.ts`); el servidor nunca ve la imagen.
- `apiEndpoint` (`app/lib/api/endpoint.ts`) solo acepta cuerpos JSON de hasta 64 KiB.
  Una imagen no puede pasar por ahí.
- La ficha pública sale de `publicBusinessSelect` / `publicBusiness`
  (`app/lib/public-business.ts`).

Por eso una URL libre no sirve: el ticket pide **rechazar tipo y tamaño no permitidos**,
y eso solo se puede comprobar si el archivo se sube a un almacenamiento nuestro.

### 1.1 Alcance

| Entra en este contrato (VB-108) | Queda fuera |
|---|---|
| Logo, banner, hasta 6 fotos y color del **negocio** | Foto personal del perfil. Sigue siendo URL (`profile-picture.ts`); pasarla a carga propia es otro ticket |
| El banner y el logo del negocio en la página pública del **servicio** (sección 4.1) | Fotos propias de cada servicio y su portada. Necesitan su propio contrato y ticket |

- `SOLICITUD_BACKEND_IMAGENES.md` no está en ninguna rama de `origin`, así que no pude
  leerlo. Liz, si lo subes, reviso que no choque con esto.
- El mecanismo de carga de la sección 2 se diseña para reutilizarse después en servicios
  y perfil: la tabla guarda `kind` y el dueño del archivo. No se amplía aquí sin acuerdo.

## 2. Cómo se sube y se confirma una imagen

Hay tres pasos. El dueño nunca envía una URL: el servidor arma la ruta del archivo y la
URL.

1. **Pedir carga** (ruta 4.2). El dueño indica `kind`: `logo`, `banner` o `photo`.
   - El servidor crea una fila `BrandUpload` en estado `PENDING`, ligada al usuario, al
     negocio y al `kind`, con su propio `id` (UUID) y una ruta fija:
     `businesses/<businessId>/<kind>/<uploadId>`.
   - Devuelve un token de subida que **solo** sirve para esa ruta exacta, con los tipos y
     el tamaño de ese `kind` (sección 5). Vence en 10 minutos.
2. **Subir.** El navegador sube el archivo directo al almacenamiento con ese token. La
   imagen nunca pasa por nuestro límite de 64 KiB.
3. **Confirmar carga** (ruta 4.3). El servidor no confía en lo que dijo el navegador y
   comprueba el archivo real:
   - que existe en la ruta de esa carga (si no, `400` "La imagen no se subió");
   - el tamaño real, contra el límite de su `kind`;
   - el contenido: lee los primeros bytes y exige la firma real de JPEG (`FF D8 FF`), PNG
     (`89 50 4E 47`) o WebP (`RIFF....WEBP`). Un `.exe` renombrado a `.jpg` se rechaza
     aunque el `Content-Type` diga `image/jpeg`;
   - que se pueden leer el ancho y el alto, con un mínimo y un máximo por `kind`.

   Si todo está bien, la carga pasa a `READY`. Si algo falla, se borra el archivo, la
   carga pasa a `REJECTED` y se responde `400` con el motivo.

Así una foto de 3 MB no puede usarse como logo: su carga es `kind = photo`, y el
guardado de marca (4.4) solo acepta como logo cargas con `kind = logo`.

Nota: no usamos el aviso automático de "subida terminada" del proveedor, porque no
funciona en localhost y obligaría a verificar su firma. La confirmación es una llamada
nuestra con sesión, más fácil de probar.

### 2.1 Opciones de almacenamiento

Todas siguen los tres pasos anteriores. Solo cambia el proveedor y quién limita el tipo y
el tamaño **durante la subida**; la confirmación del paso 3 se hace siempre en nuestro
servidor. Los datos de cada proveedor hay que confirmarlos en su documentación antes de
elegir. Los precios no se comparan aquí porque cambian.

| Opción | Cómo limita tipo y tamaño al subir | A favor | En contra |
|---|---|---|---|
| **A. Vercel Blob** (recomendada) | El token de subida lleva ruta, tipos y tamaño máximo | Ya desplegamos en Vercel; una variable de entorno; librería oficial para Next.js | Nos ata más a Vercel; hay que crear el almacén en el proyecto |
| **B. Cloudflare R2** (compatible con S3) | URL de subida firmada con `Content-Type` y `Content-Length` incluidos en la firma | Sin cobro por tráfico de salida; no depende de Vercel | Otra cuenta y otro proveedor; usa el SDK de AWS; hay que configurar CORS y el dominio público |
| **C. Amazon S3** | Formulario POST firmado con condiciones `content-length-range` y `Content-Type` | El estándar; el límite de tamaño lo aplica S3 | Configuración de IAM, CORS y bucket más larga; el tráfico de salida se cobra |
| **D. Supabase Storage** | El bucket fija tipos MIME y tamaño máximo; URL de subida firmada | Límites configurados en el bucket | Agrega un segundo servicio de datos además de Neon |
| **E. Cloudinary o UploadThing** | Reglas del servicio (formatos permitidos, tamaño máximo) | Redimensionan y optimizan las imágenes solos | Servicio externo con su propio plan; las imágenes quedan en su dominio |

Notas para decidir:
- En B, C y D el servidor firma con una clave secreta. Esa clave va en una variable de
  entorno de Vercel y nunca llega al navegador, igual que en A.
- Con cualquier opción, la ruta 4.2 cambia lo que devuelve como permiso de subida y la
  dependencia que se instala. El resto del contrato queda igual.

Alternativas descartadas:
- **URL libre** (como la foto de perfil): no cumple el criterio de tipo/tamaño.
- **Guardar la imagen en PostgreSQL**: hace crecer Neon, obliga a abrir una excepción al
  límite de 64 KiB y a servir las imágenes desde nuestras rutas.

## 3. Cambios de base de datos (aditivos)

```prisma
enum BrandUploadKind { logo banner photo }
enum BrandUploadStatus { PENDING READY ATTACHED REJECTED RETIRED DELETED }

model BrandUpload {
  id          String   @id @default(uuid())
  businessId  Int
  userId      Int      // quién pidió la carga
  kind        BrandUploadKind
  status      BrandUploadStatus @default(PENDING)
  pathname    String   @unique // businesses/<businessId>/<kind>/<id>
  url         String?  // la llena el servidor al confirmar
  sizeBytes   Int?
  contentType String?
  width       Int?
  height      Int?
  createdAt   DateTime @default(now())
  expiresAt   DateTime // createdAt + 10 min, solo cuenta mientras está PENDING
  retiredAt   DateTime?
  business    Business @relation(fields: [businessId], references: [id])

  @@index([status, expiresAt])
  @@map("brand_uploads")
}

model Business {
  // ...campos actuales
  brandVersion  Int     @default(0) // sube en cada guardado de marca (sección 6)
  logoUploadId  String? @unique     // null = mostrar iniciales
  bannerUploadId String? @unique
  bannerAlt     String?             // obligatorio si hay banner
  accentColor   String?             // una clave de la lista aprobada; null = indigo actual
  photos        BusinessPhoto[]
}

model BusinessPhoto {
  id         Int    @id @default(autoincrement())
  businessId Int
  uploadId   String @unique
  alt        String // texto alternativo obligatorio
  position   Int    // 0..5, orden en la galería
  business   Business    @relation(fields: [businessId], references: [id])
  upload     BrandUpload @relation(fields: [uploadId], references: [id])

  @@unique([businessId, position])
  @@map("business_photos")
}
```

- Es un boceto: al implementar faltan las relaciones inversas y las de
  `logoUploadId`/`bannerUploadId`, que `prisma format` completa.
- Todo es nuevo y opcional: los negocios actuales quedan como hoy, sin marca.
- `@unique` en los `uploadId` impide que una misma carga quede en dos lugares.
- Las fotos que se quitan se borran de `business_photos`; su carga queda en `RETIRED`,
  que es el historial.

## 4. Rutas

### 4.1 Lectura pública — cambia respuestas existentes

`GET /api/v1/business/[businessId]` añade `brand` dentro de `business`:

```json
{
  "brand": {
    "version": 4,
    "logo": { "url": "https://<almacen>/businesses/12/logo/9f2c…" },
    "banner": { "url": "https://<almacen>/businesses/12/banner/1a7e…", "alt": "Fachada del estudio" },
    "accentColor": "teal",
    "photos": [{ "id": 3, "url": "https://<almacen>/businesses/12/photo/c3d1…", "alt": "Sala de espera" }]
  }
}
```

- Sin marca: `"brand": { "version": 0, "logo": null, "banner": null, "accentColor": null, "photos": [] }`.
- El texto alternativo del logo es el nombre del negocio; no se guarda aparte.
- `GET /api/v1/directory` añade solo `brand.logo` y `brand.accentColor`, para no
  cargar fotos en el listado.
- **Página pública del servicio:** `GET /api/v1/service/[serviceId]/slots` ya devuelve
  el negocio del servicio. Se le añade `brand` sin fotos (`logo`, `banner`,
  `accentColor`), así la página del servicio muestra el banner del negocio sin otra
  llamada. Hay que confirmar la forma exacta contra el JSON actual de slots al implementar.
- Solo datos públicos: nada del dueño, de la cuenta ni de `BrandUpload`.

### 4.2 Pedir carga — nueva, privada

`POST /api/v1/business/[businessId]/brand/uploads`, cuerpo `{"kind": "logo"}`.

- 201: `{ "uploadId": "9f2c…", "pathname": "businesses/12/logo/9f2c…", "expiresAt": "…", "upload": { …datos del proveedor… } }`.
- 400: `kind` inválido.
- 401: sin sesión.
- 404: el negocio no existe, está inactivo o no es del usuario.
- 429: demasiadas cargas pendientes; tope de 10 `PENDING` por negocio.
- 503: el proveedor no respondió.

### 4.3 Confirmar carga — nueva, privada

`POST /api/v1/business/[businessId]/brand/uploads/[uploadId]/complete`, sin cuerpo.

- 200: `{ "uploadId", "kind", "url", "width", "height", "sizeBytes" }`.
- Es idempotente: si ya estaba `READY` o `ATTACHED`, devuelve lo mismo.
- 400 con mensaje en español en estos casos:
  - el archivo no existe o la subida no terminó;
  - el tamaño supera el límite;
  - el contenido no es JPEG, PNG ni WebP;
  - las dimensiones están fuera del rango.
- 404: la carga no es de este negocio y de este usuario.
- 410: la carga venció (más de 10 minutos en `PENDING`) o ya fue `REJECTED`, `RETIRED` o
  `DELETED`.

### 4.4 Guardar marca — nueva, privada

`PUT /api/v1/business/[businessId]/brand` reemplaza la marca completa. Para
restablecerla, se envía todo en `null` y `photos: []`.

```json
{
  "version": 4,
  "logoUploadId": "9f2c…",
  "bannerUploadId": null,
  "bannerAlt": null,
  "accentColor": "teal",
  "photos": [{ "uploadId": "c3d1…", "alt": "Sala de espera" }]
}
```

- 200: devuelve `brand` con la misma forma que 4.1, con `version` + 1.
- 400 con mensaje en español en estos casos:
  - una carga que no sea `READY` ni esté ya `ATTACHED` a este mismo negocio;
  - una carga de otro negocio;
  - el `kind` no coincide (por ejemplo, una `photo` usada como logo);
  - más de 6 fotos;
  - `alt` vacío o de más de 150 caracteres;
  - banner sin `bannerAlt`;
  - `accentColor` fuera de la lista.
- 401: sin sesión.
- 404: negocio ajeno, de otro dueño o inactivo. El filtro es
  `{ id, ownerId: sesión, state: true }`, igual que el PATCH actual.
- 409: `version` no coincide con la actual; otra pestaña o persona guardó antes. El
  frontend recarga la marca y avisa; no se pisa nada.

## 5. Límites (pendientes de decisión de la PO)

| `kind` | Tipos | Tamaño máx. | Dimensiones (mín.–máx.) | Cantidad |
|---|---|---|---|---|
| `logo` | jpeg, png, webp | 1 MB | 128–2048 px por lado | 1 |
| `banner` | jpeg, png, webp | 3 MB | ancho 1200–4096 px | 1 |
| `photo` | jpeg, png, webp | 3 MB c/u | 400–4096 px por lado | 6 |

Colores permitidos (`accentColor`): una lista cerrada de claves con contraste AA sobre
blanco, por ejemplo `indigo`, `teal`, `rose`, `amber`, `emerald` y `slate`. No se aceptan
hex libres, CSS ni HTML. La lista final la define FE con DESIGN_SYSTEM.md.

## 6. Guardados y limpieza al mismo tiempo

Regla principal: **una carga en `RETIRED` o `DELETED` nunca vuelve a adjuntarse.** El
guardado solo acepta `READY`, o `ATTACHED` del mismo negocio. Por eso el borrado externo
nunca toca un archivo que alguien pueda volver a usar.

Guardado de marca (4.4), todo en una transacción:

1. Bloquear la fila del negocio con `SELECT … FROM businesses WHERE id = $1 FOR UPDATE`.
   Los guardados del mismo negocio quedan en fila, uno tras otro.
2. Si `version` del cuerpo no es igual a `brandVersion`, responder `409` sin cambios.
3. Bloquear las filas de `brand_uploads` que se van a adjuntar (`FOR UPDATE`) y validar
   estado, negocio y `kind`.
4. Escribir la marca nueva, pasar las cargas nuevas a `ATTACHED` y las que dejaron de
   usarse a `RETIRED` con `retiredAt = now()`, y subir `brandVersion` en 1.
5. Confirmar. **No se borra nada del almacenamiento en este paso.**

Mantenimiento (`scripts/brand-blob-maintenance.mjs`, igual que
`scripts/rate-limit-maintenance.mjs`): por defecto solo lista; con `--apply`, por cada
candidata:

1. En una transacción corta, tomar la fila con `FOR UPDATE SKIP LOCKED` si está en
   `RETIRED` hace más de un día, o en `PENDING` o `REJECTED` vencida hace más de un día.
   Pasarla a `DELETED`.
2. Después de confirmar, borrar el archivo del almacenamiento. Si falla, la fila queda
   en `DELETED` y la siguiente corrida reintenta el borrado. Como `DELETED` no se puede
   adjuntar, reintentar no tiene riesgo.
3. Como máximo 100 archivos por corrida. Nunca toca negocios ni reservas.

Casos que esto cubre:
- **Dos guardados intercalados** con la misma `version`: el primero gana, el segundo
  recibe `409`. Ninguno borra archivos.
- **Guardado contra limpieza:** si la limpieza ya marcó la carga como `DELETED`, el
  guardado la ve bloqueada o en `DELETED` y responde `400`. Si el guardado la tomó
  primero, `SKIP LOCKED` hace que la limpieza la salte.
- **Confirmar contra limpieza** de una carga `PENDING`: la confirmación rechaza cargas
  vencidas (`410`) y la limpieza solo toma vencidas hace más de un día, así que nunca
  coinciden.
- **Restablecer y volver a subir la misma imagen:** es otra carga con otro
  `uploadId`; la vieja sigue su camino a `DELETED`.

## 7. Decisiones que necesito antes de programar

1. **Dueño del proyecto:** elegir el almacenamiento (sección 2.1). Si es Vercel Blob,
   implica:
   - crear un almacén Blob en el proyecto de Vercel y la variable `BLOB_READ_WRITE_TOKEN`;
   - agregar la dependencia `@vercel/blob`;
   - en local, usar un almacén aparte para no mezclar imágenes de prueba con producción.
2. **PO (Liz):** límites de la sección 5, máximo de fotos y lista de colores.
3. **FE (Liz):** si se usa `next/image`, hay que agregar el host del almacén en
   `images.remotePatterns`. Si un día la CSP agrega `img-src`, debe incluirlo.
4. **Coordinación con el PR 15:** su guard comercial también aplica a rutas privadas.
   Las rutas 4.2–4.4 se escribirían después del merge del PR 15, para heredar ese guard
   y no chocar con sus cambios en `public-business.ts`.
5. **Bloqueos del ticket:** VB-31 (editar datos del negocio) y VB-67 (privacidad) siguen
   en Por hacer. Esta propuesta no los necesita para acordarse, pero sí para cerrar VB-32.

## 8. Pruebas previstas

En una base `_test` nueva, sin almacenamiento real: el proveedor se simula en Vitest con
archivos de prueba en memoria.

Cargas (P1):
- Confirmar sin haber subido nada: `400`, la carga queda `REJECTED`.
- Subida incompleta (el archivo existe pero con menos bytes de los anunciados, o vacío):
  `400`.
- Archivo disfrazado: bytes de un PDF o de un ejecutable con `Content-Type: image/jpeg`
  y nombre `.jpg`: `400`, y el archivo se borra.
- Una `photo` de 3 MB usada como `logoUploadId` en 4.4: `400` por `kind`.
- Una carga de otro negocio, del mismo dueño o de otro: `400` en 4.4 y `404` en 4.3.
- Confirmar dos veces: misma respuesta, una sola fila `READY`.
- Carga vencida: `410`.

Guardados y limpieza (P2):
- Dos guardados simultáneos con la misma `version`: uno `200` y otro `409`; la marca
  final es la del ganador. Se usa el mismo patrón de `AsyncLocalStorage` de las pruebas
  de concurrencia de VB-92 en `tests/backend-sprint.test.ts`.
- Guardado que adjunta una carga mientras el mantenimiento intenta borrarla: nunca queda
  una marca apuntando a una carga `DELETED`.
- Mantenimiento sin `--apply`: no cambia nada. Con `--apply`: solo `RETIRED`, `PENDING` o
  `REJECTED` vencidas hace más de un día.

Generales:
- El dueño guarda, recarga y ve la misma marca; restablecer deja todo en `null`.
- Otro dueño, y otro negocio del mismo dueño, reciben `404` en 4.2, 4.3 y 4.4.
- 4.1, el directorio y slots no exponen datos del dueño ni de `brand_uploads`; un negocio
  inactivo da `404`.
- Regresión: slots y reservas del negocio no cambian.
- Agregar las tres rutas nuevas a `tests/api-input-fuzz.test.ts` (`baseFor`) y a la
  pasada de intruso.

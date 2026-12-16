# VB-108 — Propuesta de contrato: marca del negocio (logo, banner, fotos y color)

Estado: **propuesta, sin implementar**. Base: `main` en `3230471`. Ticket BE VB-108,
padre VB-32, FE VB-109. Nada de esto existe todavía en la API ni en la base.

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

## 2. Almacenamiento propuesto: Vercel Blob con subida directa desde el navegador

1. El navegador pide permiso de subida a nuestra API (ruta 4.2).
2. La API comprueba la sesión y que el usuario es dueño del negocio. Si lo es, entrega un
   token de un solo uso que **solo** permite:
   - tipos `image/jpeg`, `image/png`, `image/webp` (sin SVG: puede llevar JavaScript);
   - tamaño máximo según el tipo de imagen (sección 5);
   - guardar bajo la carpeta `businesses/<businessId>/`.
3. El navegador sube el archivo directo a Blob con ese token. Blob rechaza lo que no
   cumpla el tipo o el tamaño; la imagen nunca pasa por nuestro límite de 64 KiB.
4. El navegador guarda la marca con la URL recibida (ruta 4.3). La API solo acepta URLs
   de nuestro almacén **y** bajo `businesses/<businessId>/` del mismo negocio, así que
   una URL de otro negocio o de internet se rechaza aunque el dueño la conozca.

### 2.1 Otras opciones de almacenamiento

Todas siguen el mismo flujo de la sección 2: la API da un permiso de subida firmado solo
al dueño, el navegador sube directo y luego se guarda la URL con 4.3. Lo único que cambia
es el proveedor y quién hace cumplir el tipo y el tamaño. Los datos de cada proveedor hay
que confirmarlos en su documentación antes de elegir. Los precios no se comparan aquí
porque cambian.

| Opción | Cómo limita tipo y tamaño | A favor | En contra |
|---|---|---|---|
| **A. Vercel Blob** (recomendada) | El token de subida lleva los tipos permitidos y el tamaño máximo | Ya desplegamos en Vercel; una variable de entorno; librería oficial para Next.js | Nos ata más a Vercel; hay que crear el almacén en el proyecto |
| **B. Cloudflare R2** (compatible con S3) | URL de subida firmada con `Content-Type` y `Content-Length` incluidos en la firma | Sin cobro por tráfico de salida; no depende de Vercel | Otra cuenta y otro proveedor; usa el SDK de AWS; hay que configurar CORS y el dominio público |
| **C. Amazon S3** | Formulario POST firmado con condiciones `content-length-range` y `Content-Type` | El estándar; el límite de tamaño lo aplica S3 | Configuración de IAM, CORS y bucket más larga; el tráfico de salida se cobra |
| **D. Supabase Storage** | El bucket fija tipos MIME y tamaño máximo; URL de subida firmada | Límites configurados en el bucket, sin depender del token | Agrega un segundo servicio de datos además de Neon |
| **E. Cloudinary o UploadThing** | Reglas del servicio (formatos permitidos, tamaño máximo) | Redimensionan y optimizan las imágenes solos | Servicio externo con su propio plan; las imágenes quedan en su dominio |

Notas para decidir:
- En B, C y D el servidor genera la firma con una clave secreta. Esa clave va en una
  variable de entorno de Vercel y nunca llega al navegador, igual que en A.
- En todas, la sección 4.3 sigue validando que la URL sea de nuestro almacén y esté bajo
  `businesses/<businessId>/`. Solo cambia el host permitido.
- Si se elige B, C, D o E, cambian la ruta 4.2 (qué devuelve el permiso de subida) y la
  dependencia que se instala. El resto del contrato (4.1, 4.3, límites y pruebas) queda
  igual.

Alternativas descartadas:
- **URL libre** (como la foto de perfil): no cumple el criterio de tipo/tamaño.
- **Guardar la imagen en PostgreSQL**: hace crecer Neon, obliga a abrir una excepción al
  límite de 64 KiB y a servir las imágenes desde nuestras rutas.

## 3. Cambios de base de datos (aditivos)

```prisma
model Business {
  // ...campos actuales
  logoUrl     String?   // null = mostrar iniciales
  bannerUrl   String?
  bannerAlt   String?   // obligatorio si hay banner
  accentColor String?   // una clave de la lista aprobada; null = indigo actual
  photos      BusinessPhoto[]
}

model BusinessPhoto {
  id         Int      @id @default(autoincrement())
  businessId Int
  url        String
  alt        String   // texto alternativo obligatorio
  position   Int      // 0..5, orden en la galería
  state      Boolean  @default(true)
  business   Business @relation(fields: [businessId], references: [id])

  @@map("business_photos")
}
```

Todo es nuevo y opcional: los negocios actuales quedan como hoy (sin marca).

## 4. Rutas

### 4.1 Lectura pública — cambia una respuesta existente

`GET /api/v1/business/[businessId]` añade `brand` dentro de `business`:

```json
{
  "brand": {
    "logo": { "url": "https://<almacen>/businesses/12/logo-a1.webp" },
    "banner": { "url": "https://<almacen>/businesses/12/banner-b2.jpg", "alt": "Fachada del estudio" },
    "accentColor": "teal",
    "photos": [{ "id": 3, "url": "https://<almacen>/businesses/12/foto-c3.jpg", "alt": "Sala de espera" }]
  }
}
```

- Sin marca: `"brand": { "logo": null, "banner": null, "accentColor": null, "photos": [] }`.
- El texto alternativo del logo es el nombre del negocio; no se guarda aparte.
- `GET /api/v1/directory` añade solo `brand.logo` y `brand.accentColor`, para no
  cargar fotos en el listado.
- Solo datos públicos: nada del dueño ni de la cuenta.

### 4.2 Permiso de subida — nueva, privada

`POST /api/v1/business/[businessId]/brand/upload`

- Cuerpo: el que envía `upload()` de `@vercel/blob/client`, con
  `clientPayload` = `{"kind": "logo" | "banner" | "photo"}`.
- Respuestas:
  - 200: token de subida (lo consume la librería; el frontend no lo lee).
  - 400: `kind` o nombre de archivo inválido.
  - 401: sin sesión.
  - 404: el negocio no existe, está inactivo o no es del usuario.
  - 503: no se pudo generar el token.
- Ignora el aviso de "subida terminada" que Blob envía después: la marca solo cambia con 4.3.

### 4.3 Guardar marca — nueva, privada

`PUT /api/v1/business/[businessId]/brand` reemplaza la marca completa en una
transacción. Si algo falla, queda la marca anterior.

Para restablecer, se envía todo en `null` y `photos: []`.

```json
{
  "logoUrl": "https://<almacen>/businesses/12/logo-a1.webp",
  "bannerUrl": null,
  "bannerAlt": null,
  "accentColor": "teal",
  "photos": [{ "url": "https://<almacen>/businesses/12/foto-c3.jpg", "alt": "Sala de espera" }]
}
```

- 200: devuelve `brand` con la misma forma que 4.1.
- 400 con mensaje en español en estos casos:
  - URL fuera de nuestro almacén o de `businesses/<businessId>/`;
  - más de 6 fotos;
  - `alt` vacío o de más de 150 caracteres;
  - banner sin `bannerAlt`;
  - `accentColor` fuera de la lista.
- 401: sin sesión.
- 404: negocio ajeno, de otro dueño o inactivo. El filtro es
  `{ id, ownerId: sesión, state: true }`, igual que el PATCH actual.
- Después de confirmar la transacción, borra de Blob los archivos que ya no se usan.
  Si el borrado falla, se registra y no se revierte nada (ver sección 6).

## 5. Límites (pendientes de decisión de la PO)

| Imagen | Tipos | Tamaño máx. | Cantidad |
|---|---|---|---|
| Logo | jpeg, png, webp | 1 MB | 1 |
| Banner | jpeg, png, webp | 3 MB | 1 |
| Fotos | jpeg, png, webp | 3 MB c/u | 6 |

Colores permitidos (`accentColor`): una lista cerrada de claves con contraste AA sobre
blanco, por ejemplo `indigo`, `teal`, `rose`, `amber`, `emerald` y `slate`. No se aceptan
hex libres, CSS ni HTML. La lista final la define FE con DESIGN_SYSTEM.md.

## 6. Archivos huérfanos

Un archivo queda huérfano si se sube y nunca se guarda, o si falla su borrado.

Se propone `scripts/brand-blob-maintenance.mjs`, igual que
`scripts/rate-limit-maintenance.mjs`:

- por defecto solo lista los archivos de `businesses/` sin referencia y con más de un día;
- con `--apply` borra como máximo 100.

Nunca toca la base de datos.

## 7. Decisiones que necesito antes de programar

1. **Dueño del proyecto:** elegir el almacenamiento (sección 2.1). Si es Vercel Blob, implica:
   - crear un almacén Blob en el proyecto de Vercel y la variable `BLOB_READ_WRITE_TOKEN`;
   - agregar la dependencia `@vercel/blob`;
   - en local, usar un almacén aparte para no mezclar imágenes de prueba con producción.
2. **PO (Liz):** límites de la sección 5, máximo de fotos y lista de colores.
3. **FE (Liz):** si se usa `next/image`, hay que agregar el host del almacén en
   `images.remotePatterns`. Si un día la CSP agrega `img-src`, debe incluirlo.
4. **Coordinación con el PR 15:** su guard comercial también aplica a rutas privadas.
   Las rutas 4.2 y 4.3 se escribirían después del merge del PR 15, para heredar ese guard
   y no chocar con sus cambios en `public-business.ts`.
5. **Bloqueos del ticket:** VB-31 (editar datos del negocio) y VB-67 (privacidad) siguen
   en Por hacer. Esta propuesta no los necesita para acordarse, pero sí para cerrar VB-32.

## 8. Pruebas previstas

En una base `_test` nueva, sin Blob real: `@vercel/blob` se simula en Vitest.

- Dueño guarda, recarga y ve la misma marca; restablecer deja todo en `null`.
- Otro dueño, y otro negocio del mismo dueño, reciben 404 en 4.2 y 4.3.
- URL de otro negocio o de otro host: 400, sin cambios.
- Falla la transacción: queda la marca anterior y no se borra nada de Blob.
- Más de 6 fotos, `alt` vacío o color fuera de la lista: 400.
- 4.1 y el directorio no exponen datos del dueño; un negocio inactivo da 404.
- Regresión: slots y reservas del negocio no cambian.
- Agregar las dos rutas nuevas a `tests/api-input-fuzz.test.ts` (`baseFor`) y a la
  pasada de intruso.

# Collectiverse

**Siglas:** CV

Curso: Ingeniería Web · Semestre VII · Facultad de Ingenierías y Arquitectura · Universidad La Salle
Docente: Richart Escobedo Quispe

## Integrantes

- Joel Choquepata
- Joaquin Torres
- Sebastian David
- Franco Rojas

## Descripción del proyecto

Collectiverse es una plataforma web para coleccionistas. Permite registrar productos coleccionables organizados por categorías y colecciones, publicarlos para venta o intercambio, guardarlos como favoritos, calificar publicaciones y reportar contenido inadecuado.

Este repositorio contiene el **backend** de la aplicación, desarrollado con **Spring Boot (Java 25)** y **Spring Data JPA**, con una base de datos **PostgreSQL alojada en Neon**.

## Tecnologías

| Componente | Tecnología |
|---|---|
| Lenguaje | Java 25 |
| Framework | Spring Boot |
| Persistencia | Spring Data JPA / Hibernate |
| Base de datos | PostgreSQL (Neon) |
| Entorno de desarrollo | GitHub Codespaces + Dev Container |

## Modelo de datos

### Diagrama Entidad-Relación (DER)

![DER de Collectiverse](Diagrama.png)

### Relaciones principales

- `category` 1 — N `collection`
- `category` 1 — N `product`
- `collection` 1 — N `product` (la colección es opcional en el producto)
- `product` 1 — N `product_image`
- `product` 1 — N `publication`
- `publication` 1 — N `publication_exchange`
- `publication` 1 — N `favorite`
- `publication` 1 — N `rating`
- `publication` 1 — N `report`

### Campos de auditoría (presentes en las 9 tablas)

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `status` | BOOLEAN | NOT NULL, default `true` | Estado lógico del registro (activo/inactivo) |
| `created` | TIMESTAMP | NOT NULL, no actualizable | Fecha de creación (automática) |
| `modified` | TIMESTAMP | | Fecha de última modificación (automática) |
| `created_by` | VARCHAR(50) | NOT NULL | Usuario que creó el registro |
| `modified_by` | VARCHAR(50) | | Usuario que modificó el registro |

### Diccionario de datos

#### `category`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_category` | INTEGER | PK (secuencia `sec_category`) | Identificador de la categoría |
| `name` | VARCHAR(50) | NOT NULL | Nombre de la categoría |
| `description` | VARCHAR(255) | | Descripción |

#### `collection`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_collection` | INTEGER | PK (secuencia `sec_collection`) | Identificador de la colección |
| `id_category` | INTEGER | FK → `category.id_category`, NOT NULL | Categoría a la que pertenece |
| `name` | VARCHAR(100) | NOT NULL | Nombre de la colección |
| `description` | VARCHAR(255) | | Descripción |

#### `product`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_product` | INTEGER | PK (secuencia `sec_product`) | Identificador del producto |
| `id_category` | INTEGER | FK → `category.id_category`, NOT NULL | Categoría del producto |
| `id_collection` | INTEGER | FK → `collection.id_collection`, NULL | Colección del producto (opcional) |
| `name` | VARCHAR(100) | NOT NULL | Nombre del producto |
| `stock` | INTEGER | NOT NULL | Unidades disponibles |
| `price` | NUMERIC(10,2) | NOT NULL | Precio |

#### `product_image`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_image` | INTEGER | PK (secuencia `sec_product_image`) | Identificador de la imagen |
| `id_product` | INTEGER | FK → `product.id_product`, NOT NULL | Producto al que pertenece |
| `url` | VARCHAR(255) | NOT NULL | URL de la imagen |
| `image_order` | INTEGER | | Orden de visualización |

#### `publication`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_publication` | INTEGER | PK (secuencia `sec_publication`) | Identificador de la publicación |
| `username` | VARCHAR(50) | NOT NULL | Usuario que publica |
| `id_product` | INTEGER | FK → `product.id_product`, NOT NULL | Producto publicado |
| `title` | VARCHAR(100) | NOT NULL | Título |
| `description` | VARCHAR(255) | | Descripción |
| `type` | VARCHAR(20) | NOT NULL | Tipo de publicación (venta, intercambio, etc.) |
| `state` | VARCHAR(20) | NOT NULL | Estado de la publicación |
| `date` | TIMESTAMP | NOT NULL | Fecha de publicación (por defecto, la actual) |

#### `publication_exchange`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_exchange` | INTEGER | PK (secuencia `sec_publication_exchange`) | Identificador del ítem de intercambio |
| `id_publication` | INTEGER | FK → `publication.id_publication`, NOT NULL | Publicación asociada |
| `requested_name` | VARCHAR(100) | NOT NULL | Nombre del ítem solicitado a cambio |
| `description` | VARCHAR(255) | | Descripción |
| `quantity` | INTEGER | | Cantidad solicitada |

#### `favorite`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_favorite` | INTEGER | PK (secuencia `sec_favorite`) | Identificador del favorito |
| `username` | VARCHAR(50) | NOT NULL | Usuario que marca el favorito |
| `id_publication` | INTEGER | FK → `publication.id_publication`, NOT NULL | Publicación marcada |
| `date` | TIMESTAMP | NOT NULL | Fecha en que se marcó (por defecto, la actual) |

#### `rating`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_rating` | INTEGER | PK (secuencia `sec_rating`) | Identificador de la calificación |
| `username` | VARCHAR(50) | NOT NULL | Usuario que califica |
| `id_publication` | INTEGER | FK → `publication.id_publication`, NOT NULL | Publicación calificada |
| `user_rating` | INTEGER | | Puntaje para el usuario vendedor |
| `publication_rating` | INTEGER | | Puntaje para la publicación |
| `comment` | VARCHAR(255) | | Comentario |
| `date` | TIMESTAMP | NOT NULL | Fecha de la calificación (por defecto, la actual) |

#### `report`

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id_report` | INTEGER | PK (secuencia `sec_report`) | Identificador del reporte |
| `username` | VARCHAR(50) | NOT NULL | Usuario que reporta |
| `id_publication` | INTEGER | FK → `publication.id_publication`, NOT NULL | Publicación reportada |
| `reason` | VARCHAR(255) | NOT NULL | Motivo del reporte |
| `state` | VARCHAR(20) | NOT NULL | Estado del reporte |
| `date` | TIMESTAMP | NOT NULL | Fecha del reporte (por defecto, la actual) |

## Estructura del repositorio

```
src/
└── main/
    ├── java/
    │   └── com/collectiverse/collectiverse/
    │       ├── controller/
    │       │   └── AuthController.java
    │       ├── cu/                                 # Casos de uso
    │       │   ├── category/
    │       │   ├── collectionEntity/
    │       │   ├── favorite/
    │       │   ├── product/
    │       │   ├── productImage/
    │       │   ├── publication/
    │       │   ├── publicationExchange/
    │       │   ├── rating/
    │       │   ├── report/
    │       │   └── shared/
    │       │       └── exception/
    │       ├── dominio/
    │       │   ├── entity/                         # Entidades del modelo de datos
    │       │   │   ├── Category.java
    │       │   │   ├── CollectionEntity.java
    │       │   │   ├── Favorite.java
    │       │   │   ├── Product.java
    │       │   │   ├── ProductImage.java
    │       │   │   ├── Publication.java
    │       │   │   ├── PublicationExchange.java
    │       │   │   ├── Rating.java
    │       │   │   └── Report.java
    │       │   └── repository/                     # Repositorios (acceso a datos)
    │       │       ├── RepoCategory.java
    │       │       ├── RepoCollection.java
    │       │       ├── RepoFavorite.java
    │       │       ├── RepoProduct.java
    │       │       ├── RepoProductImage.java
    │       │       ├── RepoPublication.java
    │       │       ├── RepoPublicationExchange.java
    │       │       ├── RepoRating.java
    │       │       └── RepoReport.java
    │       ├── security/
    │       │   ├── AdminInicial.java
    │       │   ├── CaptchaService.java             # F01: genera y verifica el CAPTCHA
    │       │   └── SecurityConfig.java
    │       └── CollectiverseApplication.java       # Clase principal (Spring Boot)
    └── resources/
        └── application.properties                  # Configuración de la aplicación
```

### Carpeta `.devcontainer`

Trabajamos en GitHub Codespaces y, por restricciones de la plataforma, debemos borrar y recrear el Codespace cada vez que trabajamos. Para no reinstalar el JDK 25 manualmente, esta carpeta lo instala automáticamente al crear el Codespace.

### Carpeta `collectiverse`

Contiene el proyecto Spring Boot con las entidades JPA (que generan las tablas del modelo de datos) y sus repositorios.

## Ejecución

1. Abrir el repositorio en GitHub Codespaces (el JDK 25 se instala solo).
2. Configurar las credenciales de la base de datos como variables de entorno (ver abajo).
3. Ejecutar:

```bash
cd collectiverse
./gradlew bootRun
```

### Configuración de la base de datos

`application.properties` debe leer las credenciales desde variables de entorno y no tenerlas escritas en el código:

```properties
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USER}
spring.datasource.password=${DB_PASSWORD}
spring.datasource.driver-class-name=org.postgresql.Driver
```

### Captura de la ejecución

- Ejecución con get para la primera categoría
  
![Ejecución categoria uno](https://github.com/sebastian-david-pizango/Proyecto_Collectiverse/blob/main/Imagenes%20Ejecucion/Categoria%20Get%201.png)

- Ejecución con get para ver todas las categorias
  
![Ejecución todas las categorías](https://github.com/sebastian-david-pizango/Proyecto_Collectiverse/blob/main/Imagenes%20Ejecucion/Categoria%20Get.png)

- Ejecución para ver el exception de la categoria
  
![Ejecución categoría excpetion](https://github.com/sebastian-david-pizango/Proyecto_Collectiverse/blob/main/Imagenes%20Ejecucion/Categoria%20excepcion.png)

- Ejecución para categoria uno por consola
  
![Ejecución categoría consola](https://github.com/sebastian-david-pizango/Proyecto_Collectiverse/blob/main/Imagenes%20Ejecucion/Categoria%20consola.png)

- Ejecución para ver el exception de la categoria por consola
  
![Ejecución categoría excpetion consola](https://github.com/sebastian-david-pizango/Proyecto_Collectiverse/blob/main/Imagenes%20Ejecucion/Categoria%20consola%20excepcion.png)


## Frontend (Angular)

El frontend vive en `collectiverse-frontend/` y consume este backend con **HTTP Basic** (login real contra Spring Security).

```bash
# Terminal 1: backend (puerto 8080)
cd collectiverse && ./gradlew bootRun

# Terminal 2: frontend (puerto 4200, con proxy /api -> localhost:8080)
cd collectiverse-frontend && npm install && npm start
```

Más detalle en [`collectiverse-frontend/README.md`](collectiverse-frontend/README.md).

## Seguridad: CAPTCHA en login y registro (F01)

El **inicio de sesión** y el **registro** exigen resolver un CAPTCHA. Es **propio** (sin Google reCAPTCHA ni claves de API):
`CaptchaService` dibuja una imagen PNG con 5 caracteres deformados y ruido. La respuesta correcta **solo vive en el servidor**;
el navegador recibe únicamente el `id` del desafío y la imagen.

- **Un solo uso:** el desafío se elimina al verificarlo, acierte o falle. Tras un intento fallido hay que pedir uno nuevo
  (el frontend lo hace solo; también está el botón *↻ Otro*).
- **Caduca a los 2 minutos** y hay un tope de desafíos pendientes en memoria para evitar que lo inunden.
- No distingue mayúsculas de minúsculas y evita caracteres que se confunden (0/O, 1/I, 5/S, 2/Z, 8/B).
- **Login nuevo:** `POST /api/auth/login` valida el CAPTCHA y luego las credenciales. Si son correctas el frontend sigue usando
  HTTP Basic como antes (el backend sigue siendo stateless). El mensaje de cuenta baneada (F08) solo se muestra con contraseña correcta,
  y si el usuario no existe se hace igual la comparación de hash para que no se pueda averiguar qué usuarios existen midiendo tiempos.
- **Registro:** `POST /api/auth/register` ahora también exige `captchaId` y `captchaAnswer`.
- No requiere migración SQL (el CAPTCHA no se guarda en la base de datos).


### Endpoints de F01

| Método y ruta | Quién | Descripción |
|---|---|---|
| `GET /api/auth/captcha` | público | Devuelve `{ "id": "...", "image": "data:image/png;base64,..." }` |
| `POST /api/auth/login` | público | Body: `{ "username", "password", "captchaId", "captchaAnswer" }`. Responde `{ username, roles }`, `400` si el CAPTCHA es incorrecto/expiró, `401` si las credenciales son erróneas o la cuenta está baneada |
| `POST /api/auth/register` | público | Body: `{ "username", "password", "captchaId", "captchaAnswer" }`. `400` si el CAPTCHA es incorrecto/expiró |

Pruebas: `collectiverse/src/test/java/.../security/CaptchaServiceTest.java` (`./gradlew test`).

## Catálogo: publicaciones recientes primero y filtros (F02)

### Orden
`GET /api/publication` ahora devuelve **siempre** las publicaciones ordenadas por fecha descendente (la más reciente primero;
si hay empate, por `id` descendente). Antes no tenía un orden garantizado. En *Mis publicaciones* y en el panel de moderación ya
salían por fecha descendente.

### Filtros
El catálogo se filtra **en el backend** (antes solo se filtraba por usuario y tipo en el navegador). Todos los parámetros son
opcionales y se pueden combinar; los filtros se suman a las reglas de F07/F08 (solo `APROBADAS` y de usuarios no baneados).

| Parámetro | Ejemplo | Descripción |
|---|---|---|
| `categoryId` | `?categoryId=2` | Categoría del producto publicado |
| `type` | `?type=VENTA` | `VENTA` o `INTERCAMBIO` |
| `minPrice` / `maxPrice` | `?minPrice=50&maxPrice=200` | Rango de precio del producto (inclusive, se puede usar solo uno) |
| `username` | `?username=joel` | Texto contenido en el nombre del vendedor |
| `sort` | `?sort=precio_asc` | `recientes` (por defecto), `precio_asc` o `precio_desc` |

Ejemplo: `GET /api/publication?categoryId=2&type=VENTA&minPrice=50&maxPrice=200&sort=precio_asc`

- Valores inválidos responden `400` con un mensaje claro: tipo u orden desconocido, precio negativo, `minPrice > maxPrice` o un número mal escrito.
- En el frontend (`/publicaciones`) el formulario tiene **Categoría** (se llena con las categorías reales), **Tipo**, **Precio mín./máx.**,
  **Ordenar por** y el buscador por usuario. Categoría, Tipo y Orden se aplican al elegirlos; los demás con **Buscar**.
  *Limpiar* vuelve al estado inicial (todo, más recientes primero).
- No requiere migración SQL.

## Edición de publicaciones (F03)

Antes, `PUT /api/publication/{id}` solo permitía cambiar el **título, la descripción y los intercambios**. Ahora el dueño puede
editar **toda la publicación**: además de lo anterior, el **estado** y los datos del **producto** (nombre, precio, stock, categoría,
colección e imágenes). Todo se guarda en **una sola petición y dentro de una transacción**, así que si algo falla no queda el
producto editado a medias.

### Body de `PUT /api/publication/{id}`

| Campo | Obligatorio | Descripción |
|---|---|---|
| `title` | sí | Título (máx. 100) |
| `description` | no | Descripción (máx. 255) |
| `state` | sí | Estado de la publicación (máx. 20). El frontend envía el que ya tenía |
| `productName` | sí | Nombre del producto (máx. 100) |
| `price` | sí | Precio, `>= 0`, hasta 8 enteros y 2 decimales (coincide con `NUMERIC(10,2)`) |
| `stock` | sí | Stock, entero `>= 0` |
| `idCategory` | sí | Categoría del producto (debe existir) |
| `idCollection` | no | Colección del producto (debe existir). `null` = sin colección |
| `images` | no | Lista de `{ "url", "order" }`. Si se envía, **reemplaza** las imágenes anteriores; si es `null`, no se tocan |
| `exchanges` | no | Intercambios solicitados. Solo aplica a publicaciones de tipo `INTERCAMBIO` |

Ejemplo:

```json
{
  "title": "Vendo Dragon Ball Tomo 1",
  "description": "En muy buen estado",
  "state": "ACTIVA",
  "productName": "Dragon Ball Tomo 1",
  "price": 49.90,
  "stock": 3,
  "idCategory": 1,
  "idCollection": null,
  "images": [{ "url": "https://ejemplo.com/foto1.jpg", "order": 1 }],
  "exchanges": []
}
```

### Reglas

- Solo el **dueño** puede editar; para cualquier otro usuario responde `404`, igual que si la publicación no existiera.
- El **tipo** (`VENTA` / `INTERCAMBIO`) y el producto al que apunta la publicación **no cambian**: lo que se edita es el contenido del producto.
- Valores inválidos responden `400` con un mensaje claro: precio o stock negativo, falta un campo obligatorio, categoría o colección inexistente.
- Al guardar, la publicación vuelve a `PENDIENTE` y se limpian el motivo y los datos de la moderación anterior (F07).
- La respuesta (`ResponsePublication`) ahora incluye `productName`, `price`, `stock`, `idCategory`, `idCollection` e `images`
  (solo las activas, ordenadas), para poder precargar el formulario de edición con una sola consulta.
- Si un mismo producto estuviera en más de una publicación, cambiar su precio o stock desde una afecta a todas.
- No requiere migración SQL.

### Archivos modificados

| Capa | Archivo | Cambio |
|---|---|---|
| Backend | `cu/publication/request/RequestPublicationUpdate.java` | Se agregan los campos del producto, el estado y las imágenes, con sus validaciones |
| Backend | `cu/publication/response/ResponsePublication.java` | Se agregan los datos del producto y las imágenes |
| Backend | `cu/publication/PublicationMapper.java` | Llena los campos nuevos (imágenes activas y ordenadas) |
| Backend | `cu/publication/PublicationUseCase.java` | `editar` actualiza publicación, producto, imágenes e intercambios |
| Frontend | `core/models.ts` | `ApiPublication` con los campos nuevos y `PublicationUpdateRequest` ampliado |
| Frontend | `editar.ts` / `editar.html` | Formulario completo (producto + publicación), con el mismo patrón que `/publicar` |

### Frontend

La pantalla de edición (`/publicaciones/{id}/editar`, botón **Editar** en *Mi cuenta*) ahora se divide en dos bloques, igual que *Publicar*:

1. **Producto:** categoría, colección (se filtra según la categoría), nombre, stock, precio e imágenes (URL).
2. **Publicación:** título, descripción y, si es de intercambio, los artículos que se piden a cambio.

Todos los campos vienen precargados y el botón **Guardar y enviar a revisión** manda un solo `PUT` al backend.

### F04 – Búsqueda por nombre y descripción 

Antes el catálogo solo se filtraba por usuario, categoría, tipo y precio. Ahora `GET /api/publication` acepta el parámetro
**`q`**, que busca texto libre en tres campos: el **nombre del producto**, el **título** y la **descripción** de la publicación.

| Parámetro | Ejemplo | Descripción |
|---|---|---|
| `q` | `?q=pikachu holo` | Texto a buscar. No distingue mayúsculas |

Ejemplo: `GET /api/publication?q=dragon ball&type=VENTA&sort=precio_asc`

#### Reglas

- Se separa el texto en palabras y **cada palabra debe aparecer** en alguno de los tres campos (`pikachu holo` encuentra
  "Pikachu" en el nombre y "holo" en la descripción).
- Se combina con los demás filtros (F02) y respeta F07/F08: solo `APROBADAS` y de usuarios no baneados.
- Los caracteres `%` y `_` se tratan como texto normal, no como comodines del `LIKE`.
- Máximo 100 caracteres; si se supera responde `400`. Un `q` vacío no filtra.
- El producto no tiene campo "descripción" propio (esa vive en la publicación), por eso se busca en ambos sitios.
- No requiere migración SQL.

#### Frontend

En `/publicaciones` hay una caja **Buscar productos** sobre los demás filtros. Se aplica al pulsar **Buscar** (o Enter),
muestra el texto buscado junto al conteo de resultados y *Limpiar* también lo borra.

## Guardado de borradores (F05)

Anteriormente, cualquier publicación debía completar todos los campos obligatorios y se enviaba directamente a moderación (quedaba `PENDIENTE`). Ahora el usuario puede **guardar una publicación como borrador** para terminarla después. Un borrador **no es visible** en el catálogo público, no pasa por revisión y solo el dueño puede verlo en *Mis publicaciones* hasta que decida enviarlo a moderación.

### Endpoints nuevos

| Método y ruta | Quién | Descripción |
|---|---|---|
| `POST /api/publication/draft` | usuario | Crea un borrador. Todos los campos son opcionales. Queda en estado `BORRADOR` |
| `PUT /api/publication/{id}/draft` | dueño | Actualiza un borrador existente (sigue siendo `BORRADOR`) |
| `POST /api/publication/{id}/submit` | dueño | Envía el borrador a moderación con validación estricta. Cambia a `PENDIENTE` |

### Reglas

- Los borradores solo son visibles para su **dueño** en `GET /api/publication/mine`. En `GET /api/publication` (catálogo) no aparecen, porque la consulta exige `moderationStatus = APROBADA`.
- Si otro usuario intenta consultar un borrador ajeno (`GET /api/publication/{id}`), recibe un `404`, igual que si no existiera.
- Al enviar el borrador a moderación (`/submit`), el backend exige el cuerpo completo de una publicación normal (`RequestPublication`): título, tipo, estado y producto. Si falta algo, responde `400`.
- Al editar un borrador, se **mantiene** en estado `BORRADOR` (no salta a `PENDIENTE` hasta que se envíe a moderación).
- El formulario de edición general (`PUT /api/publication/{id}`) ahora bloquea los borradores: si se intenta usar, responde `404` para forzar el uso de `/draft`.

### Base de datos (migración en Neon)

Se debe agregar el estado `BORRADOR` a la restricción de la tabla `publication`. Ejecutar una sola vez en la consola de Neon:

```sql
-- 1. Eliminar la regla vieja
ALTER TABLE publication DROP CONSTRAINT ck_publication_moderation;

-- 2. Crear la regla nueva aceptando BORRADOR
ALTER TABLE publication ADD CONSTRAINT ck_publication_moderation 
CHECK (moderation_status IN ('BORRADOR', 'PENDIENTE', 'APROBADA', 'RECHAZADA'));
```


### F06 – Carrito de compra (solo visual)

El carrito es **solo del frontend**: no hay endpoints, entidades ni tablas. Se guarda en `localStorage` del navegador,
**separado por usuario** (`collectiverse.cart.<usuario>`).

#### Funcionamiento

- Cada publicación de **VENTA** del catálogo tiene el botón **Agregar al carrito**. Si ya estaba, suma una unidad.
- No se puede agregar más que el **stock** del producto. Si está agotado el botón aparece deshabilitado.
- No aparece el botón en publicaciones propias, en intercambios ni para el administrador. Sin sesión pide ingresar.
- El menú muestra **Carrito** con la cantidad de unidades. La ruta `/carrito` exige sesión.
- En `/carrito` se puede **cambiar la cantidad** (botones o escribiéndola), **quitar** un producto, **vaciar** (con confirmación)
  y ver el **subtotal por producto y el total**.

#### Limitaciones

- El carrito vive en ese navegador: no se comparte entre equipos.
- El precio y el stock quedan como estaban al agregar el producto; si el vendedor los cambia, el carrito no se entera.
- No hay "Finalizar compra": el modelo de datos no tiene pedidos.

### Archivos modificados / creados

| Capa | Archivo | Cambio |
|---|---|---|
| Backend | `cu/publication/PublicationController.java` | Nuevo parámetro `q` en `GET /api/publication` |
| Backend | `cu/publication/PublicationUseCase.java` | `listar` recibe `q`, valida el largo y lo pasa al filtro |
| Backend | `cu/publication/PublicationSpecs.java` | Filtro de texto sobre nombre del producto, título y descripción |
| Frontend | `core/models.ts` | Campo `q` en `PublicationFilter` y tipo `CartItem` |
| Frontend | `core/publication.service.ts` | Envía `q` al backend |
| Frontend | `pages/publicaciones/publicaciones.ts` / `.html` | Caja de búsqueda y texto buscado en el conteo |
| Frontend | `core/cart.service.ts` (nuevo) | Carrito en `localStorage`, por usuario |
| Frontend | `pages/carrito/carrito.ts` / `.html` (nuevos) | Pantalla del carrito |
| Frontend | `shared/publication-card/publication-card.ts` / `.html` | Botón **Agregar al carrito** |
| Frontend | `app.routes.ts` | Ruta `/carrito` protegida con `authGuard` |
| Frontend | `app.ts` / `app.html` | Carga el carrito al iniciar sesión y enlace con contador |
| Frontend | `styles.css` | Estilos del buscador y del carrito |

## Administración: moderación (F07) y baneo (F08)

Hay un **panel de administrador** (`/admin`) con una ventana distinta a la del usuario normal. Un usuario con `ROLE_ADMIN`
entra directo a ese panel al iniciar sesión; los demás no pueden acceder (el backend responde 403 en `/api/admin/**`).

### Antes de levantar el backend: migración SQL (una sola vez)

Las tablas se crean a mano en Neon, así que ejecuta [`collectiverse/sql/migracion_f07_f08.sql`](collectiverse/sql/migracion_f07_f08.sql)
en la consola SQL de Neon. Agrega las columnas de moderación a `publication` y las de baneo a `users`.
Las publicaciones que ya existían quedan **APROBADAS**, así que siguen visibles.

### Primer administrador

Define la variable de entorno `ADMIN_PASSWORD` antes de arrancar: `AdminInicial` crea el usuario `admin` (roles ADMIN y USER)
si no existe. Desde el panel (**Usuarios → Hacer admin**) ese administrador puede nombrar a otros.

### F07 – Moderación de publicaciones

- Toda publicación **nueva o editada** queda `PENDIENTE` y **no es visible** en el catálogo público.
- Un administrador la **aprueba** o la **rechaza con un motivo obligatorio**; el dueño ve el motivo en *Mi cuenta* y puede editarla,
  lo que la devuelve a revisión.
- Solo las `APROBADAS` aparecen en `GET /api/publication`. El dueño ve las suyas, en cualquier estado, en `GET /api/publication/mine`.

### F08 – Baneo de usuarios

- Un administrador puede **banear** (con motivo) y **reactivar** usuarios. El baneo usa `users.enabled = false`: Spring Security
  rechaza el login con el mensaje *"Tu cuenta ha sido suspendida por un administrador"* y, si ya tenía la sesión abierta,
  se le cierra en su siguiente petición.
- Las publicaciones de un usuario baneado se ocultan del catálogo.
- Reglas de protección: no se puede banear a un administrador ni a uno mismo, ni quitarse el propio rol de administrador.

### Endpoints nuevos

| Método y ruta | Quién | Descripción |
|---|---|---|
| `GET /api/publication/mine` | usuario | Mis publicaciones con su estado de moderación |
| `PUT /api/publication/{id}` | dueño | Edita la publicación completa (título, descripción, estado, datos del producto e intercambios); vuelve a `PENDIENTE` |
| `GET /api/admin/publications?status=` | admin | Lista por estado (`PENDIENTE`, `APROBADA`, `RECHAZADA`) o todas |
| `PUT /api/admin/publications/{id}/approve` | admin | Aprueba |
| `PUT /api/admin/publications/{id}/reject` | admin | Rechaza. Body: `{"reason": "..."}` |
| `GET /api/admin/users` | admin | Usuarios con roles y estado de baneo |
| `PUT /api/admin/users/{username}/ban` | admin | Banea. Body: `{"reason": "..."}` |
| `PUT /api/admin/users/{username}/unban` | admin | Reactiva |
| `PUT /api/admin/users/{username}/grant-admin` | admin | Otorga el rol ADMIN |
| `PUT /api/admin/users/{username}/revoke-admin` | admin | Quita el rol ADMIN |

## Cómo subir cambios (rama personal → main)

Ningún cambio se sube directo a `main`. El orden obligatorio es:

1. **Primero a tu rama** (`Joel`, `Sebastian`, `Joaquin` o `Nicolas`).
2. **Después a `main`**, mediante Pull Request (o merge) desde tu rama, una vez revisado.

```bash
git checkout <tu-rama>                 # 1. trabajar siempre en tu rama
git pull origin main                   #    (opcional) traer lo último de main antes de empezar
git add .
git commit -m "tipo: qué se hizo" -m "Para qué se implementó y por qué"
git push origin <tu-rama>              # 2. subir a TU rama

# 3. recién después, llevar a main (Pull Request en GitHub: <tu-rama> -> main, o por consola):
git checkout main && git pull origin main
git merge <tu-rama>
git push origin main
```

## Flujo de trabajo en equipo

### Ramas

| Rama |
|---|---|
| `main` | 
| `Joel` | 
| `Sebastian` | 
| `Joaquin` | 
| `Nicolas` | 

### Distribución del trabajo

Cada uno hizo diferentes partes de la base de datos con los casos de uso que se verá mas abajo 

| Integrante | Responsabilidad | Funcionalidades asignadas |
|:---|:---|:---|
| Joel Choquepata | Casos de uso: Controller y Service | **F03:** Se debe permitir editar la publicación.<br>**F05:** Permitir guardar en modo borrador para que todavía no se publique. |
| Joaquin Torres | Spring Security | **F07:** Un administrador debe moderar las publicaciones que se van a crear o editar y, si es necesario, rechazarlas.<br>**F08:** El administrador debe tener la posibilidad de banear a un usuario. |
| Sebastian David | Entidades y conexión con la base de datos | **F04:** Permitir la búsqueda por nombre y descripción del producto.<br>**F06:** Implementar el carrito de compra. |
| Franco Rojas | Casos de uso: Excepciones, Response y Request | **F01:** Utilizar CAPTCHA para el login y registro.<br>**F02:** Las publicaciones recientes deberían colocarse al inicio y potenciarse el filtro por categoría, tipo y precio. |

## Entregables

- **Video de la implementación (YouTube):**
- |'https://youtube.com/playlist?list=PLQcF750IHQ_U&si=0QoGYyOWCPdg2x0j' |
- **Link de la aplicacion en la nube (corriendo)**
- |'https://collectiverse-web.onrender.com' |

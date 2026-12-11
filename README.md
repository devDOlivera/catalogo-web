# Catálogo web con pedidos por WhatsApp

Catálogo de productos con carrito que arma el pedido y lo envía por WhatsApp, más un panel de administración.
Es HTML, CSS y JavaScript sin frameworks: no hay que instalar ni compilar nada.

## Qué incluye
- **Tienda**: búsqueda, categorías, orden por precio o novedad, etiquetas de descuento y "sin stock".
  Sirve para cualquier rubro: ropa, comida, bebidas, librería, regalería, etc.
- **Detalle de producto**: descripción, variantes (talles, tamaños, medidas...), colores, cantidad con límite de stock.
- **Carrito**: nombre del cliente, envío o retiro, dirección, nota y botón que abre WhatsApp con el pedido escrito.
- **Administración** (`tusitio.com/#admin`):
  - **Productos**: alta, edición y baja, con foto (o un dibujo genérico), variantes, colores, stock, visible u oculto y destacado.
  - **Categorías**: crear, renombrar, ordenar y eliminar. Cada categoría define cómo se llaman sus variantes
    (por ejemplo "Talle" en Remeras y "Tamaño" en Bebidas). Al renombrar, los productos se actualizan solos;
    al eliminar, sus productos quedan "Sin categoría".
  - **Ajustes**: nombre, frase, logo, color principal, número de WhatsApp, moneda, envío y retiro, copia de seguridad.
- **Firma**: "Hecho por JESKO" con el símbolo, al pie de todas las páginas. Es fija (está en `index.html`)
  y no la cambia el comercio desde el panel.

## Estructura del código

No usa frameworks ni herramientas de compilación: cada archivo es JavaScript común que se carga
en orden desde `index.html`. Cada archivo tiene una sola responsabilidad y empieza con un comentario
que explica qué hace.

```
index.html                    estructura fija de la página y orden de carga de los scripts
_headers                      cabeceras de seguridad (Netlify)
css/styles.css                estilos (el color principal sale de Ajustes)
js/
  config.js                   datos de conexión a Supabase (vacío = modo de prueba)
  core/                       piezas genéricas, no saben nada de la tienda
    html.js                   plantillas `html` con escape automático (anti XSS)
    utils.js                  números, precios, colores, URLs seguras, imágenes, localStorage
    ui.js                     aviso flotante, diálogo de confirmación, íconos
    events.js                 manejo central de clics, escritura y formularios
  data/                       datos y reglas de negocio
    model.js                  forma de producto y ajustes, validación, productos de ejemplo
    local-backend.js          guardado en el navegador (modo de prueba)
    supabase-backend.js       guardado en Supabase (modo nube)
    store.js                  punto único de acceso a los datos; elige el backend
    cart.js                   carrito y armado del mensaje de WhatsApp
  ui/
    theme.js                  aplica nombre, logo y color; formatea precios
    garment-art.js            foto del producto o ilustración de la prenda
  views/                      una pantalla por archivo
    catalog.js                listado, categorías, orden y búsqueda
    product.js                detalle, talle, color, cantidad
    cart-drawer.js            panel del carrito y botón de WhatsApp
    admin.js                  login y pestañas del panel
    admin-products.js         listado y formulario de productos
    admin-categories.js       crear, renombrar, ordenar y eliminar categorías
    admin-settings.js         ajustes de la tienda y copias de seguridad
  router.js                   qué pantalla mostrar según la dirección (#admin, #p-123)
  main.js                     arranque
supabase/
  schema.sql                  tablas, permisos y espacio para fotos
  admin.sql                   da permiso de administrador a tu usuario
```

### Cómo fluye
1. `main.js` carga los datos con `App.store.init()` y llama al router.
2. El router elige la vista según la dirección y la vista dibuja su HTML con `` html`...` ``.
3. Los botones tienen `data-action="nombre"`; cada vista registra qué hace cada acción con
   `App.events.on('click', { nombre: ... })`. Los campos y formularios se registran por su `id`.
4. Las vistas leen y guardan solo a través de `App.store`; nunca tocan localStorage ni Supabase directamente.

### Convenciones
- **Todo HTML con datos se arma con `` html`...` ``**: escapa automáticamente nombres, descripciones, etc.
  `trusted()` se usa solo para SVG o íconos propios, nunca con datos ingresados.
- **Todo dato pasa por `model.js`** (`normalizeProduct`, `normalizeSettings`) antes de guardarse o mostrarse.
- **Los errores esperados** se lanzan como `StoreError` con un mensaje para la persona; `events.js` lo muestra.
- Nombres de funciones y variables en inglés, comentarios y textos en español.

### Ejemplo: agregar un campo "Material" a los productos
1. `data/model.js`: sumalo en `normalizeProduct` y en `blankProduct`.
2. `data/supabase-backend.js`: sumalo en `toRow` y `fromRow` (y la columna en `schema.sql`).
3. `views/admin-products.js`: un campo en `formTemplate` y su lectura en `readForm`.
4. `views/product.js`: mostralo en el bloque `facts`.

### Dónde se guardan las categorías
Dentro de los ajustes de la tienda (`settings.categories`), como una lista ordenada de
`{ name, variantLabel }`. Cada producto guarda el nombre de su categoría. Por eso no hizo falta
cambiar la base de datos. Si una tienda ya tenía productos antes de existir esta lista, sus
categorías aparecen igual (tomadas de los productos) y se guardan la primera vez que se edita una.

## Seguridad
- **Permisos en la base de datos**: solo los usuarios de la tabla `admins` pueden crear, editar o borrar,
  aunque alguien modifique el código en su navegador (Row Level Security en `schema.sql`).
- **Sin inyección de código**: todo texto se escapa al mostrarse; colores y URLs de imágenes se validan
  (solo `#rrggbb`, `https://` o imágenes embebidas).
- **Validación y límites** de largo en todos los campos.
- **Librería de Supabase con versión fija y SRI**: si el archivo del CDN cambiara, el navegador no lo ejecuta.
- **Cabeceras de seguridad** en `_headers` (CSP, anti-clickjacking, nosniff) para Netlify.
- **Claves**: en `config.js` va solo la clave pública. La clave secreta nunca va en el sitio.
- **Modo de prueba**: el PIN es solo para demostración, no protege nada. Para uso real, usá el modo nube.

## Dos modos
- **Modo de prueba** (`js/config.js` vacío): los datos se guardan solo en el navegador. Admin con PIN `1234`.
- **Modo nube** (`js/config.js` completo): productos, ajustes y fotos en Supabase. Los clientes ven
  lo que cargás desde cualquier dispositivo. Admin con email y contraseña.

---

## Puesta en marcha (unos 20 minutos, todo gratis)

### 1. Crear el proyecto en Supabase
1. Entrá a https://supabase.com, creá una cuenta y tocá **New project**.
2. Poné un nombre (ej: `catalogo`), una contraseña para la base de datos (guardala) y la región más cercana
   (ej: São Paulo). Plan **Free**.
3. Esperá un par de minutos a que termine de crearse.

### 2. Crear las tablas
1. En el menú izquierdo: **SQL Editor** → **New query**.
2. Pegá todo el contenido de `supabase/schema.sql` y tocá **Run**. Tiene que decir "Success".

### 3. Crear tu usuario administrador
1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Poné tu email y una contraseña. Marcá **Auto Confirm User**. Crear.
3. Volvé a **SQL Editor**, pegá `supabase/admin.sql`, cambiá `tu-email@ejemplo.com` por tu email y tocá **Run**.
   La consulta final debería mostrar tu email.
4. Recomendado: **Authentication** → **Sign In / Providers** → desactivá **Allow new users to sign up**.
   (Aunque alguien se registre, no podría editar nada porque no está en la lista de administradores.)

### 4. Conectar el sitio
1. **Project Settings** → **API Keys** (o **Data API**). Copiá:
   - la **Project URL** (ej: `https://abcdefgh.supabase.co`)
   - la **Publishable key** (`sb_publishable_...`) o, en proyectos viejos, la **anon public** key.
2. Abrí `js/config.js` con cualquier editor de texto (Bloc de notas sirve) y pegalas:
   ```js
   window.CATALOGO_CONFIG = {
     supabaseUrl: 'https://abcdefgh.supabase.co',
     supabaseAnonKey: 'sb_publishable_xxxxxxxx'
   };
   ```
   Esas dos claves son públicas por diseño. **Nunca** pongas la *secret key* ni la *service_role*.

### 5. Publicar gratis en Netlify
1. Entrá a https://app.netlify.com/drop (creá una cuenta gratis para que el sitio no se borre).
2. Arrastrá la carpeta `catalogo-web` completa a la página. En segundos te da una dirección como
   `https://nombre-al-azar.netlify.app`.
3. En **Site configuration** → **Change site name** podés elegir un nombre mejor, y más adelante conectar
   un dominio propio.
4. Cada vez que cambies archivos, volvé a arrastrar la carpeta en **Deploys**.

### 6. Cargar la tienda
1. Entrá a `https://tu-sitio.netlify.app/#admin` y logueate con tu email y contraseña.
2. **Ajustes de la tienda**: nombre, logo, color, número de WhatsApp. Guardar.
3. **Productos**: cargalos uno por uno, o tocá **Cargar productos de ejemplo** para ver cómo queda y después editarlos.
4. Si cargaste productos en el modo de prueba: ahí usá **Ajustes → Copia de seguridad → Copiar datos**,
   y en el sitio nuevo **Importar datos pegados**.

## Número de WhatsApp
Formato internacional sin `+` ni espacios. Argentina: `549` + código de área sin 0 + número sin 15.
Ejemplo: `5491122334455`.

## Límites del plan gratis de Supabase (a la fecha)
Alcanza de sobra para una tienda: 500 MB de base de datos y 1 GB de fotos. Un proyecto gratis que pasa
una semana sin visitas se pausa y se reactiva desde el panel de Supabase.

## Para venderlo a otros comercios
Cada comercio tiene su propio proyecto de Supabase y su propia copia del sitio: solo cambia `js/config.js`.
Nombre, logo, colores y WhatsApp se configuran desde el panel, sin tocar código.

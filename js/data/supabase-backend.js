/**
 * Almacenamiento en la nube con Supabase: base de datos (productos y ajustes),
 * fotos (Storage) e inicio de sesión de administradores (Auth).
 *
 * La seguridad real está en la base de datos (supabase/schema.sql): solo los usuarios
 * de la tabla `admins` pueden escribir, aunque alguien modifique este código en su navegador.
 */
(() => {
  'use strict';

  const App = window.App;
  const { normalizeProduct, normalizeSettings } = App.model;
  const { StoreError } = App;

  // Librería oficial de Supabase, versión fija y verificada con SRI (si el archivo cambia, no se ejecuta).
  const SUPABASE_LIB = {
    src: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js',
    integrity: 'sha384-A97u3Qnt9GZHURO9YJZRe7VQgGUeFzcv6I1oIGnUTxQrCxnpQMwR0/G8F2zt9abZ'
  };
  const PHOTO_BUCKET = 'productos';
  const SETTINGS_ROW_ID = 1;
  const SAVE_ERROR = 'No se pudo guardar. Revisá la conexión e intentá de nuevo.';

  function loadLibrary() {
    if (window.supabase?.createClient) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SUPABASE_LIB.src;
      script.integrity = SUPABASE_LIB.integrity;
      script.crossOrigin = 'anonymous';
      script.onload = resolve;
      script.onerror = () => reject(new StoreError('No se pudo cargar Supabase'));
      document.head.appendChild(script);
    });
  }

  // --- conversión entre la app (camelCase) y las columnas de la tabla (snake_case) ---
  const toRow = (p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    old_price: p.oldPrice,
    category: p.category,
    description: p.desc,
    sizes: p.sizes,
    colors: p.colors,
    stock: p.stock,
    active: p.active,
    featured: p.featured,
    img: p.img,
    shape: p.shape,
    tone: p.tone,
    created_at: new Date(p.created).toISOString()
  });

  const fromRow = (row) => normalizeProduct({
    id: row.id,
    name: row.name,
    price: Number(row.price),
    oldPrice: row.old_price == null ? null : Number(row.old_price),
    category: row.category,
    desc: row.description,
    sizes: row.sizes,
    colors: row.colors,
    stock: row.stock,
    active: row.active,
    featured: row.featured,
    img: row.img,
    shape: row.shape,
    tone: row.tone,
    created: Date.parse(row.created_at)
  });

  /** Convierte "data:image/png;base64,..." en un Blob sin hacer pedidos de red. */
  function dataUrlToBlob(dataUrl) {
    const [header, base64] = dataUrl.split(',');
    const type = header.slice(5, header.indexOf(';'));
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    return new Blob([bytes], { type });
  }

  /** Throw con mensaje amable si Supabase devolvió un error. */
  function check({ data, error }, message = SAVE_ERROR) {
    if (error) throw new StoreError(message, error);
    return data;
  }

  function createSupabaseBackend({ supabaseUrl, supabaseAnonKey }) {
    let client = null;
    let session = null;
    let adminConfirmed = false;

    /** Sube la imagen si todavía es un data URL y devuelve su URL pública. */
    async function uploadIfNeeded(image, namePrefix) {
      if (!image || !image.startsWith('data:')) return image;
      const blob = dataUrlToBlob(image);
      const extension = blob.type === 'image/png' ? 'png' : 'jpg';
      const path = `${namePrefix}-${Date.now().toString(36)}.${extension}`;
      check(await client.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: blob.type, upsert: true }));
      return client.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
    }

    async function confirmAdmin() {
      const { data } = await client.rpc('is_admin');
      adminConfirmed = data === true;
      return adminConfirmed;
    }

    return {
      mode: 'cloud',

      async load() {
        if (!client) {
          await loadLibrary();
          client = window.supabase.createClient(supabaseUrl, supabaseAnonKey);
          session = (await client.auth.getSession()).data.session;
          if (session) await confirmAdmin();
          client.auth.onAuthStateChange((_event, nextSession) => {
            session = nextSession;
            if (!session) adminConfirmed = false;
          });
        }
        const [productsResult, settingsResult] = await Promise.all([
          client.from('products').select('*').order('created_at', { ascending: false }),
          client.from('settings').select('data').eq('id', SETTINGS_ROW_ID).maybeSingle()
        ]);
        const rows = check(productsResult, 'No se pudo cargar el catálogo');
        const settingsRow = check(settingsResult, 'No se pudo cargar el catálogo');
        return { products: (rows || []).map(fromRow), settings: normalizeSettings(settingsRow?.data || {}) };
      },

      // --- sesión de administración ---
      isAdmin() {
        return Boolean(session) && adminConfirmed;
      },
      async signIn(email, password) {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw new StoreError('Email o contraseña incorrectos', error);
        session = data.session;
        if (!(await confirmAdmin())) {
          await client.auth.signOut();
          session = null;
          throw new StoreError('Este usuario no es administrador de la tienda');
        }
      },
      async signOut() {
        await client.auth.signOut();
        session = null;
        adminConfirmed = false;
      },

      // --- escritura ---
      async saveProduct(product) {
        const toSave = { ...product, img: await uploadIfNeeded(product.img, product.id) };
        const row = check(await client.from('products').upsert(toRow(toSave)).select().single());
        return fromRow(row);
      },
      async deleteProduct(id) {
        check(await client.from('products').delete().eq('id', id), 'No se pudo eliminar. Revisá la conexión.');
      },
      async saveSettings(settings) {
        const { pin, ...publicSettings } = settings; // el PIN solo existe en el modo de prueba
        publicSettings.logo = await uploadIfNeeded(publicSettings.logo, 'logo');
        check(await client.from('settings').upsert({ id: SETTINGS_ROW_ID, data: publicSettings }));
        return normalizeSettings(publicSettings);
      }
      // Sin replaceAll: en la nube no se ofrece "Restaurar ejemplo" para no borrar datos reales.
    };
  }

  App.createSupabaseBackend = createSupabaseBackend;
})();

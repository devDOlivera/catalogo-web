/**
 * Punto único de acceso a los datos de la tienda.
 *
 * Elige el almacenamiento según js/config.js:
 *  - sin datos de Supabase -> modo de prueba (navegador)
 *  - con datos de Supabase -> modo nube
 *
 * Mantiene una copia en memoria para que las lecturas sean instantáneas.
 * Las lecturas devuelven copias, así ninguna vista puede modificar los datos por accidente.
 * Las escrituras son asíncronas y lanzan `StoreError` con un mensaje para mostrar si fallan.
 */
(() => {
  'use strict';

  const App = window.App;
  const { normalizeProduct, normalizeSettings, sampleProducts, DEFAULT_SETTINGS } = App.model;
  const { StoreError } = App;

  const config = window.CATALOGO_CONFIG || {};
  const useCloud = Boolean(config.supabaseUrl && config.supabaseAnonKey);
  const backend = useCloud ? App.createSupabaseBackend(config) : App.createLocalBackend();

  let products = [];
  let settings = normalizeSettings({});

  const copy = (product) => ({ ...product, sizes: [...product.sizes], colors: product.colors.map((c) => ({ ...c })) });

  /** Lista nueva con el producto reemplazado, o agregado al principio si es nuevo. */
  function withProduct(list, product) {
    const exists = list.some((p) => p.id === product.id);
    return exists ? list.map((p) => (p.id === product.id ? product : p)) : [product, ...list];
  }

  async function reload() {
    ({ products, settings } = await backend.load());
  }

  /** Ejecuta varias escrituras y avisa al final si alguna falló, sin cortar las demás. */
  async function saveMany(items, message) {
    let failures = 0;
    for (const item of items) {
      try { await store.saveProduct(item); } catch { failures += 1; }
    }
    if (failures) throw new StoreError(message);
  }

  const store = {
    mode: backend.mode,
    isCloud: useCloud,
    canResetDemo: typeof backend.replaceAll === 'function',

    init: reload,

    // --- lectura ---
    getSettings: () => ({ ...settings }),
    getProducts: () => products.map(copy),
    getProduct(id) {
      const product = products.find((p) => p.id === id);
      return product ? copy(product) : null;
    },

    // --- sesión de administración ---
    isAdmin: () => backend.isAdmin(),
    async signIn(email, password) {
      await backend.signIn(email, password, settings);
      if (useCloud) await reload(); // como admin también se ven los productos ocultos
    },
    async signOut() {
      await backend.signOut();
      if (useCloud) await reload();
    },

    // --- escritura ---
    async saveProduct(input) {
      const product = normalizeProduct(input);
      const saved = await backend.saveProduct(product, withProduct(products, product));
      products = withProduct(products, saved);
      return copy(saved);
    },
    async deleteProduct(id) {
      const next = products.filter((p) => p.id !== id);
      await backend.deleteProduct(id, next);
      products = next;
    },
    async saveSettings(changes) {
      settings = await backend.saveSettings(normalizeSettings({ ...settings, ...changes }));
    },
    addSampleProducts() {
      return saveMany(sampleProducts(), 'Algunos productos no se pudieron cargar');
    },

    // --- copias de seguridad ---
    exportAll: () => JSON.stringify({ settings, products }),

    /** En el modo de prueba reemplaza todo; en la nube agrega o actualiza sin borrar. */
    async importAll(json) {
      let data;
      try { data = JSON.parse(json); } catch { data = null; }
      if (!data || !Array.isArray(data.products)) throw new StoreError('El texto pegado no es una copia válida');

      const importedProducts = data.products.map(normalizeProduct);
      const importedSettings = normalizeSettings({ ...settings, ...(data.settings || {}) });

      if (store.canResetDemo) {
        await backend.replaceAll(importedProducts, importedSettings);
        await reload();
        return;
      }
      let failed = false;
      try { await store.saveSettings(importedSettings); } catch { failed = true; }
      try { await saveMany(importedProducts, ''); } catch { failed = true; }
      if (failed) throw new StoreError('Algunos datos no se pudieron importar');
    },

    /** Solo modo de prueba: vuelve a los productos y ajustes de ejemplo. */
    async resetDemo() {
      if (!store.canResetDemo) return;
      await backend.replaceAll(sampleProducts(), normalizeSettings(DEFAULT_SETTINGS));
      await reload();
    }
  };

  App.store = store;
})();

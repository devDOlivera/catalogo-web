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
  const {
    normalizeProduct, normalizeSettings, normalizeCategory, sampleProducts,
    DEFAULT_SETTINGS, DEFAULT_VARIANT_LABEL, SAMPLE_CATEGORIES
  } = App.model;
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

  // ---------- categorías ----------
  // Se guardan dentro de los ajustes (settings.categories), así no hace falta otra tabla.
  // Los productos guardan el NOMBRE de su categoría.

  /** Antes de existir la lista de categorías, las variantes se llamaban siempre "Talle". */
  const fallbackVariantLabel = () => (settings.categories ? DEFAULT_VARIANT_LABEL : 'Talle');

  /** Categorías configuradas, más las que usan productos y no están en la lista (datos anteriores o importados). */
  function categoryList() {
    const list = (settings.categories || []).map((c) => ({ ...c }));
    const known = new Set(list.map((c) => c.name));
    for (const product of products) {
      if (product.category && !known.has(product.category)) {
        known.add(product.category);
        list.push({ name: product.category, variantLabel: fallbackVariantLabel() });
      }
    }
    return list;
  }

  const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();

  /** Valida una categoría y que su nombre no esté repetido. */
  function validCategory(input, list, exceptName = null) {
    const category = normalizeCategory(input);
    if (!category.name) throw new StoreError('Escribí un nombre para la categoría');
    if (list.some((c) => c.name !== exceptName && sameName(c.name, category.name))) {
      throw new StoreError('Ya existe una categoría con ese nombre');
    }
    return category;
  }

  /** Cambia la categoría de varios productos (al renombrar o eliminar una categoría). */
  function moveProducts(fromName, toName) {
    const affected = products.filter((p) => p.category === fromName).map((p) => ({ ...p, category: toName }));
    return saveMany(affected, 'Algunos productos no se pudieron actualizar');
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

    // --- categorías ---
    getCategories() {
      return categoryList().map((c) => ({ ...c, count: products.filter((p) => p.category === c.name).length }));
    },
    /** Cómo se llaman las variantes (Talle, Tamaño...) de una categoría. */
    variantLabel(categoryName) {
      return categoryList().find((c) => c.name === categoryName)?.variantLabel || fallbackVariantLabel();
    },
    async addCategory(input) {
      const list = categoryList();
      const category = validCategory(input, list);
      await store.saveSettings({ categories: [...list, category] });
    },
    /** Renombra o cambia el nombre de las variantes. Los productos de la categoría se actualizan. */
    async updateCategory(currentName, input) {
      const list = categoryList();
      const category = validCategory(input, list, currentName);
      await store.saveSettings({ categories: list.map((c) => (c.name === currentName ? category : c)) });
      if (category.name !== currentName) await moveProducts(currentName, category.name);
    },
    /** Elimina la categoría; sus productos quedan "Sin categoría". */
    async deleteCategory(name) {
      await store.saveSettings({ categories: categoryList().filter((c) => c.name !== name) });
      await moveProducts(name, '');
    },
    /** Mueve una categoría hacia arriba (-1) o hacia abajo (+1) en el orden de la tienda. */
    async moveCategory(name, delta) {
      const list = categoryList();
      const from = list.findIndex((c) => c.name === name);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= list.length) return;
      [list[from], list[to]] = [list[to], list[from]];
      await store.saveSettings({ categories: list });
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
    async addSampleProducts() {
      const list = categoryList();
      const missing = SAMPLE_CATEGORIES.filter((s) => !list.some((c) => sameName(c.name, s.name)));
      if (missing.length) await store.saveSettings({ categories: [...list, ...missing] });
      await saveMany(sampleProducts(), 'Algunos productos no se pudieron cargar');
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
      await backend.replaceAll(sampleProducts(), normalizeSettings({ ...DEFAULT_SETTINGS, categories: SAMPLE_CATEGORIES }));
      await reload();
    }
  };

  App.store = store;
})();

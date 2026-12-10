/**
 * Almacenamiento "modo de prueba": guarda productos y ajustes en el navegador (localStorage).
 * Cada navegador tiene sus propios datos, así que solo sirve para probar o mostrar.
 *
 * Implementa la misma interfaz que el almacenamiento en Supabase (ver store.js).
 */
(() => {
  'use strict';

  const App = window.App;
  const { storage } = App.utils;
  const { normalizeProduct, normalizeSettings, sampleProducts } = App.model;
  const { StoreError } = App;

  // Claves usadas en localStorage. No cambiarlas: perderían los datos ya guardados.
  const KEYS = { products: 'cat.products.v1', settings: 'cat.settings.v1', adminSession: 'cat.admin' };

  const QUOTA_MESSAGE = 'No se pudo guardar: la foto es muy pesada o el navegador no tiene espacio';

  function writeOrThrow(key, value) {
    if (!storage.write(key, value)) throw new StoreError(QUOTA_MESSAGE);
  }

  function createLocalBackend() {
    return {
      mode: 'local',

      async load() {
        const saved = storage.read(KEYS.products, null);
        const products = Array.isArray(saved) ? saved.map(normalizeProduct) : sampleProducts();
        if (!Array.isArray(saved)) storage.write(KEYS.products, products);
        const settings = normalizeSettings(storage.read(KEYS.settings, {}));
        return { products, settings };
      },

      // --- sesión de administración (PIN de demostración, no es seguridad real) ---
      isAdmin() {
        try { return sessionStorage.getItem(KEYS.adminSession) === '1'; } catch { return false; }
      },
      async signIn(_email, pin, settings) {
        if (String(pin) !== String(settings.pin)) throw new StoreError('PIN incorrecto');
        try { sessionStorage.setItem(KEYS.adminSession, '1'); } catch { /* sesión solo en memoria */ }
      },
      async signOut() {
        try { sessionStorage.removeItem(KEYS.adminSession); } catch { /* nada que limpiar */ }
      },

      // --- escritura: recibe la lista completa ya actualizada ---
      async saveProduct(product, nextProducts) {
        writeOrThrow(KEYS.products, nextProducts);
        return product;
      },
      async deleteProduct(_id, nextProducts) {
        writeOrThrow(KEYS.products, nextProducts);
      },
      async saveSettings(settings) {
        writeOrThrow(KEYS.settings, settings);
        return settings;
      },
      async replaceAll(products, settings) {
        writeOrThrow(KEYS.products, products);
        writeOrThrow(KEYS.settings, settings);
      }
    };
  }

  App.createLocalBackend = createLocalBackend;
})();

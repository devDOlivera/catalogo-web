/**
 * Arranque de la aplicación: carga los datos, aplica la identidad de la tienda
 * y conecta los elementos fijos de la página (búsqueda, carrito, teclado).
 */
(() => {
  'use strict';

  const App = window.App;
  const { $ } = App.utils;
  const { html, render } = App.html;

  function updateCartBadge() {
    $('#cartCount').textContent = App.cart.count() || '';
  }

  // Búsqueda del encabezado: filtra el catálogo y, desde otra página, vuelve al catálogo.
  App.events.on('input', {
    q: (input) => {
      App.views.catalog.setQuery(input.value);
      if (App.router.isCatalog()) App.views.catalog.show();
      else App.router.go('tienda');
    }
  });

  function bindStaticElements() {
    $('#scrim').addEventListener('click', () => App.views.cartDrawer.close());
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      App.views.cartDrawer.close();
      App.ui.dismissDialog();
    });
    App.cart.onChange(updateCartBadge);
  }

  async function boot() {
    App.events.start();
    bindStaticElements();
    try {
      await App.store.init();
    } catch (error) {
      console.error(error);
      render($('#view'), html`<p class="empty">No se pudo cargar el catálogo. Revisá tu conexión y volvé a intentar.</p>`);
      return;
    }
    App.cart.prune();
    updateCartBadge();
    App.theme.applyStoreSettings();
    App.router.start();
  }

  boot();
})();

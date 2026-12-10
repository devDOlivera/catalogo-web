/**
 * Navegación por la parte "#..." de la dirección:
 *   (vacío) o #tienda  -> catálogo
 *   #p-<id>            -> detalle del producto
 *   #admin             -> administración
 */
(() => {
  'use strict';

  const App = window.App;
  const { $ } = App.utils;

  const PRODUCT_PREFIX = 'p-';

  const currentRoute = () => location.hash.slice(1);

  function show() {
    const route = currentRoute();
    const inAdmin = route === 'admin';
    $('#searchBox').style.visibility = inAdmin ? 'hidden' : 'visible';

    if (inAdmin) App.views.admin.show();
    else if (route.startsWith(PRODUCT_PREFIX)) App.views.product.show(route.slice(PRODUCT_PREFIX.length));
    else App.views.catalog.show();
  }

  /** Va a una ruta; si ya estamos ahí, vuelve a dibujarla. */
  function go(route) {
    if (currentRoute() === route) show();
    else location.hash = route;
  }

  function start() {
    window.addEventListener('hashchange', () => {
      show();
      window.scrollTo(0, 0);
    });
    show();
  }

  const isCatalog = () => {
    const route = currentRoute();
    return route !== 'admin' && !route.startsWith(PRODUCT_PREFIX);
  };

  App.router = { start, go, show, isCatalog };
})();

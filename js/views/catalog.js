/**
 * Vista principal de la tienda: encabezado, categorías, orden y grilla de productos.
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, render } = App.html;
  const { $, safeColor } = App.utils;
  const { money } = App.theme;
  const { productMedia, mediaBackground } = App.garment;

  const ALL = 'Todo';
  const SORT_OPTIONS = [
    { value: 'featured', label: 'Destacados', compare: (a, b) => (b.featured - a.featured) || (b.created - a.created) },
    { value: 'newest', label: 'Más nuevos', compare: (a, b) => b.created - a.created },
    { value: 'cheapest', label: 'Menor precio', compare: (a, b) => a.price - b.price },
    { value: 'priciest', label: 'Mayor precio', compare: (a, b) => b.price - a.price }
  ];

  const state = { query: '', category: ALL, sort: 'featured' };

  const discountPercent = (p) => (p.oldPrice > p.price ? Math.round(100 - (p.price / p.oldPrice) * 100) : 0);

  function matchesQuery(product, query) {
    if (!query) return true;
    return `${product.name} ${product.category} ${product.desc}`.toLowerCase().includes(query);
  }

  function productCard(product) {
    const discount = discountPercent(product);
    let badge = '';
    if (product.stock <= 0) badge = html`<span class="tag out">Sin stock</span>`;
    else if (discount) badge = html`<span class="tag">${discount}% off</span>`;

    return html`
      <a class="card" href="#p-${product.id}">
        <div class="ph" ${mediaBackground(product)}>${productMedia(product)}${badge}</div>
        <div class="price"><b>${money(product.price)}</b>${discount ? html`<s>${money(product.oldPrice)}</s>` : ''}</div>
        <h3>${product.name}</h3>
        ${product.colors.length > 1 ? html`<div class="dots">${product.colors.map((c) =>
          html`<i style="background:${safeColor(c.h)}" title="${c.n}"></i>`)}</div>` : ''}
      </a>`;
  }

  function show() {
    const settings = App.store.getSettings();
    const visible = App.store.getProducts().filter((p) => p.active);
    // Las categorías salen en el orden definido por el admin, y solo si tienen productos visibles.
    const categories = [ALL, ...App.store.getCategories()
      .map((c) => c.name)
      .filter((name) => visible.some((p) => p.category === name))];
    if (!categories.includes(state.category)) state.category = ALL;

    const query = state.query.trim().toLowerCase();
    const sort = SORT_OPTIONS.find((o) => o.value === state.sort) || SORT_OPTIONS[0];
    const list = visible
      .filter((p) => (state.category === ALL || p.category === state.category) && matchesQuery(p, query))
      .sort(sort.compare);

    let emptyMessage = 'Todavía no hay productos cargados.';
    if (visible.length) emptyMessage = query ? `No encontramos productos para “${state.query}”.` : 'No encontramos productos.';

    render($('#view'), html`
      <section class="hello">
        <div><h1>${settings.name}</h1><p>${settings.tagline}</p></div>
        <select class="sortsel" id="sort" aria-label="Ordenar">
          ${SORT_OPTIONS.map((o) => html`<option value="${o.value}" ${o.value === sort.value ? 'selected' : ''}>${o.label}</option>`)}
        </select>
      </section>
      <nav class="chips" aria-label="Categorías">
        ${categories.map((c) => html`<button class="chip" data-action="catalog-category" data-category="${c}" aria-pressed="${c === state.category}">${c}</button>`)}
      </nav>
      ${list.length
        ? html`<section class="grid">${list.map(productCard)}</section>`
        : html`<p class="empty">${emptyMessage}</p>`}`);
  }

  App.events.on('click', {
    'catalog-category': (button) => { state.category = button.dataset.category; show(); }
  });
  App.events.on('change', {
    sort: (select) => { state.sort = select.value; show(); }
  });

  App.views.catalog = {
    show,
    /** La búsqueda del encabezado llama a esto en cada tecla. */
    setQuery(query) { state.query = query; }
  };
})();

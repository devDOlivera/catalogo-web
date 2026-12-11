/**
 * Detalle de un producto: foto, precio, descripción, color, variante (talle, tamaño...),
 * cantidad y botón de compra. El nombre de la variante lo define la categoría.
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, render } = App.html;
  const { $, safeColor } = App.utils;
  const { money } = App.theme;
  const { productMedia, mediaBackground } = App.garment;
  const { icons, toast } = App.ui;

  const LOW_STOCK = 5;

  /** Lo que el cliente eligió. Se reinicia al cambiar de producto. */
  const selection = { productId: null, size: '', color: '', qty: 1 };

  const colorHex = (product, colorName) => product.colors.find((c) => c.n === colorName)?.h || product.tone;

  function stockText(stock) {
    if (stock <= 0) return 'Sin stock por el momento.';
    if (stock <= LOW_STOCK) return `¡Últimas ${stock} unidades!`;
    return 'Stock disponible';
  }

  function optionsBlock(product, variantLabel) {
    const colors = product.colors.length ? html`
      <div class="opt">
        <label class="t">Color: <span class="sel-value">${selection.color}</span></label>
        <div class="opts">${product.colors.map((c) => html`
          <button class="o" data-action="product-color" data-value="${c.n}" aria-pressed="${c.n === selection.color}">
            <i style="background:${safeColor(c.h)}"></i>${c.n}</button>`)}</div>
      </div>` : '';
    const sizes = product.sizes.length ? html`
      <div class="opt">
        <label class="t">${variantLabel}</label>
        <div class="opts">${product.sizes.map((s) => html`
          <button class="o" data-action="product-size" data-value="${s}" aria-pressed="${s === selection.size}">${s}</button>`)}</div>
      </div>` : '';
    return html`${colors}${sizes}`;
  }

  function show(productId) {
    const product = App.store.getProduct(productId);
    const view = $('#view');

    if (!product || !product.active) {
      render(view, html`<a class="back" href="#tienda">${icons.back} Volver</a>
        <p class="empty">Este producto ya no está disponible.</p>`);
      return;
    }
    if (selection.productId !== productId) {
      Object.assign(selection, { productId, size: '', color: product.colors[0]?.n || '', qty: 1 });
    }

    const tone = colorHex(product, selection.color);
    const variantLabel = App.store.variantLabel(product.category);
    const outOfStock = product.stock <= 0;
    const needsSize = product.sizes.length > 0 && !selection.size;
    let buttonLabel = 'Agregar al carrito';
    if (outOfStock) buttonLabel = 'Sin stock';
    else if (needsSize) buttonLabel = `Elegí ${variantLabel.toLowerCase()}`;

    render(view, html`
      <a class="back" href="#tienda">${icons.back} Volver al catálogo</a>
      <section class="detail">
        <div class="ph" ${mediaBackground(product, tone)}>${productMedia(product, tone)}</div>
        <div class="info">
          <div class="cat">${product.category}</div>
          <h1>${product.name}</h1>
          <div class="price"><b>${money(product.price)}</b>${product.oldPrice > product.price ? html`<s>${money(product.oldPrice)}</s>` : ''}</div>
          <p class="desc">${product.desc}</p>
          ${optionsBlock(product, variantLabel)}
          <div class="buy">
            <div class="qty">
              <button data-action="product-qty" data-delta="-1" aria-label="Restar">−</button>
              <span>${selection.qty}</span>
              <button data-action="product-qty" data-delta="1" aria-label="Sumar">+</button>
            </div>
            <button class="btn accent grow" data-action="product-add" ${outOfStock || needsSize ? 'disabled' : ''}>${buttonLabel}</button>
          </div>
          <div class="stock">${stockText(product.stock)}</div>
          <div class="facts">
            <div><span>Categoría</span>${product.category || '-'}</div>
            ${product.sizes.length ? html`<div><span>${variantLabel}</span>${product.sizes.join(', ')}</div>` : ''}
            <div><span>Forma de compra</span>Pedido por WhatsApp</div>
          </div>
        </div>
      </section>`);
  }

  const refresh = () => show(selection.productId);

  App.events.on('click', {
    'product-color': (button) => { selection.color = button.dataset.value; refresh(); },
    'product-size': (button) => { selection.size = button.dataset.value; refresh(); },
    'product-qty': (button) => {
      const product = App.store.getProduct(selection.productId);
      if (!product) return;
      const next = selection.qty + Number(button.dataset.delta);
      selection.qty = Math.min(Math.max(1, next), Math.max(1, product.stock));
      refresh();
    },
    'product-add': () => {
      const added = App.cart.add(selection.productId, selection.size, selection.color, selection.qty);
      if (!added) { toast('No hay más stock disponible'); return; }
      toast('Agregado al carrito');
      App.views.cartDrawer.open();
    }
  });

  App.views.product = { show };
})();

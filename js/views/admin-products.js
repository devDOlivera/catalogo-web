/**
 * Administración de productos: listado con búsqueda y formulario de alta/edición.
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, render } = App.html;
  const { $, $$, parseNumber, clampInt, resizeImage, safeColor } = App.utils;
  const { money } = App.theme;
  const { productMedia, mediaBackground, SHAPE_LABELS } = App.garment;
  const { icons, toast, confirmDialog } = App.ui;
  const { blankProduct, LIMITS } = App.model;

  const PHOTO_MAX_SIDE = 900;
  const VARIANT_PRESETS = [
    { label: 'XS a XXL', value: 'XS, S, M, L, XL, XXL' },
    { label: '36 a 46', value: '36, 38, 40, 42, 44, 46' },
    { label: 'Chico, mediano, grande', value: 'Chico, Mediano, Grande' },
    { label: 'Sin variantes', value: '' }
  ];

  /** query: texto de búsqueda. draft: producto que se está editando, o null si se ve el listado. */
  const state = { query: '', draft: null };
  let container = null;

  const rerender = () => App.views.admin.show();

  // ---------- listado ----------

  function productRow(p) {
    return html`
      <tr>
        <td class="th"><div class="thumb" ${mediaBackground(p)}>${productMedia(p)}</div></td>
        <td><b>${p.name}</b><br><small class="muted">${p.category || 'Sin categoría'}</small></td>
        <td class="n">${money(p.price)}</td>
        <td class="n">${p.stock} u.</td>
        <td><span class="pill ${p.active ? 'on' : ''}">${p.active ? 'Visible' : 'Oculto'}</span></td>
        <td><div class="acts">
          <button class="iconbtn" data-action="product-edit" data-id="${p.id}" aria-label="Editar ${p.name}">${icons.edit}</button>
          <button class="iconbtn" data-action="product-delete" data-id="${p.id}" aria-label="Eliminar ${p.name}">${icons.trash}</button>
        </div></td>
      </tr>`;
  }

  function listTemplate() {
    const query = state.query.toLowerCase();
    const list = App.store.getProducts().filter((p) => !query || `${p.name}${p.category}`.toLowerCase().includes(query));

    const emptyState = App.store.isCloud
      ? html`<p class="empty">No hay productos. Creá el primero con “Nuevo producto” o empezá con los de ejemplo.<br><br>
          <button class="btn ghost" data-action="samples-load">Cargar productos de ejemplo</button></p>`
      : html`<p class="empty">No hay productos. Creá el primero con “Nuevo producto”.</p>`;

    return html`
      <div class="panel">
        <div class="ahead">
          <label class="search">${icons.search}<input id="aq" type="search" placeholder="Buscar en el catálogo" value="${state.query}" aria-label="Buscar"></label>
          <button class="btn accent" data-action="product-new">${icons.plus} Nuevo producto</button>
        </div>
        ${list.length ? html`
          <table class="stack">
            <thead><tr><th></th><th>Producto</th><th class="n">Precio</th><th class="n">Stock</th><th>Estado</th><th></th></tr></thead>
            <tbody>${list.map(productRow)}</tbody>
          </table>` : emptyState}
      </div>`;
  }

  // ---------- formulario ----------

  function colorRow(color) {
    return html`
      <div class="crow">
        <input class="color-name" placeholder="Nombre del color" value="${color.n}" aria-label="Nombre del color" maxlength="${LIMITS.colorName}">
        <input type="color" value="${safeColor(color.h, '#cccccc')}" aria-label="Color">
        <button type="button" class="iconbtn" data-action="color-remove" aria-label="Quitar color">${icons.trash}</button>
      </div>`;
  }

  function formTemplate(p) {
    const categories = App.store.getCategories();
    const variantLabel = App.store.variantLabel(p.category);
    return html`
      <form class="panel" id="pform" novalidate>
        <div class="ahead"><b>${p.id ? 'Editar producto' : 'Nuevo producto'}</b>
          <button type="button" class="btn ghost" data-action="form-cancel">Volver al listado</button></div>
        <div class="form">
          <div class="col">
            <div class="field"><label for="f-name">Nombre *</label>
              <input id="f-name" value="${p.name}" required maxlength="${LIMITS.name}"></div>
            <div class="row2">
              <div class="field"><label for="f-price">Precio *</label>
                <input id="f-price" inputmode="decimal" value="${p.price}"></div>
              <div class="field"><label for="f-old">Precio anterior (opcional)</label>
                <input id="f-old" inputmode="decimal" value="${p.oldPrice || ''}" placeholder="Para mostrar descuento"></div>
            </div>
            <div class="row2">
              <div class="field"><label for="f-cat">Categoría</label>
                <select id="f-cat">
                  <option value="">Sin categoría</option>
                  ${categories.map((c) => html`<option value="${c.name}" ${c.name === p.category ? 'selected' : ''}>${c.name}</option>`)}
                </select>
                <p class="note">Las categorías se crean y editan en la pestaña Categorías.</p></div>
              <div class="field"><label for="f-stock">Stock</label>
                <input id="f-stock" type="number" min="0" value="${p.stock}"></div>
            </div>
            <div class="field"><label for="f-desc">Descripción</label>
              <textarea id="f-desc" rows="4" maxlength="${LIMITS.desc}">${p.desc}</textarea></div>
            <div class="field"><label for="f-sizes"><span id="f-variant-label">${variantLabel}</span> (variantes separadas por coma, vacío si no aplica)</label>
              <input id="f-sizes" value="${p.sizes.join(', ')}" placeholder="S, M, L, XL">
              <div class="opts">${VARIANT_PRESETS.map((s) =>
                html`<button type="button" class="o" data-action="size-preset" data-value="${s.value}">${s.label}</button>`)}</div></div>
            <div class="field"><label>Colores (opcional)</label>
              <div class="colors" id="f-colors">${p.colors.map(colorRow)}</div>
              <div><button type="button" class="btn ghost" data-action="color-add">${icons.plus} Agregar color</button></div></div>
            <label class="check"><input type="checkbox" id="f-active" ${p.active ? 'checked' : ''}> Visible en la tienda</label>
            <label class="check"><input type="checkbox" id="f-feat" ${p.featured ? 'checked' : ''}> Destacado (aparece primero)</label>
          </div>
          <div class="col">
            <label class="upl" for="f-img" ${mediaBackground(p)}>${productMedia(p)}<span>${p.img ? 'Cambiar foto' : 'Subir foto'}</span></label>
            <input type="file" id="f-img" accept="image/*" hidden>
            ${p.img ? html`<button type="button" class="btn ghost" data-action="image-remove">Quitar foto</button>` : ''}
            <div class="field"><label for="f-shape">Dibujo si no hay foto</label>
              <select id="f-shape">${Object.entries(SHAPE_LABELS).map(([value, label]) =>
                html`<option value="${value}" ${p.shape === value ? 'selected' : ''}>${label}</option>`)}</select></div>
            <p class="note">La foto se achica automáticamente. Formato vertical 4:5 queda mejor.</p>
          </div>
        </div>
        <div class="fbar">
          ${p.id ? html`<button type="button" class="btn ghost push-left" data-action="product-delete" data-id="${p.id}">${icons.trash} Eliminar</button>` : ''}
          <button type="button" class="btn ghost" data-action="form-cancel">Cancelar</button>
          <button class="btn accent" id="saveProduct">Guardar producto</button>
        </div>
      </form>`;
  }

  /** Copia lo escrito en el formulario al borrador (antes de redibujar o guardar). */
  function readForm() {
    const draft = state.draft;
    draft.name = $('#f-name').value.trim();
    draft.price = parseNumber($('#f-price').value);
    draft.oldPrice = parseNumber($('#f-old').value) || null;
    draft.category = $('#f-cat').value.trim();
    draft.stock = clampInt($('#f-stock').value, 0, LIMITS.stock);
    draft.desc = $('#f-desc').value.trim();
    draft.sizes = $('#f-sizes').value.split(',').map((s) => s.trim()).filter(Boolean);
    draft.colors = $$('#f-colors .crow')
      .map((row) => ({ n: $('.color-name', row).value.trim(), h: $('input[type=color]', row).value }))
      .filter((c) => c.n);
    draft.active = $('#f-active').checked;
    draft.featured = $('#f-feat').checked;
    draft.shape = $('#f-shape').value;
    draft.tone = draft.colors[0]?.h || draft.tone || '#9a9a9a';
    return draft;
  }

  // ---------- vista ----------

  function show(target) {
    container = target;
    render(container, state.draft ? formTemplate(state.draft) : listTemplate());
  }

  function openForm(product) {
    state.draft = product;
    rerender();
    window.scrollTo(0, 0);
  }

  async function deleteProduct(id) {
    const product = App.store.getProduct(id);
    if (!product) return;
    const confirmed = await confirmDialog({
      title: 'Eliminar producto',
      text: `¿Seguro que querés eliminar “${product.name}”? No se puede deshacer.`,
      ok: 'Eliminar',
      danger: true
    });
    if (!confirmed) return;
    await App.store.deleteProduct(id);
    App.cart.removeProduct(id);
    state.draft = null;
    rerender();
    toast('Producto eliminado');
  }

  async function loadSamples() {
    const confirmed = await confirmDialog({
      title: 'Cargar productos de ejemplo',
      text: 'Se agregan 8 prendas de ejemplo al catálogo. Después podés editarlas o borrarlas.',
      ok: 'Cargar'
    });
    if (!confirmed) return;
    toast('Cargando…');
    try {
      await App.store.addSampleProducts();
      toast('Productos de ejemplo cargados');
    } finally {
      rerender();
    }
  }

  App.events.on('click', {
    'product-new': () => openForm(blankProduct()),
    'product-edit': (button) => openForm(App.store.getProduct(button.dataset.id)),
    'product-delete': (button) => deleteProduct(button.dataset.id),
    'form-cancel': () => { state.draft = null; rerender(); },
    'size-preset': (button) => { $('#f-sizes').value = button.dataset.value; },
    'color-add': () => {
      $('#f-colors').insertAdjacentHTML('beforeend', String(colorRow({ n: '', h: '#cccccc' })));
      $('#f-colors .crow:last-child input').focus();
    },
    'color-remove': (button) => button.closest('.crow').remove(),
    'image-remove': () => { readForm(); state.draft.img = null; rerender(); },
    'samples-load': loadSamples
  });

  App.events.on('input', {
    aq: (input) => {
      state.query = input.value;
      const caret = input.selectionStart;
      rerender();
      const search = $('#aq');
      search.focus();
      search.setSelectionRange(caret, caret);
    }
  });

  App.events.on('change', {
    'f-img': async (input) => {
      const file = input.files[0];
      if (!file) return;
      readForm();
      try {
        state.draft.img = await resizeImage(file, PHOTO_MAX_SIDE);
      } catch {
        toast('No se pudo leer la imagen');
        return;
      }
      rerender();
    },
    // El nombre de las variantes cambia según la categoría elegida.
    'f-cat': (select) => { $('#f-variant-label').textContent = App.store.variantLabel(select.value); },
    'f-shape': () => {
      if (state.draft.img) return; // con foto, la ilustración no se ve
      readForm();
      rerender();
    }
  });

  App.events.on('submit', {
    pform: async () => {
      const product = readForm();
      if (!product.name) { toast('Falta el nombre'); $('#f-name').focus(); return; }
      if (!(product.price > 0)) { toast('Falta el precio'); $('#f-price').focus(); return; }

      const button = $('#saveProduct');
      button.disabled = true;
      button.textContent = 'Guardando…';
      try {
        await App.store.saveProduct(product);
      } catch (error) {
        button.disabled = false;
        button.textContent = 'Guardar producto';
        throw error;
      }
      state.draft = null;
      rerender();
      toast('Producto guardado');
    }
  });

  App.views.adminProducts = { show, closeForm: () => { state.draft = null; } };
})();

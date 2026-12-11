/**
 * Administración de categorías: crear, renombrar, ordenar y eliminar.
 * Cada categoría define cómo se llaman las variantes de sus productos (Talle, Tamaño, Medida...).
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, render } = App.html;
  const { $ } = App.utils;
  const { icons, toast, confirmDialog } = App.ui;
  const { LIMITS, VARIANT_LABEL_SUGGESTIONS, DEFAULT_VARIANT_LABEL } = App.model;

  /** editing: nombre de la categoría que se está editando, o null. */
  const state = { editing: null };

  const rerender = () => App.views.admin.show();

  const productCount = (count) => (count === 1 ? '1 producto' : `${count} productos`);

  /** Campos de nombre y de variante; se usan para crear y para editar. */
  function fields(prefix, category = { name: '', variantLabel: '' }) {
    return html`
      <div class="field"><label for="${prefix}-name">Nombre</label>
        <input id="${prefix}-name" value="${category.name}" maxlength="${LIMITS.category}" placeholder="Ej: Remeras, Bebidas, Accesorios" required></div>
      <div class="field"><label for="${prefix}-label">Nombre de las variantes</label>
        <input id="${prefix}-label" list="variant-labels" value="${category.variantLabel}" maxlength="${LIMITS.variantLabel}" placeholder="${DEFAULT_VARIANT_LABEL}"></div>`;
  }

  function categoryRow(category, index, total) {
    if (state.editing === category.name) {
      return html`
        <li class="cat-row">
          <form class="cat-edit" id="categoryEditForm" data-name="${category.name}">
            ${fields('ce', category)}
            <div class="acts">
              <button type="button" class="btn ghost" data-action="category-cancel">Cancelar</button>
              <button class="btn accent">Guardar</button>
            </div>
          </form>
        </li>`;
    }
    return html`
      <li class="cat-row">
        <div class="cat-info">
          <b>${category.name}</b>
          <small class="muted">${productCount(category.count)} · Variantes: ${category.variantLabel}</small>
        </div>
        <div class="acts">
          <button class="iconbtn" data-action="category-move" data-name="${category.name}" data-delta="-1" aria-label="Subir ${category.name}" ${index === 0 ? 'disabled' : ''}>${icons.up}</button>
          <button class="iconbtn" data-action="category-move" data-name="${category.name}" data-delta="1" aria-label="Bajar ${category.name}" ${index === total - 1 ? 'disabled' : ''}>${icons.down}</button>
          <button class="iconbtn" data-action="category-edit" data-name="${category.name}" aria-label="Editar ${category.name}">${icons.edit}</button>
          <button class="iconbtn" data-action="category-delete" data-name="${category.name}" aria-label="Eliminar ${category.name}">${icons.trash}</button>
        </div>
      </li>`;
  }

  function show(container) {
    const categories = App.store.getCategories();
    render(container, html`
      <datalist id="variant-labels">${VARIANT_LABEL_SUGGESTIONS.map((label) => html`<option value="${label}">`)}</datalist>
      <div class="panel">
        <form class="cat-new" id="categoryNewForm">
          ${fields('cn')}
          <button class="btn accent">${icons.plus} Agregar</button>
        </form>
        <p class="note cat-help">El orden de esta lista es el orden en que se ven las categorías en la tienda.
          Las variantes son las opciones que elige el cliente, por ejemplo talles en ropa o tamaños en bebidas.</p>
        ${categories.length
          ? html`<ul class="cat-list">${categories.map((c, i) => categoryRow(c, i, categories.length))}</ul>`
          : html`<p class="empty">Todavía no hay categorías. Creá la primera arriba.</p>`}
      </div>`);
    if (state.editing) $('#ce-name')?.focus();
  }

  const readFields = (prefix) => ({ name: $(`#${prefix}-name`).value, variantLabel: $(`#${prefix}-label`).value });

  App.events.on('click', {
    'category-edit': (button) => { state.editing = button.dataset.name; rerender(); },
    'category-cancel': () => { state.editing = null; rerender(); },
    'category-move': async (button) => {
      await App.store.moveCategory(button.dataset.name, Number(button.dataset.delta));
      rerender();
    },
    'category-delete': async (button) => {
      const { name } = button.dataset;
      const category = App.store.getCategories().find((c) => c.name === name);
      if (!category) return;
      const confirmed = await confirmDialog({
        title: 'Eliminar categoría',
        text: category.count
          ? `“${name}” tiene ${productCount(category.count)}. No se borran: quedan sin categoría.`
          : `¿Eliminar “${name}”?`,
        ok: 'Eliminar',
        danger: true
      });
      if (!confirmed) return;
      try {
        await App.store.deleteCategory(name);
        toast('Categoría eliminada');
      } finally {
        rerender();
      }
    }
  });

  App.events.on('submit', {
    categoryNewForm: async () => {
      await App.store.addCategory(readFields('cn'));
      rerender();
      toast('Categoría agregada');
      $('#cn-name').focus();
    },
    categoryEditForm: async (form) => {
      try {
        await App.store.updateCategory(form.dataset.name, readFields('ce'));
        state.editing = null;
        toast('Categoría guardada');
      } finally {
        if (!state.editing) rerender();
      }
    }
  });

  App.views.adminCategories = { show, reset: () => { state.editing = null; } };
})();

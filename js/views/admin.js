/**
 * Panel de administración: inicio de sesión y pestañas (Productos / Categorías / Ajustes).
 * El contenido de cada pestaña está en admin-products.js, admin-categories.js y admin-settings.js.
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, render } = App.html;
  const { $ } = App.utils;
  const { icons } = App.ui;

  const TABS = [
    { id: 'productos', label: 'Productos' },
    { id: 'categorias', label: 'Categorías' },
    { id: 'ajustes', label: 'Ajustes de la tienda' }
  ];
  const state = { tab: 'productos' };

  function loginForm() {
    const credentials = App.store.isCloud
      ? html`
        <p class="note">Ingresá con el usuario administrador de la tienda.</p>
        <div class="field"><label for="email">Email</label><input id="email" type="email" autocomplete="username" required></div>
        <div class="field"><label for="pin">Contraseña</label><input id="pin" type="password" autocomplete="current-password" required></div>`
      : html`
        <p class="note">Ingresá el PIN para administrar el catálogo. PIN de demostración: 1234.</p>
        <div class="field"><label for="pin">PIN</label><input id="pin" type="password" inputmode="numeric" autocomplete="current-password"></div>`;

    render($('#view'), html`
      <form class="login" id="loginForm">
        <h1>Administración</h1>
        ${credentials}
        <button class="btn accent">Ingresar</button>
        <a class="back" href="#tienda">${icons.back} Volver a la tienda</a>
      </form>`);
    (App.store.isCloud ? $('#email') : $('#pin')).focus();
  }

  function show() {
    if (!App.store.isAdmin()) { loginForm(); return; }

    render($('#view'), html`
      <section class="adm">
        <h1>Panel de administración</h1>
        <div class="tabs">
          ${TABS.map((t) => html`<button class="chip" data-action="admin-tab" data-tab="${t.id}" aria-pressed="${state.tab === t.id}">${t.label}</button>`)}
          <button class="chip push-right" data-action="admin-logout">Salir</button>
        </div>
        <div id="admBody"></div>
      </section>`);

    const body = $('#admBody');
    const tabViews = {
      productos: App.views.adminProducts,
      categorias: App.views.adminCategories,
      ajustes: App.views.adminSettings
    };
    (tabViews[state.tab] || App.views.adminProducts).show(body);
  }

  App.events.on('click', {
    'admin-tab': (button) => {
      state.tab = button.dataset.tab;
      App.views.adminProducts.closeForm();
      App.views.adminCategories.reset();
      show();
    },
    'admin-logout': async () => {
      await App.store.signOut();
      App.router.go('tienda');
    }
  });

  App.events.on('submit', {
    loginForm: async (form) => {
      const button = $('button', form);
      button.disabled = true;
      try {
        const email = App.store.isCloud ? $('#email').value.trim() : '';
        await App.store.signIn(email, $('#pin').value);
        show();
      } catch (error) {
        button.disabled = false;
        $('#pin').select();
        throw error; // events.js muestra el mensaje
      }
    }
  });

  App.views.admin = { show };
})();

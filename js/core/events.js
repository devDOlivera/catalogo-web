/**
 * Manejo centralizado de eventos.
 *
 * En lugar de agregar escuchadores a cada botón (que se pierden al volver a dibujar),
 * la página tiene un solo escuchador por tipo de evento y cada vista registra lo que maneja:
 *
 *   events.on('click',  { 'cart-open': () => ... });     // botones con data-action="cart-open"
 *   events.on('input',  { 'b-name': (el) => ... });      // campos por su id
 *   events.on('change', { 'sort': (el) => ... });        // campos por su id
 *   events.on('submit', { 'loginForm': (form) => ... }); // formularios por su id
 */
(() => {
  'use strict';

  const App = window.App;

  const handlers = { click: {}, input: {}, change: {}, submit: {} };

  /** Registra manejadores. Un nombre repetido es un error de programación. */
  function on(type, map) {
    for (const [name, handler] of Object.entries(map)) {
      if (handlers[type][name]) throw new Error(`Manejador duplicado: ${type} ${name}`);
      handlers[type][name] = handler;
    }
  }

  /** Ejecuta un manejador y, si falla, lo informa sin romper la página. */
  async function run(handler, ...args) {
    try {
      await handler(...args);
    } catch (error) {
      if (!(error instanceof App.StoreError)) console.error(error); // los errores esperados solo se avisan
      App.ui.toast(error.userMessage || 'Ocurrió un error. Intentá de nuevo.');
    }
  }

  function start() {
    document.addEventListener('click', (event) => {
      const element = event.target.closest('[data-action]');
      const handler = element && handlers.click[element.dataset.action];
      if (handler) run(handler, element, event);
    });
    for (const type of ['input', 'change']) {
      document.addEventListener(type, (event) => {
        const handler = handlers[type][event.target.id];
        if (handler) run(handler, event.target, event);
      });
    }
    document.addEventListener('submit', (event) => {
      event.preventDefault(); // no hay servidor que reciba formularios: todo se maneja aquí
      const handler = handlers.submit[event.target.id];
      if (handler) run(handler, event.target, event);
    });
  }

  App.events = { on, start };
  App.views = {}; // cada archivo de js/views/ agrega aquí su vista
})();

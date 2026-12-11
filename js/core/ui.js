/**
 * Componentes de interfaz compartidos: aviso flotante (toast), diálogo de confirmación e íconos.
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, trusted, render } = App.html;
  const { $ } = App.utils;

  const TOAST_DURATION_MS = 2600;
  let toastTimer = null;

  /** Muestra un mensaje corto abajo de la pantalla. */
  function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove('on'), TOAST_DURATION_MS);
  }

  let closeOpenDialog = null;

  /**
   * Pide confirmación con un diálogo propio (el visor no permite `confirm()`).
   * @returns {Promise<boolean>} true si la persona acepta.
   */
  function confirmDialog({ title, text = '', ok = 'Aceptar', cancel = 'Cancelar', danger = false }) {
    closeOpenDialog?.(false);
    const overlay = $('#modal');
    const box = $('#mbox');

    render(box, html`
      <h3>${title}</h3>
      ${text ? html`<p>${text}</p>` : ''}
      <div class="acts">
        ${cancel ? html`<button class="btn ghost" data-answer="no">${cancel}</button>` : ''}
        <button class="btn ${danger ? 'danger' : 'accent'}" data-answer="yes">${ok}</button>
      </div>`);
    overlay.classList.add('on');
    $('[data-answer="yes"]', box).focus();

    return new Promise((resolve) => {
      const close = (answer) => {
        overlay.classList.remove('on');
        overlay.onclick = null;
        closeOpenDialog = null;
        resolve(answer);
      };
      closeOpenDialog = close;
      overlay.onclick = (event) => {
        const button = event.target.closest('[data-answer]');
        if (button) close(button.dataset.answer === 'yes');
        else if (event.target === overlay) close(false);
      };
    });
  }

  /** Cierra el diálogo abierto (por ejemplo al apretar Escape). */
  function dismissDialog() {
    closeOpenDialog?.(false);
  }

  /** Íconos SVG fijos de la interfaz. */
  const icons = {
    edit: trusted('<svg class="i" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>'),
    trash: trusted('<svg class="i" viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>'),
    back: trusted('<svg class="i" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>'),
    up: trusted('<svg class="i" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>'),
    down: trusted('<svg class="i" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'),
    plus: trusted('<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>'),
    search: trusted('<svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'),
    whatsapp: trusted('<svg class="i" viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c.3 2 2.2 4.2 4.5 4.8l1.2-1.2 1.8.9c-.3 1.2-1.3 1.8-2.4 1.6-3.1-.6-5.7-3.2-6.1-6.3-.1-1 .6-1.9 1.6-2.2l.9 1.8z"/></svg>')
  };

  App.ui = { toast, confirmDialog, dismissDialog, icons };
})();

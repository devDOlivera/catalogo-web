/**
 * Aplica la identidad de la tienda (nombre, logo, color principal) a la página
 * y ofrece el formato de precios con la moneda configurada.
 */
(() => {
  'use strict';

  const App = window.App;
  const { $, formatMoney, luminance, safeColor, safeImageUrl } = App.utils;

  /** Precio con el símbolo de moneda de la tienda. */
  const money = (amount) => formatMoney(amount, App.store.getSettings().currency);

  /** Primera letra del nombre, para el logo por defecto. */
  const initial = (name) => (name || '?').trim().charAt(0).toUpperCase();

  function applyStoreSettings() {
    const settings = App.store.getSettings();
    const accent = safeColor(settings.accent, '#ff5a36');
    const rootStyle = document.documentElement.style;

    rootStyle.setProperty('--accent', accent);
    rootStyle.setProperty('--on-accent', luminance(accent) > 0.6 ? '#141414' : '#ffffff');

    $('#storeName').textContent = settings.name;
    $('#footName').textContent = `© ${new Date().getFullYear()} ${settings.name}`;

    const logo = $('#logo');
    const logoUrl = safeImageUrl(settings.logo);
    logo.replaceChildren();
    if (logoUrl) {
      const image = new Image();
      image.src = logoUrl;
      image.alt = '';
      logo.appendChild(image);
    } else {
      logo.textContent = initial(settings.name);
    }
  }

  App.theme = { money, initial, applyStoreSettings };
})();

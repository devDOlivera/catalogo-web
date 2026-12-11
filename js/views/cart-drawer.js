/**
 * Panel lateral del carrito: líneas del pedido, datos del cliente y botón de WhatsApp.
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, render } = App.html;
  const { $ } = App.utils;
  const { money } = App.theme;
  const { productMedia, mediaBackground } = App.garment;
  const { icons, confirmDialog } = App.ui;
  const { cart } = App;

  const ASK_CLEAR_DELAY_MS = 800;
  const MIN_NAME_LENGTH = 2;

  /** Formas de entrega habilitadas en Ajustes. */
  function deliveryModes() {
    const settings = App.store.getSettings();
    return [
      settings.delivery && { value: 'envio', label: 'Envío' },
      settings.pickup && { value: 'retiro', label: 'Retiro' }
    ].filter(Boolean);
  }

  function lineTemplate(line, index) {
    const tone = line.product.colors.find((c) => c.n === line.color)?.h || line.product.tone;
    const variantLabel = App.store.variantLabel(line.product.category);
    const options = [line.size && `${variantLabel} ${line.size}`, line.color].filter(Boolean).join(' · ');
    return html`
      <div class="line">
        <div class="ph" ${mediaBackground(line.product, tone)}>${productMedia(line.product, tone)}</div>
        <div>
          <h4>${line.product.name}</h4><small>${options}</small>
          <div class="qty">
            <button data-action="cart-qty" data-index="${index}" data-delta="-1" aria-label="Restar">−</button>
            <span>${line.qty}</span>
            <button data-action="cart-qty" data-index="${index}" data-delta="1" aria-label="Sumar">+</button>
          </div>
        </div>
        <div class="line-end">
          <b class="nowrap">${money(line.product.price * line.qty)}</b><br>
          <button class="rm" data-action="cart-remove" data-index="${index}">Quitar</button>
        </div>
      </div>`;
  }

  function show() {
    const items = cart.items();
    const linesBox = $('#cartLines');
    const footer = $('#cartFoot');

    if (!items.length) {
      render(linesBox, html`<p class="empty">Tu carrito está vacío.<br>Agregá productos desde el catálogo.</p>`);
      render(footer, html`<button class="btn ghost" data-action="cart-close">Seguir comprando</button>`);
      return;
    }

    const { buyer } = cart;
    const modes = deliveryModes();
    if (!modes.some((m) => m.value === buyer.mode)) buyer.mode = modes[0]?.value || '';

    render(linesBox, items.map(lineTemplate));
    render(footer, html`
      <div class="total"><span>Total</span><span>${money(cart.total())}</span></div>
      <div class="field">
        <label for="b-name">Tu nombre</label>
        <input id="b-name" value="${buyer.name}" placeholder="Nombre y apellido" autocomplete="name" maxlength="80">
      </div>
      ${modes.length ? html`<div class="seg">${modes.map((m) =>
        html`<button class="o" data-action="cart-delivery" data-mode="${m.value}" aria-pressed="${buyer.mode === m.value}">${m.label}</button>`)}</div>` : ''}
      ${buyer.mode === 'envio' ? html`<div class="field">
        <input id="b-addr" value="${buyer.address}" placeholder="Dirección y localidad" autocomplete="street-address" aria-label="Dirección" maxlength="160">
      </div>` : ''}
      <div class="field">
        <input id="b-note" value="${buyer.note}" placeholder="Nota para la tienda (opcional)" aria-label="Nota" maxlength="300">
      </div>
      <a class="btn wa" id="waBtn" data-action="cart-send" target="_blank" rel="noopener noreferrer">${icons.whatsapp} Enviar pedido por WhatsApp</a>
      <p class="note" id="waNote"></p>`);
    updateSendButton();
  }

  /** Actualiza el enlace de WhatsApp sin volver a dibujar (para no perder el foco al escribir). */
  function updateSendButton() {
    const link = $('#waBtn');
    if (!link) return;
    const ready = cart.buyer.name.trim().length >= MIN_NAME_LENGTH;
    link.href = cart.whatsappUrl();
    link.setAttribute('aria-disabled', String(!ready));

    let note = 'Se abre WhatsApp con el pedido listo para enviar.';
    if (!ready) note = 'Escribí tu nombre para enviar el pedido.';
    else if (!App.store.getSettings().whatsapp) note = 'La tienda aún no cargó su número: WhatsApp te pedirá elegir el contacto.';
    $('#waNote').textContent = note;
  }

  function setOpen(isOpen) {
    const drawer = $('#drawer');
    drawer.classList.toggle('on', isOpen);
    drawer.setAttribute('aria-hidden', String(!isOpen));
    $('#scrim').classList.toggle('on', isOpen);
    if (isOpen) show();
  }

  App.events.on('click', {
    'cart-open': () => setOpen(true),
    'cart-close': () => setOpen(false),
    'cart-qty': (button) => { cart.changeQty(Number(button.dataset.index), Number(button.dataset.delta)); show(); },
    'cart-remove': (button) => { cart.remove(Number(button.dataset.index)); show(); },
    'cart-delivery': (button) => { cart.buyer.mode = button.dataset.mode; show(); },
    // El enlace abre WhatsApp solo; después preguntamos si vaciar el carrito.
    'cart-send': (link) => {
      if (link.getAttribute('aria-disabled') === 'true') return;
      setTimeout(async () => {
        const sent = await confirmDialog({
          title: '¿Enviaste el pedido?',
          text: 'Si ya lo mandaste por WhatsApp, podemos vaciar el carrito.',
          ok: 'Sí, vaciar carrito',
          cancel: 'Todavía no'
        });
        if (sent) { cart.clear(); setOpen(false); }
      }, ASK_CLEAR_DELAY_MS);
    }
  });

  App.events.on('input', {
    'b-name': (input) => { cart.buyer.name = input.value; updateSendButton(); },
    'b-addr': (input) => { cart.buyer.address = input.value; updateSendButton(); },
    'b-note': (input) => { cart.buyer.note = input.value; updateSendButton(); }
  });

  App.views.cartDrawer = { open: () => setOpen(true), close: () => setOpen(false) };
})();

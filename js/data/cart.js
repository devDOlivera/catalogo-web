/**
 * Carrito de compras y mensaje de WhatsApp.
 * El carrito vive en el navegador del cliente (localStorage); no se envía a ningún servidor.
 *
 * Cada línea del carrito es { id, size, color, qty } y se combina con el producto actual
 * al leerla, así siempre se usa el precio vigente.
 */
(() => {
  'use strict';

  const App = window.App;
  const { storage, digitsOnly } = App.utils;
  const { money } = App.theme;

  const CART_KEY = 'cat.cart.v1';

  let lines = storage.read(CART_KEY, []);
  if (!Array.isArray(lines)) lines = [];

  /** Datos que el cliente completa en el carrito (solo en memoria). */
  const buyer = { name: '', mode: '', address: '', note: '' };

  const listeners = new Set();
  function persist() {
    storage.write(CART_KEY, lines);
    listeners.forEach((listener) => listener());
  }

  /** Unidades de un producto en el carrito, sin contar una línea opcional. */
  const unitsOf = (productId, exceptLine = null) =>
    lines.filter((l) => l.id === productId && l !== exceptLine).reduce((sum, l) => sum + l.qty, 0);

  const cart = {
    /** Avisa cuando el carrito cambia (para actualizar el contador del encabezado). */
    onChange(listener) { listeners.add(listener); },

    /** Líneas con su producto. Ignora productos que ya no existen. */
    items() {
      return lines
        .map((line) => ({ ...line, product: App.store.getProduct(line.id) }))
        .filter((line) => line.product);
    },
    count: () => lines.reduce((sum, l) => sum + l.qty, 0),
    total() {
      return cart.items().reduce((sum, l) => sum + l.product.price * l.qty, 0);
    },

    /** Agrega respetando el stock. Devuelve false si no queda stock disponible. */
    add(productId, size, color, qty) {
      const product = App.store.getProduct(productId);
      if (!product) return false;
      const available = Math.max(0, product.stock - unitsOf(productId));
      const toAdd = Math.min(qty, available);
      if (!toAdd) return false;

      const existing = lines.find((l) => l.id === productId && l.size === size && l.color === color);
      if (existing) existing.qty += toAdd;
      else lines.push({ id: productId, size, color, qty: toAdd });
      persist();
      return true;
    },

    /** Suma o resta unidades de una línea; si llega a 0, la quita. */
    changeQty(index, delta) {
      const line = lines[index];
      if (!line) return;
      const product = App.store.getProduct(line.id);
      const max = product ? product.stock - unitsOf(line.id, line) : 0;
      line.qty = Math.min(line.qty + delta, max);
      if (line.qty < 1) lines.splice(index, 1);
      persist();
    },
    remove(index) {
      lines.splice(index, 1);
      persist();
    },
    removeProduct(productId) {
      lines = lines.filter((l) => l.id !== productId);
      persist();
    },
    clear() {
      lines = [];
      persist();
    },
    /** Quita líneas de productos que ya no existen. */
    prune() {
      lines = lines.filter((l) => App.store.getProduct(l.id));
      persist();
    },

    buyer,

    /** Texto del pedido listo para WhatsApp. */
    whatsappMessage() {
      const settings = App.store.getSettings();
      const items = cart.items();

      const itemLines = items.map((l) => {
        const variantLabel = App.store.variantLabel(l.product.category);
        const options = [l.size && `${variantLabel} ${l.size}`, l.color && `Color ${l.color}`].filter(Boolean).join(', ');
        return `• ${l.qty} x ${l.product.name}${options ? ` (${options})` : ''}: ${money(l.product.price * l.qty)}`;
      });

      let delivery = '';
      if (buyer.mode === 'envio') delivery = `Entrega: Envío a domicilio${buyer.address ? ` (${buyer.address})` : ''}`;
      if (buyer.mode === 'retiro') delivery = 'Entrega: Retiro en el local';

      return [
        `Hola ${settings.name}! Quiero hacer este pedido:`,
        '',
        ...itemLines,
        '',
        `Total: ${money(cart.total())}`,
        '',
        `Nombre: ${buyer.name}`,
        delivery,
        buyer.note && `Nota: ${buyer.note}`
      ].filter((line) => typeof line === 'string').join('\n').replace(/\n{3,}/g, '\n\n').trim();
    },

    /** Enlace wa.me. Sin número configurado, WhatsApp le pide al cliente elegir el contacto. */
    whatsappUrl() {
      const phone = digitsOnly(App.store.getSettings().whatsapp);
      return `https://wa.me/${phone}?text=${encodeURIComponent(cart.whatsappMessage())}`;
    }
  };

  App.cart = cart;
})();

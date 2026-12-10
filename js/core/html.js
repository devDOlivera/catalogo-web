/**
 * Plantillas HTML seguras.
 *
 * Todo el HTML de la app se arma con la etiqueta `html`:
 *
 *   html`<h1>${product.name}</h1>`
 *
 * Cada valor interpolado se ESCAPA automáticamente, así un nombre de producto como
 * `<script>` se muestra como texto y nunca se ejecuta (protección contra XSS).
 * Para insertar HTML que ya es seguro (otra plantilla `html` o un SVG propio) se usa
 * el resultado de `html` directamente o `trusted()`.
 *
 * Este es el primer archivo que se carga: crea el espacio de nombres global `window.App`.
 */
(() => {
  'use strict';

  const App = (window.App = window.App || {});

  /** Marca un texto como HTML seguro (no se vuelve a escapar). */
  class SafeHtml {
    constructor(value) { this.value = value; }
    toString() { return this.value; }
  }

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  /** Convierte cualquier valor en texto apto para HTML. */
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
  }

  /** Reglas de interpolación: listas se concatenan, null/undefined/false no muestran nada. */
  function toHtml(value) {
    if (value instanceof SafeHtml) return value.value;
    if (Array.isArray(value)) return value.map(toHtml).join('');
    if (value === null || value === undefined || value === false) return '';
    return escapeHtml(value);
  }

  /** Etiqueta de plantilla que escapa cada interpolación. */
  function html(strings, ...values) {
    let out = strings[0];
    values.forEach((value, i) => { out += toHtml(value) + strings[i + 1]; });
    return new SafeHtml(out);
  }

  /** Usar SOLO con HTML generado por la propia app (nunca con datos del usuario). */
  function trusted(markup) {
    return new SafeHtml(String(markup));
  }

  /** Reemplaza el contenido de un elemento por una plantilla. */
  function render(element, template) {
    element.innerHTML = toHtml(template);
  }

  App.html = { html, trusted, render, escapeHtml };
})();

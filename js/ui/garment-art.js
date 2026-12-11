/**
 * Imagen de un producto: la foto si existe o, si no, una ilustración genérica
 * (caja, bolsa, botella, taza o prendas) dibujada en SVG con el color del producto.
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, trusted } = App.html;
  const { safeColor, safeImageUrl } = App.utils;

  /** Siluetas en un lienzo de 200 x 250. La primera es el cuerpo; las demás, detalles más oscuros. */
  const SHAPES = {
    caja: [
      'M50 112 L130 132 L130 212 L50 192Z',
      'M130 132 L162 110 L162 190 L130 212Z',
      'M50 112 L82 90 L162 110 L130 132Z'
    ],
    bolsa: [
      'M45 92 L155 92 L165 214 L35 214Z',
      'M75 92 Q75 44 100 44 Q125 44 125 92 L115 92 Q115 56 100 56 Q85 56 85 92Z'
    ],
    botella: [
      'M88 30 L112 30 L112 64 Q140 80 140 110 L140 205 Q140 214 131 214 L69 214 Q60 214 60 205 L60 110 Q60 80 88 64Z',
      'M60 130 L140 130 L140 176 L60 176Z'
    ],
    taza: [
      'M50 92 L140 92 L134 200 Q132 212 120 212 L70 212 Q58 212 56 200Z',
      'M139 110 Q172 110 170 140 Q168 170 135 172 L136 158 Q156 156 157 140 Q158 124 138 124Z'
    ],
    remera: ['M72 52 L46 62 L22 100 L46 116 L60 102 L60 210 L140 210 L140 102 L154 116 L178 100 L154 62 L128 52 Q100 74 72 52Z'],
    buzo: [
      'M72 50 L46 60 L34 130 L30 190 L52 192 L60 120 L60 210 L140 210 L140 120 L148 192 L170 190 L166 130 L154 60 L128 50 Q100 72 72 50Z',
      'M72 50 Q76 20 100 20 Q124 20 128 50 Q100 72 72 50Z',
      'M76 160 L124 160 L132 192 L68 192Z'
    ],
    campera: [
      'M72 50 L46 60 L34 130 L30 190 L52 192 L60 120 L60 210 L140 210 L140 120 L148 192 L170 190 L166 130 L154 60 L128 50 L100 70Z',
      'M74 48 L100 72 L126 48 L118 36 L100 54 L82 36Z'
    ],
    pantalon: ['M64 34 L136 34 L144 216 L110 216 L100 96 L90 216 L56 216Z', 'M64 34 L136 34 L136.6 46 L63.4 46Z'],
    vestido: ['M84 34 L92 34 Q100 50 108 34 L116 34 L114 92 Q150 160 158 214 L42 214 Q50 160 86 92Z'],
    gorra: ['M48 150 Q48 86 100 86 Q152 86 152 150Z', 'M40 150 L176 150 Q188 160 170 167 L40 160Z']
  };

  /** Nombres para el selector del formulario. */
  const SHAPE_LABELS = {
    caja: 'Caja / producto', bolsa: 'Bolsa', botella: 'Botella', taza: 'Taza',
    remera: 'Remera', buzo: 'Buzo', campera: 'Campera',
    pantalon: 'Pantalón', vestido: 'Vestido', gorra: 'Gorra / accesorio'
  };

  let gradientCounter = 0;

  /** SVG del dibujo. El color se valida, así que el SVG es seguro. */
  function garmentSvg(shape, tone) {
    const color = safeColor(tone);
    const gradientId = `shade-${++gradientCounter}`;
    const parts = SHAPES[shape] || SHAPES.caja;

    const layers = parts.map((path, index) => `
      <path d="${path}" fill="${color}" stroke="#000" stroke-opacity=".1" stroke-width="1.2"/>
      ${index > 0 ? `<path d="${path}" fill="#000" opacity=".08"/>` : ''}
      <path d="${path}" fill="url(#${gradientId})"/>`).join('');
    const zipper = shape === 'campera'
      ? '<path d="M100 72 V210" stroke="#000" stroke-opacity=".3" stroke-width="2"/>'
      : '';

    return trusted(`<svg viewBox="0 0 200 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><linearGradient id="${gradientId}" x1="0" x2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".22"/>
        <stop offset=".55" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".2"/>
      </linearGradient></defs>
      <ellipse cx="100" cy="224" rx="62" ry="7" fill="#000" opacity=".08"/>
      ${layers}${zipper}
    </svg>`);
  }

  /**
   * Foto o ilustración del producto.
   * @param {object} product
   * @param {string} [tone] color a usar en la ilustración (por ejemplo, el color elegido)
   */
  function productMedia(product, tone) {
    const image = safeImageUrl(product.img);
    if (image) return html`<img src="${image}" alt="${product.name}" loading="lazy">`;
    return garmentSvg(product.shape, tone || product.tone);
  }

  /** Atributo style con el fondo suave detrás de la ilustración (vacío si hay foto). */
  function mediaBackground(product, tone) {
    if (safeImageUrl(product.img)) return '';
    const color = safeColor(tone || product.tone, '#999999');
    return trusted(`style="background:color-mix(in srgb, ${color} 13%, var(--soft))"`);
  }

  App.garment = { SHAPE_LABELS, garmentSvg, productMedia, mediaBackground };
})();

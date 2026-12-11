/**
 * Modelo de datos: forma de un producto y de los ajustes, valores por defecto,
 * validación y productos de ejemplo.
 *
 * Todo dato que entra o sale del almacenamiento pasa por `normalizeProduct` y
 * `normalizeSettings`, así la app siempre trabaja con valores del tipo correcto.
 *
 * @typedef {Object} Product
 * @property {string}  id
 * @property {string}  name
 * @property {number}  price
 * @property {?number} oldPrice   precio anterior para mostrar descuento
 * @property {string}  category
 * @property {string}  desc
 * @property {string[]} sizes  variantes (talles, tamaños, medidas...); el nombre lo define la categoría
 * @property {{n: string, h: string}[]} colors  nombre y color "#rrggbb"
 * @property {number}  stock
 * @property {boolean} active     visible en la tienda
 * @property {boolean} featured   aparece primero
 * @property {?string} img        URL de la foto (https o data URL)
 * @property {string}  shape      ilustración a usar si no hay foto
 * @property {string}  tone       color de la ilustración
 * @property {number}  created    fecha de creación (ms)
 *
 * @typedef {Object} Category      se guarda dentro de los ajustes de la tienda
 * @property {string} name
 * @property {string} variantLabel  cómo se llaman las variantes en esta categoría: Talle, Tamaño, Medida...
 */
(() => {
  'use strict';

  const App = window.App;
  const { cleanText, clampInt, safeColor, safeImageUrl, digitsOnly } = App.utils;

  const LIMITS = {
    name: 120, category: 60, desc: 2000, size: 12, sizes: 30, colorName: 40, colors: 20,
    stock: 1_000_000, price: 1_000_000_000, storeName: 80, tagline: 240, currency: 5, pin: 20,
    categories: 50, variantLabel: 30
  };

  const SHAPES = ['caja', 'bolsa', 'botella', 'taza', 'remera', 'buzo', 'campera', 'pantalon', 'vestido', 'gorra'];

  /** Nombre de las variantes cuando la categoría no dice otro. */
  const DEFAULT_VARIANT_LABEL = 'Opción';
  /** Sugerencias para el nombre de las variantes. */
  const VARIANT_LABEL_SUGGESTIONS = ['Talle', 'Tamaño', 'Medida', 'Capacidad', 'Presentación', 'Sabor', 'Modelo', 'Opción'];

  const DEFAULT_SETTINGS = Object.freeze({
    name: 'Bruma Indumentaria',
    tagline: 'Ropa simple para todos los días. Elegí, armá tu pedido y te lo confirmamos por WhatsApp.',
    whatsapp: '',       // código de país + área + número, sin + ni espacios. Ej: 5491122334455
    currency: '$',
    accent: '#ff5a36',
    logo: null,         // URL o data URL, o null para mostrar la inicial
    pin: '1234',        // solo modo de prueba
    delivery: true,     // ofrecer envío a domicilio
    pickup: true,       // ofrecer retiro en el local
    categories: null    // lista ordenada de categorías; null = todavía no se configuraron (datos anteriores)
  });

  const newProductId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const toPrice = (value) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.min(number, LIMITS.price) : 0;
  };

  /** Devuelve un producto válido a partir de cualquier objeto. */
  function normalizeProduct(input = {}) {
    const colors = (Array.isArray(input.colors) ? input.colors : [])
      .map((c) => ({ n: cleanText(c?.n, LIMITS.colorName), h: safeColor(c?.h, '#cccccc') }))
      .filter((c) => c.n)
      .slice(0, LIMITS.colors);
    const price = toPrice(input.price);
    const oldPrice = toPrice(input.oldPrice);

    return {
      id: /^[a-z0-9_-]{1,40}$/i.test(input.id || '') ? input.id : newProductId(),
      name: cleanText(input.name, LIMITS.name),
      price,
      oldPrice: oldPrice || null,
      category: cleanText(input.category, LIMITS.category),
      desc: cleanText(input.desc, LIMITS.desc),
      sizes: (Array.isArray(input.sizes) ? input.sizes : [])
        .map((s) => cleanText(s, LIMITS.size)).filter(Boolean).slice(0, LIMITS.sizes),
      colors,
      stock: clampInt(input.stock, 0, LIMITS.stock),
      active: input.active !== false,
      featured: Boolean(input.featured),
      img: safeImageUrl(input.img),
      shape: SHAPES.includes(input.shape) ? input.shape : 'caja',
      tone: safeColor(input.tone, colors[0]?.h || '#9a9a9a'),
      created: Number(input.created) || Date.now()
    };
  }

  /** Categoría válida. */
  function normalizeCategory(input = {}) {
    return {
      name: cleanText(input.name, LIMITS.category),
      variantLabel: cleanText(input.variantLabel, LIMITS.variantLabel) || DEFAULT_VARIANT_LABEL
    };
  }

  /** Lista de categorías sin vacías ni repetidas (sin distinguir mayúsculas). */
  function normalizeCategories(list) {
    if (!Array.isArray(list)) return null;
    const seen = new Set();
    return list.map(normalizeCategory).filter((c) => {
      const key = c.name.toLowerCase();
      if (!c.name || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, LIMITS.categories);
  }

  /** Devuelve ajustes válidos, completando lo que falte con los valores por defecto. */
  function normalizeSettings(input = {}) {
    const merged = { ...DEFAULT_SETTINGS, ...input };
    return {
      name: cleanText(merged.name, LIMITS.storeName) || 'Mi tienda',
      tagline: cleanText(merged.tagline, LIMITS.tagline),
      whatsapp: digitsOnly(merged.whatsapp).slice(0, 20),
      currency: cleanText(merged.currency, LIMITS.currency) || '$',
      accent: safeColor(merged.accent, DEFAULT_SETTINGS.accent),
      logo: safeImageUrl(merged.logo),
      pin: cleanText(merged.pin, LIMITS.pin) || DEFAULT_SETTINGS.pin,
      delivery: merged.delivery !== false,
      pickup: merged.pickup !== false,
      categories: normalizeCategories(merged.categories)
    };
  }

  /** Producto vacío para el formulario de alta. */
  const blankProduct = () => ({
    id: '', name: '', price: '', oldPrice: '', category: '', desc: '', sizes: [], colors: [],
    stock: 10, active: true, featured: false, img: null, shape: 'caja', tone: '#9a9a9a'
  });

  /** Productos de ejemplo (tienda de ropa). */
  function sampleProducts() {
    const item = (name, price, oldPrice, category, shape, sizes, colors, stock, desc, featured = false) =>
      normalizeProduct({
        name, price, oldPrice, category, shape, sizes, stock, desc, featured,
        colors: colors.map(([n, h]) => ({ n, h }))
      });

    return [
      item('Remera básica algodón', 18500, 22000, 'Remeras', 'remera', ['S', 'M', 'L', 'XL'],
        [['Negro', '#1d1d1f'], ['Blanco', '#f4f4f2'], ['Arena', '#d9c7a7']], 24,
        '100% algodón peinado 24/1.\nCalce regular, cuello redondo reforzado.\nLavar del revés con agua fría.', true),
      item('Remera oversize lisa', 21900, null, 'Remeras', 'remera', ['S', 'M', 'L'],
        [['Salvia', '#c9d6c3'], ['Gris topo', '#8a8580']], 12,
        'Corte amplio con hombro caído. Algodón de gramaje medio, ideal para todo el año.'),
      item('Buzo canguro frisa', 39900, 46000, 'Buzos', 'buzo', ['S', 'M', 'L', 'XL'],
        [['Azul', '#2f4a7a'], ['Gris melange', '#b5b5b5']], 9,
        'Frisa invisible de algodón y poliéster. Capucha forrada, bolsillo canguro y puños con elastano.', true),
      item('Campera rompeviento', 54900, null, 'Camperas', 'campera', ['M', 'L', 'XL'],
        [['Verde oliva', '#3e4a3d'], ['Negro', '#1d1d1f']], 5,
        'Tela impermeable liviana, cierre frontal y bolsillos laterales. Se guarda en su propio bolsillo.'),
      item('Jean recto clásico', 42500, null, 'Pantalones', 'pantalon', ['38', '40', '42', '44', '46'],
        [['Azul medio', '#4a6aa0'], ['Azul oscuro', '#26385a']], 16,
        'Denim rígido 100% algodón. Tiro medio, pierna recta, cinco bolsillos.'),
      item('Pantalón cargo gabardina', 38900, 44000, 'Pantalones', 'pantalon', ['38', '40', '42', '44'],
        [['Beige', '#b49a73'], ['Negro', '#1d1d1f']], 0,
        'Gabardina con elastano, bolsillos cargo laterales y puño regulable.'),
      item('Vestido midi lino', 47500, null, 'Vestidos', 'vestido', ['S', 'M', 'L'],
        [['Terracota', '#e07a5f'], ['Natural', '#e9e1d3']], 7,
        'Lino con viscosa, fresco y liviano. Breteles regulables y largo a media pierna.', true),
      item('Gorra seis paneles', 14900, null, 'Accesorios', 'gorra', [],
        [['Negro', '#1d1d1f'], ['Crema', '#efe6d2']], 30,
        'Gabardina de algodón con visera curva y regulador metálico. Talle único.')
    ];
  }

  /** Error con un mensaje listo para mostrarle a la persona. */
  class StoreError extends Error {
    constructor(userMessage, cause) {
      super(userMessage);
      this.name = 'StoreError';
      this.userMessage = userMessage;
      this.cause = cause;
    }
  }

  App.StoreError = StoreError;
  /** Categorías de los productos de ejemplo. */
  const SAMPLE_CATEGORIES = [
    { name: 'Remeras', variantLabel: 'Talle' }, { name: 'Buzos', variantLabel: 'Talle' },
    { name: 'Camperas', variantLabel: 'Talle' }, { name: 'Pantalones', variantLabel: 'Talle' },
    { name: 'Vestidos', variantLabel: 'Talle' }, { name: 'Accesorios', variantLabel: 'Opción' }
  ];

  App.model = {
    DEFAULT_SETTINGS, LIMITS, DEFAULT_VARIANT_LABEL, VARIANT_LABEL_SUGGESTIONS, SAMPLE_CATEGORIES,
    normalizeProduct, normalizeSettings, normalizeCategory, blankProduct, sampleProducts, newProductId
  };
})();

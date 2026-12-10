/**
 * Utilidades generales sin dependencias de la tienda: DOM, números, colores, URLs e imágenes.
 */
(() => {
  'use strict';

  const App = window.App;

  /** Atajos para buscar elementos. */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /** Convierte "18.500" o "18500,5" en número. Devuelve 0 si no es válido. */
  function parseNumber(value) {
    const normalized = String(value ?? '').replace(/\./g, '').replace(',', '.');
    const number = parseFloat(normalized);
    return Number.isFinite(number) ? number : 0;
  }

  /** Entero dentro de un rango. */
  function clampInt(value, min, max) {
    const number = Math.trunc(Number(value) || 0);
    return Math.min(Math.max(number, min), max);
  }

  const numberFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
  /** 18500 -> "$18.500" */
  function formatMoney(amount, symbol = '$') {
    return symbol + numberFormat.format(Number(amount) || 0);
  }

  const HEX_COLOR = /^#[0-9a-f]{6}$/i;
  /** Solo acepta colores "#rrggbb"; cualquier otra cosa se reemplaza por el color de respaldo. */
  function safeColor(value, fallback = '#9a9a9a') {
    return HEX_COLOR.test(value || '') ? value : fallback;
  }

  /** Luminosidad relativa (0 = negro, 1 = blanco) para elegir texto claro u oscuro sobre un color. */
  function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /**
   * Solo acepta imágenes https o imágenes embebidas (data:image/...).
   * Bloquea esquemas peligrosos como "javascript:".
   */
  function safeImageUrl(value) {
    if (typeof value !== 'string') return null;
    if (/^https:\/\//i.test(value)) return value;
    if (/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
    return null;
  }

  /** Texto limpio con largo máximo. */
  function cleanText(value, maxLength) {
    return String(value ?? '').trim().slice(0, maxLength);
  }

  /** Solo dígitos (para números de WhatsApp). */
  const digitsOnly = (value) => String(value ?? '').replace(/\D/g, '');

  /**
   * Achica una imagen elegida por el usuario y la devuelve como data URL.
   * @param {File} file
   * @param {number} maxSide lado mayor en píxeles
   * @param {'image/jpeg'|'image/png'} type
   */
  function resizeImage(file, maxSide, type = 'image/jpeg') {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) { reject(new Error('El archivo no es una imagen')); return; }
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL(type, 0.82));
      };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la imagen')); };
      image.src = url;
    });
  }

  /** Lee y escribe en localStorage sin romper la app si el navegador lo bloquea o está lleno. */
  const storage = {
    read(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
      } catch {
        return fallback;
      }
    },
    write(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    }
  };

  App.utils = {
    $, $$, parseNumber, clampInt, formatMoney, safeColor, luminance,
    safeImageUrl, cleanText, digitsOnly, resizeImage, storage
  };
})();

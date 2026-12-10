/**
 * Ajustes de la tienda: identidad, WhatsApp, entregas, acceso y copias de seguridad.
 */
(() => {
  'use strict';

  const App = window.App;
  const { html, render } = App.html;
  const { $, resizeImage, digitsOnly, safeColor, safeImageUrl } = App.utils;
  const { initial, applyStoreSettings } = App.theme;
  const { toast, confirmDialog } = App.ui;
  const { LIMITS } = App.model;

  const LOGO_MAX_SIDE = 240;

  const rerender = () => App.views.admin.show();

  function backupTools() {
    const resetButton = App.store.canResetDemo
      ? html`<button type="button" class="btn ghost" data-action="demo-reset">Restaurar ejemplo</button>`
      : html`<button type="button" class="btn ghost" data-action="samples-load">Cargar productos de ejemplo</button>`;
    return html`
      <details class="backup">
        <summary>Copia de seguridad</summary>
        <div class="backup-body">
          <div class="opts">
            <button type="button" class="btn ghost" data-action="backup-export">Copiar datos</button>
            <button type="button" class="btn ghost" data-action="backup-import">Importar datos pegados</button>
            ${resetButton}
          </div>
          <div class="field"><textarea id="s-json" rows="3" placeholder="Pegá aquí una copia de seguridad para importarla"></textarea></div>
        </div>
      </details>`;
  }

  function logoBlock(settings) {
    const logo = safeImageUrl(settings.logo);
    return html`
      <span class="label">Logo</span>
      <label class="upl logo-upload" for="s-logo">
        ${logo ? html`<img src="${logo}" alt="Logo">` : html`<span class="logo logo-big">${initial(settings.name)}</span>`}
        <span>${logo ? 'Cambiar logo' : 'Subir logo'}</span>
      </label>
      <input type="file" id="s-logo" accept="image/*" hidden>
      ${logo ? html`<button type="button" class="btn ghost" data-action="logo-remove">Quitar logo</button>` : ''}`;
  }

  function show(container) {
    const s = App.store.getSettings();
    render(container, html`
      <form class="panel" id="sform" novalidate>
        <div class="form">
          <div class="col">
            <div class="field"><label for="s-name">Nombre de la tienda</label>
              <input id="s-name" value="${s.name}" maxlength="${LIMITS.storeName}"></div>
            <div class="field"><label for="s-tag">Frase de bienvenida</label>
              <textarea id="s-tag" rows="2" maxlength="${LIMITS.tagline}">${s.tagline}</textarea></div>
            <div class="field"><label for="s-wa">Número de WhatsApp de la tienda</label>
              <input id="s-wa" inputmode="tel" value="${s.whatsapp}" placeholder="5491122334455">
              <p class="note">Código de país + área + número, sin +, espacios ni guiones. Argentina: 549 + área sin 0 + número sin 15.</p></div>
            <div class="row2">
              <div class="field"><label for="s-cur">Símbolo de moneda</label>
                <input id="s-cur" value="${s.currency}" maxlength="${LIMITS.currency}"></div>
              <div class="field"><label for="s-acc">Color principal</label>
                <input id="s-acc" type="color" class="color-input" value="${safeColor(s.accent, '#ff5a36')}"></div>
            </div>
            <label class="check"><input type="checkbox" id="s-del" ${s.delivery ? 'checked' : ''}> Ofrecer envío a domicilio</label>
            <label class="check"><input type="checkbox" id="s-pick" ${s.pickup ? 'checked' : ''}> Ofrecer retiro en el local</label>
            ${App.store.isCloud ? '' : html`<div class="field"><label for="s-pin">PIN de administración</label>
              <input id="s-pin" value="${s.pin}" inputmode="numeric" maxlength="${LIMITS.pin}"></div>`}
            ${backupTools()}
          </div>
          <div class="col">${logoBlock(s)}</div>
        </div>
        <div class="fbar"><button class="btn accent" id="saveSettings">Guardar ajustes</button></div>
      </form>`);
  }

  async function saveAndRefresh(changes) {
    await App.store.saveSettings(changes);
    applyStoreSettings();
  }

  App.events.on('click', {
    'logo-remove': async () => { await saveAndRefresh({ logo: null }); rerender(); },
    'backup-export': async () => {
      const data = App.store.exportAll();
      try {
        await navigator.clipboard.writeText(data);
        toast('Datos copiados. Pegalos en un archivo para guardarlos.');
      } catch {
        const box = $('#s-json');
        box.value = data;
        box.select();
        toast('Copiá el texto del recuadro');
      }
    },
    'backup-import': async () => {
      toast('Importando…');
      try {
        await App.store.importAll($('#s-json').value);
        toast('Datos importados');
      } finally {
        applyStoreSettings();
        rerender();
      }
    },
    'demo-reset': async () => {
      const confirmed = await confirmDialog({
        title: 'Restaurar ejemplo',
        text: 'Se reemplazan todos los productos y ajustes por los de ejemplo.',
        ok: 'Restaurar',
        danger: true
      });
      if (!confirmed) return;
      await App.store.resetDemo();
      App.cart.clear();
      applyStoreSettings();
      rerender();
      toast('Ejemplo restaurado');
    }
  });

  App.events.on('change', {
    's-logo': async (input) => {
      const file = input.files[0];
      if (!file) return;
      let logo;
      try {
        logo = await resizeImage(file, LOGO_MAX_SIDE, 'image/png');
      } catch {
        toast('No se pudo leer la imagen');
        return;
      }
      toast('Subiendo logo…');
      try {
        await saveAndRefresh({ logo });
      } catch {
        toast('El logo es muy pesado');
      }
      rerender();
    }
  });

  App.events.on('submit', {
    sform: async () => {
      const button = $('#saveSettings');
      button.disabled = true;
      button.textContent = 'Guardando…';
      const changes = {
        name: $('#s-name').value.trim() || 'Mi tienda',
        tagline: $('#s-tag').value.trim(),
        whatsapp: digitsOnly($('#s-wa').value),
        currency: $('#s-cur').value.trim() || '$',
        accent: $('#s-acc').value,
        delivery: $('#s-del').checked,
        pickup: $('#s-pick').checked
      };
      if (!App.store.isCloud) changes.pin = $('#s-pin').value.trim() || '1234';

      try {
        await saveAndRefresh(changes);
        toast('Ajustes guardados');
      } catch {
        toast('No se pudieron guardar los ajustes');
      }
      rerender();
    }
  });

  App.views.adminSettings = { show };
})();

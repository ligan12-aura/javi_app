// Íconos (SVG propios, trazo 1.75), hojas laterales, confirmaciones y avisos.
import { html, raw, esc, PLACES } from './util.js';

const P = {
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 5.2a3.3 3.3 0 0 1 0 6.6M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
  notes: '<path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5v4.5H19M9 12h7M9 15.5h7M9 9h3"/>',
  wallet: '<path d="M4 7.5h15.5v12H4a1.5 1.5 0 0 1-1.5-1.5V6A2 2 0 0 1 4.5 4h12v3.5"/><circle cx="16" cy="13.5" r="1.2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="M14.5 6 8.5 12l6 6"/>',
  right: '<path d="m9.5 6 6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  trash: '<path d="M4.5 7h15M10 3.5h4M6.5 7l.9 12.2a1.5 1.5 0 0 0 1.5 1.3h6.2a1.5 1.5 0 0 0 1.5-1.3L17.5 7M10 11v6M14 11v6"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M4.5 19.5h15"/>',
  upload: '<path d="M12 15.5v-11M7 9l5-5 5 5M4.5 19.5h15"/>',
  logout: '<path d="M15 4.5h3.5a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H15M10 16.5 14.5 12 10 7.5M14.5 12H4"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
  repeat: '<path d="M4.5 11V9.5a3 3 0 0 1 3-3h11l-3-3M19.5 13v1.5a3 3 0 0 1-3 3h-11l3 3"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2s1.2 1.7 2.8 2 2.8.8 2.8 2.1-1.2 2.1-2.8 2.1c-1.3 0-2.4-.6-2.9-1.5M12 6v1.8M12 16.2V18"/>',
};
export function icon(name, cls = '') { return raw(`<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`); }

export function placeTag(placeId) {
  const p = PLACES[placeId] || PLACES.particular;
  return html`<span class="tag ${p.cls}"><span class="swatch ${p.cls}"></span>${p.short}</span>`;
}
export function statusTag(st) {
  const labels = { agendada: 'Agendada', realizada: 'Realizada', cancelada: 'Cancelada', ausente: 'No asistió' };
  return html`<span class="status st-${st}">${labels[st] || st}</span>`;
}

/* ---------- Toast ---------- */
export function toast(msg, type = '') {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  box.append(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 320); }, type === 'err' ? 5200 : 2600);
}
export function errorToast(e) {
  console.error(e);
  const m = String(e?.message || e || '');
  toast(/fetch|network/i.test(m) ? 'Sin conexión. No se guardó; inténtalo de nuevo.' : `No se pudo guardar: ${m}`, 'err');
}

// ¿El clic cayó en el fondo (::backdrop) y no dentro del cuadro? El relleno del <dialog> también tiene e.target === dialog.
function outside(e, d) {
  const r = d.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

/* ---------- Hoja lateral (formulario) ---------- */
// sheet({ title, body, foot, onMount }) → devuelve { el, close }. body/foot son html`...`.
export function sheet({ title, body, foot, onMount, onClose }) {
  const d = document.createElement('dialog');
  d.className = 'sheet';
  d.setAttribute('aria-label', title);
  d.innerHTML = html`
    <header class="sheet-head">
      <h2>${title}</h2>
      <button type="button" class="btn btn-ghost btn-icon" data-close aria-label="Cerrar">${icon('close')}</button>
    </header>
    <div class="sheet-body">${body}</div>
    ${foot ? html`<footer class="sheet-foot">${foot}</footer>` : ''}`.s;
  document.body.append(d);
  const close = () => { d.close(); };
  d.addEventListener('close', () => { d.remove(); onClose?.(); });
  d.addEventListener('click', (e) => {
    if (e.target === d && outside(e, d)) close(); // clic en el fondo
    if (e.target.closest('[data-close]')) close();
  });
  d.showModal();
  onMount?.(d, close);
  return { el: d, close };
}

/* ---------- Confirmación ---------- */
// confirmDialog({ title, text, options: [{ label, value, cls }] }) → Promise<value|null>
export function confirmDialog({ title, text = '', options }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'confirm';
    const opts = options || [{ label: 'Eliminar', value: true, cls: 'btn-danger' }];
    d.innerHTML = html`<h2>${title}</h2>${text ? html`<p>${text}</p>` : ''}
      <div class="row">
        ${opts.map((o, i) => html`<button type="button" class="btn ${o.cls || ''}" data-i="${i}">${o.label}</button>`)}
        <button type="button" class="btn btn-ghost" data-cancel>Cancelar</button>
      </div>`.s;
    document.body.append(d);
    let result = null;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (e.target === d) { if (outside(e, d)) d.close(); return; } // el relleno del cuadro no cancela
      if (!b) return;
      if (b.dataset.i != null) result = opts[Number(b.dataset.i)].value;
      d.close();
    });
    d.addEventListener('close', () => { d.remove(); resolve(result); });
    d.showModal();
  });
}

export function formData(form) {
  const o = {};
  new FormData(form).forEach((v, k) => { o[k] = typeof v === 'string' ? v.trim() : v; });
  return o;
}
export function setBusy(btn, busy) {
  if (!btn) return;
  btn.disabled = busy;
  if (busy) { btn.dataset.label = btn.innerHTML; btn.textContent = 'Guardando…'; }
  else if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
}
export { esc };

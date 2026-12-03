// Arranque, inicio de sesión, estructura y rutas (#/agenda, #/pacientes, #/paciente/ID, #/registros/LUGAR, #/mes, #/ajustes).
import * as store from './store.js';
import { html, PLACES, PLACE_IDS } from './util.js';
import { icon, toast, errorToast } from './ui.js';
import * as agenda from './views/agenda.js';
import * as pacientes from './views/pacientes.js';
import * as registros from './views/registros.js';
import * as mes from './views/mes.js';
import * as ajustes from './views/ajustes.js';

const app = document.getElementById('app');
let user = null;

const NAV = [
  { id: 'agenda', label: 'Agenda', icon: 'calendar' },
  { id: 'pacientes', label: 'Pacientes', icon: 'users', match: ['paciente'] },
  { id: 'registros', label: 'Registros', icon: 'notes' },
  { id: 'mes', label: 'Mes', icon: 'wallet' },
  { id: 'ajustes', label: 'Ajustes', icon: 'settings' },
];

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '') || 'agenda';
  const [path, qs] = h.split('?');
  const [route, arg] = path.split('/');
  return { route, arg: arg ? decodeURIComponent(arg) : '', q: Object.fromEntries(new URLSearchParams(qs || '')) };
}
export function nav(route, q = {}, arg = '') {
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v != null && v !== '')).toString();
  location.hash = `#/${route}${arg ? '/' + encodeURIComponent(arg) : ''}${qs ? '?' + qs : ''}`;
}

function shell() {
  app.innerHTML = html`<div class="shell">
    <aside class="rail">
      <div class="brand"><img class="brand-mark" src="icons/icon.svg" alt=""><div><div class="brand-name">Ps. Javi</div><div class="brand-sub">Consulta</div></div></div>
      <nav class="nav" aria-label="Principal">
        ${NAV.map((n) => html`<a href="#/${n.id}" data-nav="${n.id}">${icon(n.icon)}<span>${n.label}</span></a>
          ${n.id === 'registros' ? html`<div class="nav-sub">${PLACE_IDS.map((id) => html`<a href="#/registros/${id}" data-sub="${id}"><span class="swatch ${PLACES[id].cls}"></span>${PLACES[id].short}</a>`)}</div>` : ''}`)}
      </nav>
      <div class="rail-foot"><span class="mode"><span class="dot ${store.MODE}"></span><span class="label">${store.MODE === 'cloud' ? 'Sincronizado' : 'Modo local'}</span></span></div>
    </aside>
    <main class="main" id="view" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Principal">
      ${NAV.map((n) => html`<a href="#/${n.id}" data-nav="${n.id}">${icon(n.icon)}<span>${n.label}</span></a>`)}
    </nav>
  </div>`.s;
  app.removeAttribute('aria-busy');
}

function route() {
  const view = document.getElementById('view');
  if (!view) return;
  if (document.querySelector('dialog[open]')) return; // no redibujar bajo un formulario abierto
  const { route: r, arg, q } = parseHash();
  const active = NAV.find((n) => n.id === r || n.match?.includes(r))?.id || 'agenda';
  document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelectorAll('[data-sub]').forEach((a) => { if (r === 'registros' && (arg || 'sion') === a.dataset.sub) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const titles = { agenda: 'Agenda', pacientes: 'Pacientes', paciente: 'Ficha', registros: 'Registros', mes: 'Control mensual', ajustes: 'Ajustes' };
  document.title = `${titles[r] || 'Agenda'} · Ps. Javi`;
  switch (r) {
    case 'pacientes': return pacientes.renderList(view, q, nav);
    case 'paciente': return pacientes.renderPatient(view, q, nav, arg);
    case 'registros': return registros.render(view, q, nav, arg);
    case 'mes': return mes.render(view, q, nav);
    case 'ajustes': return ajustes.render(view, q, nav, user);
    default: return agenda.render(view, q, nav);
  }
}

let lastRoute = '';
window.addEventListener('hashchange', () => {
  const key = location.hash.split('?')[0];
  route();
  if (key !== lastRoute) { window.scrollTo(0, 0); lastRoute = key; }
});
// Redibuja cuando cambian los datos (al cerrar un formulario).
let pending = false;
store.onChange(() => {
  if (pending) return; pending = true;
  requestAnimationFrame(() => { pending = false; route(); });
});
document.addEventListener('close', (e) => { if (e.target.matches?.('dialog')) setTimeout(route, 0); }, true);
// Cada minuto: mover la línea de "ahora" y el estado de las sesiones que terminan.
setInterval(() => { if (!document.hidden && parseHash().route === 'agenda') route(); }, 60_000);
// Un formulario de la pantalla (p. ej. la ficha) con cambios sin guardar no se pisa al recargar datos.
document.addEventListener('input', (e) => { const f = e.target.closest?.('#view form'); if (f) f.dataset.dirty = '1'; });
function busyEditing() { return !!document.querySelector('#view form[data-dirty]'); }
// Filas de tabla que abren algo (tr[data-href]): también con teclado.
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('tr[data-href]')) { e.preventDefault(); e.target.click(); }
});

/* ---------- Inicio de sesión ---------- */
function loginScreen(msg = '') {
  app.removeAttribute('aria-busy');
  app.innerHTML = html`<div class="login">
    <form class="login-card" id="f-login">
      <img class="brand-mark" src="icons/icon.svg" alt="" style="width:64px;height:64px">
      <h1>Consulta<br>Ps. Javi</h1>
      <p>Ingresa con tu correo y contraseña.</p>
      <label class="field"><span>Correo</span><input type="email" name="email" autocomplete="username" required></label>
      <label class="field"><span>Contraseña</span><input type="password" name="password" autocomplete="current-password" required></label>
      <div class="err-text" role="alert">${msg}</div>
      <button class="btn btn-primary" type="submit">Ingresar</button>
      <button class="btn btn-ghost btn-sm" type="button" data-reset>Olvidé mi contraseña</button>
    </form>
  </div>`.s;
  const f = app.querySelector('form');
  const err = f.querySelector('.err-text');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Ingresando…'; err.textContent = '';
    try { await store.signIn(f.email.value.trim(), f.password.value); await start(); }
    catch (ex) { err.textContent = ex.message || 'No se pudo ingresar.'; btn.disabled = false; btn.textContent = 'Ingresar'; }
  });
  f.querySelector('[data-reset]').addEventListener('click', async () => {
    const email = f.email.value.trim();
    if (!email) { err.textContent = 'Escribe tu correo arriba y vuelve a tocar “Olvidé mi contraseña”.'; return; }
    try { await store.resetPassword(email); err.textContent = ''; toast('Te enviamos un correo para crear una nueva contraseña.'); }
    catch (ex) { err.textContent = ex.message; }
  });
}

// Enlaces de los correos de Supabase (invitación o recuperación) vuelven con #access_token=…&type=…
const authHash = new URLSearchParams(location.hash.startsWith('#access_token') || location.hash.startsWith('#error') ? location.hash.slice(1) : '');
const authType = authHash.get('type');
const authError = authHash.get('error_description');

function passwordScreen(kind) {
  app.removeAttribute('aria-busy');
  app.innerHTML = html`<div class="login">
    <form class="login-card" id="f-pass">
      <img class="brand-mark" src="icons/icon.svg" alt="" style="width:64px;height:64px">
      <h1>${kind === 'invite' ? 'Bienvenida' : 'Nueva contraseña'}</h1>
      <p>${kind === 'invite' ? 'Crea tu contraseña para entrar a tu consulta desde cualquier dispositivo.' : 'Escribe tu nueva contraseña.'} ${user?.email ? html`<br><strong>${user.email}</strong>` : ''}</p>
      <label class="field"><span>Contraseña</span><input type="password" name="p1" autocomplete="new-password" minlength="8" required></label>
      <label class="field"><span>Repite la contraseña</span><input type="password" name="p2" autocomplete="new-password" minlength="8" required></label>
      <div class="err-text" role="alert"></div>
      <button class="btn btn-primary" type="submit">Guardar y entrar</button>
    </form>
  </div>`.s;
  const f = app.querySelector('form');
  const err = f.querySelector('.err-text');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (f.p1.value.length < 8) { err.textContent = 'Usa al menos 8 caracteres.'; return; }
    if (f.p1.value !== f.p2.value) { err.textContent = 'Las contraseñas no coinciden.'; return; }
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      await store.updatePassword(f.p1.value);
      history.replaceState(null, '', location.pathname + '#/agenda');
      toast('Contraseña guardada');
      await start(true);
    } catch (ex) { err.textContent = ex.message || 'No se pudo guardar.'; btn.disabled = false; btn.textContent = 'Guardar y entrar'; }
  });
}

async function start(skipAuthLink = false) {
  try {
    if (store.MODE === 'cloud') {
      await store.initCloud();
      user = await store.currentUser();
      if (!skipAuthLink && authError) {
        history.replaceState(null, '', location.pathname + '#/agenda');
        return loginScreen(/expired|invalid/i.test(authError) ? 'El enlace del correo venció o ya se usó. Pide uno nuevo con “Olvidé mi contraseña”.' : authError);
      }
      if (!user) return loginScreen();
      if (!skipAuthLink && (authType === 'invite' || authType === 'recovery')) return passwordScreen(authType);
      if (!/^#\//.test(location.hash)) history.replaceState(null, '', location.pathname + '#/agenda');
    }
    await store.load();
    shell();
    route();
    lastRoute = location.hash.split('?')[0];
    // Al volver a la app (otro dispositivo pudo cambiar datos), recargar.
    if (store.MODE === 'cloud') {
      document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('dialog[open]') && !busyEditing()) store.load().catch(() => {}); });
    }
  } catch (e) {
    console.error(e);
    app.removeAttribute('aria-busy');
    app.innerHTML = html`<div class="login"><div class="login-card"><h1>No se pudo cargar</h1>
      <p>${/fetch|network|Failed/i.test(String(e?.message)) ? 'Revisa tu conexión a internet e inténtalo de nuevo.' : String(e?.message || e)}</p>
      <button class="btn btn-primary" onclick="location.reload()">Reintentar</button></div></div>`.s;
  }
}

start();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

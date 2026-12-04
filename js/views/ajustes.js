// Ajustes: cuenta, reglas de cobro, respaldo e importación.
import * as store from '../store.js';
import { html, chk, sel, today, money } from '../util.js';
import { icon, toast, errorToast, confirmDialog } from '../ui.js';

export function render(root, q, nav, user) {
  const cfg = store.config();
  const counts = { p: store.all('patient').length, s: store.all('session').length, n: store.all('note').length, pay: store.all('payment').length };

  root.innerHTML = html`<div class="page">
    <div class="page-head"><h1>Ajustes</h1></div>
    <div class="settings">
      <section class="panel">
        <div class="panel-head"><h2>Cuenta y datos</h2></div>
        <div class="panel-body">
          ${store.MODE === 'cloud' ? html`
            <p>Conectada como <strong>${user?.email || ''}</strong>. Tus datos se guardan en la nube y se sincronizan entre celular, tablet y computador.</p>
            <div class="row-actions">
              <button class="btn" data-act="password">Cambiar contraseña</button>
              <button class="btn" data-act="logout">${icon('logout')} Cerrar sesión</button>
            </div>` : html`
            <div class="notice">${icon('info')}<div><strong>Modo local.</strong> Los datos se guardan solo en este navegador y no se sincronizan.
              Para usar la misma información en el celular y el computador, conecta Supabase (instrucciones en el archivo README del repositorio).</div></div>`}
          <p class="tnum">${counts.p} pacientes · ${counts.s} sesiones · ${counts.n} registros · ${counts.pay} pagos</p>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Reglas de conteo y cobro</h2></div>
        <div class="panel-body">
          <label class="check"><input type="checkbox" data-cfg="pasadasRealizadas"${chk(cfg.pasadasRealizadas)}>
            Contar como realizadas las sesiones pasadas que no marqué</label>
          <label class="check"><input type="checkbox" data-cfg="cobrarAusencias"${chk(cfg.cobrarAusencias)}>
            Cobrar las sesiones en que el paciente no asistió</label>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Calendario del iPhone (iCloud)</h2></div>
        <div class="panel-body" data-feed>
          <p class="hint">Las sesiones que agregues o cambies aquí aparecen solas en el Calendario de iCloud (iPhone, iPad y Mac). Es en un solo sentido: lo que se edite en el iPhone no vuelve a esta página. El calendario se actualiza cada 5 a 15 minutos.</p>
          <div data-feed-box><p class="hint">Cargando…</p></div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Rehabilita-Sion</h2></div>
        <form class="panel-body" data-sion>
          <p class="hint">El centro paga una vez al mes por todos tus pacientes de Rehabilita-Sion. En Control mensual aparece como una sola fila.</p>
          <label class="field"><span>¿Cómo calcula el centro el pago?</span>
            <select name="sionModo">
              <option value="sesion"${sel('sesion', cfg.sionModo)}>Por cada sesión realizada en el mes</option>
              <option value="mensual"${sel('mensual', cfg.sionModo)}>Monto fijo mensual</option>
            </select></label>
          <label class="field"><span data-sion-label>${cfg.sionModo === 'mensual' ? 'Monto mensual (CLP)' : 'Valor por sesión (CLP)'}</span>
            <input name="sionValor" type="number" inputmode="numeric" min="0" step="500" value="${cfg.sionValor || ''}" placeholder="0"></label>
          <div><button class="btn btn-primary" type="submit">Guardar</button></div>
        </form>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Respaldo e importación</h2></div>
        <div class="panel-body">
          <p>Descarga una copia de todo (pacientes, sesiones, registros y pagos) en un archivo. Guárdalo en un lugar privado: contiene información clínica.</p>
          <p>También puedes importar un respaldo o un archivo de horario, como el de Rehabilita-Sion de diciembre. Los registros con el mismo identificador se actualizan; el resto se agrega.</p>
          <div class="row-actions">
            <button class="btn btn-plum" data-act="export">${icon('download')} Descargar respaldo</button>
            <label class="btn">${icon('upload')} Importar archivo<input type="file" accept=".json,application/json" data-import hidden></label>
            ${store.MODE === 'local' && counts.p + counts.s ? html`<button class="btn btn-danger" data-act="wipe">${icon('trash')} Borrar datos de este navegador</button>` : ''}
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Instalar en el celular</h2></div>
        <div class="panel-body">
          <p><strong>iPhone / iPad:</strong> abre la página en Safari, toca Compartir y luego “Agregar a inicio”.</p>
          <p><strong>Android:</strong> en Chrome, abre el menú ⋮ y elige “Instalar aplicación”.</p>
        </div>
      </section>
    </div>
  </div>`.s;

  renderFeed(root.querySelector('[data-feed-box]'));
  const sf = root.querySelector('[data-sion]');
  sf.sionModo.addEventListener('change', () => {
    sf.querySelector('[data-sion-label]').textContent = sf.sionModo.value === 'mensual' ? 'Monto mensual (CLP)' : 'Valor por sesión (CLP)';
  });
  sf.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await store.saveConfig({ sionModo: sf.sionModo.value, sionValor: Number(sf.sionValor.value) || 0 });
      toast(`Rehabilita-Sion: ${sf.sionModo.value === 'mensual' ? 'monto mensual' : 'por sesión'} ${money(sf.sionValor.value)}`);
    } catch (err) { errorToast(err); }
  });
  root.querySelectorAll('[data-cfg]').forEach((c) => c.addEventListener('change', async () => {
    try { await store.saveConfig({ [c.dataset.cfg]: c.checked }); toast('Ajuste guardado'); } catch (e) { errorToast(e); }
  }));
  root.querySelector('[data-act=export]').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(store.exportAll(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `respaldo-consulta-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  root.querySelector('[data-import]').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      const n = (json.patient?.length || 0) + (json.session?.length || 0) + (json.note?.length || 0) + (json.payment?.length || 0);
      const ok = await confirmDialog({ title: `¿Importar ${file.name}?`, text: `Contiene ${json.patient?.length || 0} pacientes y ${json.session?.length || 0} sesiones (${n} elementos en total).`,
        options: [{ label: 'Importar', value: true, cls: 'btn-primary' }] });
      if (!ok) return;
      const done = await store.importAll(json);
      toast(`${done} elementos importados`);
      render(root, q, nav, user);
    } catch (err) {
      errorToast(err instanceof SyntaxError ? new Error('el archivo no es un JSON válido') : err);
    } finally { e.target.value = ''; }
  });
  root.querySelector('[data-act=wipe]')?.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: '¿Borrar todos los datos de este navegador?', text: 'Descarga un respaldo antes si lo necesitas. No se puede deshacer.', options: [{ label: 'Borrar todo', value: true, cls: 'btn-danger' }] }))) return;
    await store.wipeLocal(); toast('Datos borrados'); render(root, q, nav, user);
  });
  root.querySelector('[data-act=logout]')?.addEventListener('click', async () => { await store.signOut(); location.reload(); });
  root.querySelector('[data-act=password]')?.addEventListener('click', async () => {
    const pw = prompt('Nueva contraseña (mínimo 8 caracteres):');
    if (!pw) return;
    if (pw.length < 8) { toast('La contraseña debe tener al menos 8 caracteres.', 'err'); return; }
    try { await store.updatePassword(pw); toast('Contraseña actualizada'); } catch (e) { errorToast(e); }
  });
}

/* ---------- Calendario suscrito ---------- */
async function renderFeed(box) {
  if (!box) return;
  if (store.MODE !== 'cloud') { box.innerHTML = html`<p class="hint">Disponible cuando la app está conectada a la nube.</p>`.s; return; }
  let token = null;
  try { token = await store.getFeed(); } catch (e) { box.innerHTML = html`<p class="hint">No se pudo cargar el enlace del calendario.</p>`.s; return; }
  if (!token) {
    box.innerHTML = html`<button class="btn btn-primary" type="button" data-feed-new>${icon('calendar')} Conectar con Calendario de iCloud</button>`.s;
  } else {
    const url = store.feedUrl(token);
    const webcal = url.replace(/^https:/, 'webcal:');
    box.innerHTML = html`
      <ol class="steps">
        <li>Abre esta página <b>en el iPhone</b> y toca <b>Agregar al Calendario</b>.</li>
        <li>Toca <b>Suscribirse</b>. En <b>Cuenta</b>, elige <b>iCloud</b> para que aparezca también en el iPad y el Mac.</li>
        <li>En <b>Actualización automática</b>, elige <b>Cada 5 minutos</b> o <b>Cada 15 minutos</b>.</li>
      </ol>
      <div class="row-btns">
        <a class="btn btn-primary" href="${webcal}">${icon('calendar')} Agregar al Calendario</a>
        <button class="btn" type="button" data-feed-copy>Copiar enlace</button>
        <button class="btn btn-ghost" type="button" data-feed-new>Cambiar enlace</button>
      </div>
      <p class="hint">En el Mac: Calendario → Archivo → Nueva suscripción a calendario, y pega el enlace. No compartas el enlace: quien lo tenga puede ver tu agenda (nombres y horarios, nunca registros).</p>`.s;
    box.querySelector('[data-feed-copy]').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(webcal); toast('Enlace copiado'); } catch { prompt('Copia este enlace:', webcal); }
    });
  }
  box.querySelector('[data-feed-new]')?.addEventListener('click', async () => {
    if (token) {
      const ok = await confirmDialog({ title: '¿Cambiar el enlace del calendario?', text: 'El enlace anterior dejará de funcionar y tendrás que suscribirte de nuevo en el iPhone.', options: [{ label: 'Cambiar enlace', value: true, cls: 'btn-primary' }] });
      if (!ok) return;
    }
    try { await store.createFeed(); toast('Enlace del calendario listo'); renderFeed(box); } catch (e) { errorToast(e); }
  });
}

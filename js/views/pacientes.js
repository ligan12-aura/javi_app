// Fichas de pacientes: listado y ficha individual.
import * as store from '../store.js';
import { html, sel, chk, PLACES, PLACE_IDS, BILLING, METHODS, money, initials, norm, age, fmtDate, fmtDateNum, monthLabel, monthKey, today } from '../util.js';
import { icon, placeTag, statusTag, toast, errorToast, confirmDialog, formData, setBusy } from '../ui.js';
import { effectiveStatus, sessionsOf } from '../calc.js';
import { openNewPatient, openSession, openNote, openPayment } from '../forms.js';

let search = '';
let placeFilter = 'todos';
let showInactive = false;

export function renderList(root, q, nav) {
  const all = store.all('patient').sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const s = norm(search);
  const list = all.filter((p) => (showInactive || p.active !== false)
    && (placeFilter === 'todos' || p.place === placeFilter)
    && (!s || norm(`${p.name} ${p.rut || ''} ${p.guardian || ''}`).includes(s)));
  const mk = monthKey(today());
  const sessMonth = new Map();
  store.all('session').forEach((x) => { if (monthKey(x.date) === mk && effectiveStatus(x) === 'realizada') sessMonth.set(x.patient_id, (sessMonth.get(x.patient_id) || 0) + 1); });
  const next = new Map();
  const t = today();
  store.all('session').filter((x) => x.date >= t && effectiveStatus(x) === 'agendada').sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
    .forEach((x) => { if (!next.has(x.patient_id)) next.set(x.patient_id, x); });

  root.innerHTML = html`<div class="page">
    <div class="page-head">
      <h1>Pacientes</h1><span class="muted">${list.length} de ${all.length}</span>
      <span class="spacer"></span>
      <button class="btn btn-primary" data-new>${icon('plus')} Nuevo paciente</button>
    </div>
    <div class="toolbar">
      <label class="search field"><span class="sr-only">Buscar</span>${icon('search')}
        <input type="search" value="${search}" placeholder="Buscar por nombre, RUT o apoderado" data-search></label>
      <div class="seg" role="group" aria-label="Lugar">
        ${[['todos', 'Todos'], ...PLACE_IDS.map((id) => [id, PLACES[id].short])].map(([k, l]) =>
          html`<button type="button" data-pf="${k}" aria-pressed="${k === placeFilter}">${l}</button>`)}
      </div>
      <label class="check small"><input type="checkbox" data-inactive${chk(showInactive)}> Mostrar dados de alta</label>
    </div>
    ${list.length ? html`
      <div class="table-wrap p-table"><table class="t">
        <thead><tr><th>Paciente</th><th>Lugar</th><th>Cobro</th><th class="num">Sesiones ${monthLabel(mk).split(' ')[0]}</th><th>Próxima sesión</th><th>Contacto</th></tr></thead>
        <tbody>${list.map((p) => {
          const n = next.get(p.id);
          return html`<tr data-href="#/paciente/${p.id}" tabindex="0">
            <td><span class="name">${p.name}</span>${p.active === false ? html` <span class="status st-cancelada">Alta</span>` : ''}${p.birthdate ? html`<div class="muted small">${age(p.birthdate)}</div>` : ''}</td>
            <td>${placeTag(p.place)}</td>
            <td class="small">${p.place === 'sion' ? html`Paga el centro<div class="muted">Mensual</div>` : html`${BILLING[p.billing] || '—'}<div class="muted tnum">${p.rate ? money(p.rate) : 'Sin valor'}</div>`}</td>
            <td class="num">${sessMonth.get(p.id) || 0}</td>
            <td class="small">${n ? `${fmtDate(n.date, { weekday: true })} · ${n.start}` : html`<span class="muted">—</span>`}</td>
            <td class="small muted">${p.phone || p.guardian_phone || '—'}</td>
          </tr>`;
        })}</tbody>
      </table></div>
      <div class="p-cards">${list.map((p) => {
        const n = next.get(p.id);
        return html`<a class="p-card" href="#/paciente/${p.id}">
          <span class="avatar sm ${PLACES[p.place]?.cls}">${initials(p.name)}</span>
          <span class="who"><b>${p.name}</b><span>${PLACES[p.place]?.short} · ${n ? `${fmtDate(n.date)} ${n.start}` : 'sin próxima sesión'}</span></span>
          ${icon('right')}
        </a>`;
      })}</div>`
    : html`<div class="empty"><strong>${all.length ? 'Ningún paciente coincide' : 'Aún no hay pacientes'}</strong>
        ${all.length ? 'Prueba con otro nombre o lugar.' : 'Crea la primera ficha o importa tu horario desde Ajustes.'}
        ${all.length ? '' : html`<div><button class="btn btn-primary" data-new>${icon('plus')} Nuevo paciente</button></div>`}</div>`}
  </div>`.s;

  root.querySelectorAll('[data-new]').forEach((b) => b.addEventListener('click', () => openNewPatient({ place: placeFilter !== 'todos' ? placeFilter : 'sion' }, (p) => nav('paciente', {}, p.id))));
  const inp = root.querySelector('[data-search]');
  inp.addEventListener('input', () => {
    search = inp.value;
    const pos = inp.selectionStart;
    renderList(root, q, nav);
    const again = root.querySelector('[data-search]'); again.focus(); again.setSelectionRange(pos, pos);
  });
  root.querySelectorAll('[data-pf]').forEach((b) => b.addEventListener('click', () => { placeFilter = b.dataset.pf; renderList(root, q, nav); }));
  root.querySelector('[data-inactive]').addEventListener('change', (e) => { showInactive = e.target.checked; renderList(root, q, nav); });
  root.querySelectorAll('tr[data-href]').forEach((tr) => tr.addEventListener('click', () => { location.hash = tr.dataset.href; }));
}

/* ================= Ficha ================= */
export function renderPatient(root, q, nav, id) {
  const p = store.get('patient', id);
  if (!p) {
    root.innerHTML = html`<div class="page"><div class="empty"><strong>Paciente no encontrado</strong>Puede haber sido eliminado.
      <div><a class="btn" href="#/pacientes">Volver a pacientes</a></div></div></div>`.s;
    return;
  }
  const tab = q.tab || 'ficha';
  const sessions = sessionsOf(id);
  const notes = store.all('note').filter((n) => n.patient_id === id).sort((a, b) => b.date.localeCompare(a.date));
  const payments = store.all('payment').filter((x) => x.patient_id === id).sort((a, b) => b.date.localeCompare(a.date));
  const done = sessions.filter((s) => effectiveStatus(s) === 'realizada').length;

  root.innerHTML = html`<div class="page">
    <div class="p-head">
      <span class="avatar ${PLACES[p.place]?.cls}">${initials(p.name)}</span>
      <div style="flex:1;min-width:200px">
        <h1>${p.name}</h1>
        <div class="p-meta">${placeTag(p.place)}
          <span>${p.place === 'sion' ? 'Paga el centro (mensual)' : html`${BILLING[p.billing] || ''}${p.rate ? ' · ' + money(p.rate) : ''}`}</span>
          ${p.birthdate ? html`<span>${age(p.birthdate)}</span>` : ''}
          <span class="tnum">${done} ${done === 1 ? "sesión realizada" : "sesiones realizadas"}</span>
          ${p.active === false ? html`<span class="status st-cancelada">Dado de alta</span>` : ''}
        </div>
      </div>
      <button class="btn" data-act="session">${icon('calendar')} Agendar</button>
      <button class="btn" data-act="note">${icon('notes')} Registro</button>
      <button class="btn btn-primary" data-act="pay">${icon('coin')} Pago</button>
    </div>
    <div class="tabs" role="tablist">
      ${[['ficha', 'Ficha', ''], ['sesiones', 'Sesiones', sessions.length], ['registros', 'Registros', notes.length], ['pagos', 'Pagos', payments.length]].map(([k, l, c]) =>
        html`<button type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${l}${c !== '' ? html`<span class="count">${c}</span>` : ''}</button>`)}
    </div>
    ${tab === 'ficha' ? fichaForm(p) : ''}
    ${tab === 'sesiones' ? sessionsTab(sessions) : ''}
    ${tab === 'registros' ? notesTab(notes) : ''}
    ${tab === 'pagos' ? paymentsTab(payments) : ''}
  </div>`.s;

  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => nav('paciente', { tab: b.dataset.tab }, id)));
  root.querySelector('[data-act=session]').addEventListener('click', () => openSession({ patient_id: id, place: p.place }));
  root.querySelector('[data-act=note]').addEventListener('click', () => openNote({ patient_id: id, place: p.place }));
  root.querySelector('[data-act=pay]').addEventListener('click', () => openPayment({ patient_id: id, amount: p.billing === 'mensual' ? p.rate : '' }));
  root.querySelectorAll('[data-session]').forEach((b) => b.addEventListener('click', () => openSession({ id: b.dataset.session })));
  root.querySelectorAll('[data-note]').forEach((b) => b.addEventListener('click', () => openNote({ id: b.dataset.note })));
  root.querySelectorAll('[data-payment]').forEach((b) => b.addEventListener('click', () => openPayment({ id: b.dataset.payment })));

  const f = root.querySelector('#f-ficha');
  if (f) {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]');
      setBusy(btn, true);
      try {
        const data = formData(f);
        await store.save('patient', { ...p, ...data, rate: Number(data.rate) || 0, active: data.active !== '0' });
        toast('Ficha guardada');
      } catch (err) { errorToast(err); setBusy(btn, false); }
    });
    f.querySelector('[data-act=delete]').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: `¿Eliminar a ${p.name}?`,
        text: `Se borrarán también sus ${sessions.length} sesiones, ${notes.length} registros y ${payments.length} pagos. No se puede deshacer. Si dejó de atenderse, mejor márcalo como dado de alta.`,
        options: [{ label: 'Eliminar todo', value: true, cls: 'btn-danger' }],
      });
      if (!ok) return;
      try {
        await store.removeMany('session', sessions.map((s) => s.id));
        await store.removeMany('note', notes.map((n) => n.id));
        await store.removeMany('payment', payments.map((x) => x.id));
        await store.remove('patient', id);
        toast('Paciente eliminado');
        nav('pacientes');
      } catch (err) { errorToast(err); }
    });
  }
}

function fichaForm(p) {
  const f = (name, label, attrs = {}) => html`<label class="field${attrs.span ? ' span-all' : ''}"><span>${label}</span>
    <input name="${name}" value="${p[name] || ''}" type="${attrs.type || 'text'}"${attrs.inputmode ? html` inputmode="${attrs.inputmode}"` : ''} placeholder="${attrs.ph || ''}"></label>`;
  const ta = (name, label, ph) => html`<label class="field span-all"><span>${label}</span><textarea name="${name}" rows="4" placeholder="${ph}">${p[name] || ''}</textarea></label>`;
  return html`<form id="f-ficha" class="panel panel-body" autocomplete="off">
    <section class="form-section"><h3>Datos personales</h3><div class="grid-3">
      <label class="field span-2"><span>Nombre completo</span><input name="name" value="${p.name}" required></label>
      ${f('rut', 'RUT', { ph: '12.345.678-9' })}
      ${f('birthdate', 'Fecha de nacimiento', { type: 'date' })}
      ${f('phone', 'Teléfono', { type: 'tel', inputmode: 'tel' })}
      ${f('email', 'Correo', { type: 'email' })}
      <label class="field span-all"><span>Dirección</span><input name="address" value="${p.address || ''}"></label>
      ${f('guardian', 'Apoderado/a o contacto')}
      ${f('guardian_phone', 'Teléfono apoderado/a', { type: 'tel', inputmode: 'tel' })}
      ${f('school', 'Colegio y curso')}
    </div></section>
    <section class="form-section"><h3>Atención y cobro</h3><div class="grid-3">
      <div class="field span-all"><span>Lugar de atención</span>
        <div class="place-pick">${PLACE_IDS.map((id) => html`<label><input type="radio" name="place" value="${id}"${chk(p.place === id)}><span class="swatch ${PLACES[id].cls}"></span>${PLACES[id].short}</label>`)}</div></div>
      <label class="field"><span>Modalidad de cobro</span><select name="billing">${Object.entries(BILLING).map(([k, l]) => html`<option value="${k}"${sel(k, p.billing)}>${l}</option>`)}</select></label>
      <label class="field"><span>Valor (CLP)</span><input name="rate" type="number" inputmode="numeric" min="0" step="500" value="${p.rate || ''}"></label>
      <p class="hint span-all">En Rehabilita-Sion paga el centro una vez al mes por todos sus pacientes (se configura en Ajustes). La modalidad y el valor de arriba solo se usan si este paciente tiene sesiones en otro lugar.</p>
      <label class="field"><span>Estado</span><select name="active"><option value="1"${sel(true, p.active !== false)}>En atención</option><option value="0"${sel(true, p.active === false)}>Dado de alta</option></select></label>
      ${f('start_date', 'Inicio de atención', { type: 'date' })}
      ${f('derivation', 'Derivado por')}
      ${f('prevision', 'Previsión', { ph: 'Fonasa, Isapre…' })}
    </div></section>
    <section class="form-section"><h3>Información clínica</h3><div class="grid-2">
      ${ta('reason', 'Motivo de consulta', '¿Por qué consulta?')}
      ${ta('background', 'Antecedentes relevantes', 'Familiares, escolares, médicos, evaluaciones previas…')}
      ${ta('diagnosis', 'Hipótesis diagnóstica', '')}
      ${ta('goals', 'Objetivos terapéuticos', '')}
      ${ta('notes', 'Observaciones', '')}
    </div></section>
    <div class="form-actions">
      <button type="button" class="btn btn-danger" data-act="delete">${icon('trash')} Eliminar paciente</button>
      <span class="spacer" style="flex:1"></span>
      <button type="submit" class="btn btn-primary">${icon('check')} Guardar ficha</button>
    </div>
  </form>`;
}

function sessionsTab(sessions) {
  if (!sessions.length) return html`<div class="empty"><strong>Sin sesiones</strong>Usa “Agendar” para crear la primera.</div>`;
  const list = [...sessions].reverse();
  return html`<div class="table-wrap"><table class="t">
    <thead><tr><th>Fecha</th><th>Hora</th><th>Lugar</th><th class="hide-sm">Sala</th><th>Estado</th></tr></thead>
    <tbody>${list.map((s) => html`<tr data-session="${s.id}" data-href="1" tabindex="0">
      <td>${fmtDate(s.date, { weekday: true, year: true })}</td><td class="tnum">${s.start}–${s.end}</td>
      <td>${placeTag(s.place)}</td><td class="hide-sm muted small">${s.room || ''}</td><td>${statusTag(effectiveStatus(s))}</td></tr>`)}</tbody>
  </table></div>`;
}

function notesTab(notes) {
  if (!notes.length) return html`<div class="empty"><strong>Sin registros</strong>Escribe el primero con el botón “Registro”.</div>`;
  return html`<div class="notes">${notes.map((n) => html`<button type="button" class="note" data-note="${n.id}">
    <span class="when"><b>${Number(n.date.slice(8))}</b><span>${fmtDate(n.date).split(' ')[1]} ${n.date.slice(2, 4)}</span></span>
    <span class="who">${fmtDate(n.date, { weekday: true })}</span>${placeTag(n.place)}
    <span class="txt">${n.content}</span></button>`)}</div>`;
}

function paymentsTab(payments) {
  if (!payments.length) return html`<div class="empty"><strong>Sin pagos registrados</strong>Registra uno con el botón “Pago”.</div>`;
  const total = payments.reduce((a, x) => a + (Number(x.amount) || 0), 0);
  return html`<div class="table-wrap"><table class="t">
    <thead><tr><th>Fecha</th><th>Mes</th><th>Medio</th><th class="num">Monto</th></tr></thead>
    <tbody>${payments.map((x) => html`<tr data-payment="${x.id}" data-href="1" tabindex="0">
      <td>${fmtDateNum(x.date)}</td><td>${monthLabel(x.month)}</td><td class="small">${METHODS[x.method] || x.method}${x.note ? html`<div class="muted">${x.note}</div>` : ''}</td><td class="num">${money(x.amount)}</td></tr>`)}</tbody>
    <tfoot><tr><td colspan="3">Total pagado</td><td class="num">${money(total)}</td></tr></tfoot>
  </table></div>`;
}

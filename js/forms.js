// Formularios compartidos: sesión, paciente, registro de sesión y pago.
import * as store from './store.js';
import { html, raw, sel, chk, PLACES, PLACE_IDS, STATUSES, BILLING, METHODS, addDays, fromMin, toMin, today, monthKey, fmtDate, money, uid } from './util.js';
import { sheet, confirmDialog, toast, errorToast, formData, setBusy, icon } from './ui.js';
import { effectiveStatus, bySessionDate } from './calc.js';

function placePicker(name, current) {
  return html`<div class="place-pick" role="radiogroup" aria-label="Lugar">
    ${PLACE_IDS.map((id) => html`<label><input type="radio" name="${name}" value="${id}"${chk(id === current)} required>
      <span class="swatch ${PLACES[id].cls}"></span>${PLACES[id].short}</label>`)}
  </div>`;
}
function patientOptions(current, place) {
  const list = store.all('patient').filter((p) => p.active !== false || p.id === current)
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const pref = place ? list.filter((p) => p.place === place) : [];
  const rest = place ? list.filter((p) => p.place !== place) : list;
  const opt = (p) => html`<option value="${p.id}"${sel(p.id, current)}>${p.name}</option>`;
  return html`<option value="">Elegir paciente…</option>
    ${pref.length ? html`<optgroup label="${PLACES[place].short}">${pref.map(opt)}</optgroup><optgroup label="Otros">${rest.map(opt)}</optgroup>` : rest.map(opt)}
    <option value="__new">+ Nuevo paciente…</option>`;
}

/* ================= Sesión ================= */
export function openSession({ id, date, start, place, patient_id } = {}) {
  const s = id ? store.get('session', id) : null;
  const isNew = !s;
  const pat = store.get('patient', s?.patient_id || patient_id);
  const v = s || {
    date: date || today(), start: start || '16:00', end: fromMin(toMin(start || '16:00') + 60),
    place: place || pat?.place || 'sion', patient_id: patient_id || '', status: 'agendada', room: '', note: '',
  };
  if (!v.room) v.room = PLACES[v.place]?.rooms[0] || '';
  const series = s?.series_id ? store.all('session').filter((x) => x.series_id === s.series_id) : [];
  const st = s ? (s.status || 'agendada') : 'agendada';

  sheet({
    title: isNew ? 'Nueva sesión' : 'Sesión',
    body: html`<form id="f-session" class="grid-2" autocomplete="off">
      <label class="field span-all"><span>Paciente</span>
        <select name="patient_id" required>${patientOptions(v.patient_id, v.place)}</select></label>
      <div class="field span-all new-patient" hidden>
        <span>Nombre del nuevo paciente</span>
        <input name="new_name" placeholder="Nombre y apellido">
        <span class="hint">Se crea con el lugar elegido abajo. Completa su ficha después.</span>
      </div>
      <div class="field span-all"><span>Lugar</span>${placePicker('place', v.place)}</div>
      <label class="field span-all"><span>Sala o ubicación</span>
        <input name="room" list="rooms" value="${v.room}" placeholder="Sala, domicilio, online…">
        <datalist id="rooms"></datalist></label>
      <label class="field span-all"><span>Fecha</span><input type="date" name="date" value="${v.date}" required></label>
      <label class="field"><span>Inicio</span><input type="time" name="start" value="${v.start}" step="300" required></label>
      <label class="field"><span>Término</span><input type="time" name="end" value="${v.end}" step="300" required></label>
      ${isNew ? html`
        <label class="check span-all"><input type="checkbox" name="repeat" value="1"> ${icon('repeat')} Repetir cada semana</label>
        <label class="field span-all repeat-until" hidden><span>Repetir hasta</span>
          <input type="date" name="until" value="${addDays(v.date, 7 * 4)}"></label>` : html`
        <div class="field span-all"><span>Estado</span>
          <div class="seg" role="group" aria-label="Estado">
            ${Object.entries(STATUSES).map(([k, l]) => html`<button type="button" data-status="${k}" aria-pressed="${k === st}">${l}</button>`)}
          </div>
          <input type="hidden" name="status" value="${st}">
          ${st === 'agendada' && effectiveStatus(s) === 'realizada' ? html`<span class="hint">Ya pasó: se cuenta como realizada mientras no la marques de otra forma.</span>` : ''}
        </div>`}
      <label class="field span-all"><span>Nota breve <span class="hint">(opcional, visible en la agenda)</span></span>
        <input name="note" value="${v.note || ''}" placeholder="Ej.: trae informe del colegio"></label>
      ${series.length > 1 ? html`<p class="hint span-all">${icon('repeat')} Parte de una serie semanal de ${series.length} sesiones.</p>` : ''}
    </form>`,
    foot: html`
      ${!isNew ? html`<button type="button" class="btn btn-danger" data-act="delete">${icon('trash')} Eliminar</button>
        <button type="button" class="btn" data-act="note">${icon('notes')} Registro</button>` : ''}
      <span class="spacer"></span>
      <button type="submit" form="f-session" class="btn btn-primary">${icon('check')} Guardar</button>`,
    onMount(d, close) {
      const f = d.querySelector('form');
      const rooms = d.querySelector('#rooms');
      const fillRooms = () => {
        const pl = f.place.value || 'sion';
        rooms.innerHTML = PLACES[pl].rooms.map((r) => `<option value="${r}"></option>`).join('');
      };
      fillRooms();
      f.addEventListener('change', (e) => {
        if (e.target.name === 'place') {
          fillRooms();
          if (!f.room.value || PLACE_IDS.some((p) => PLACES[p].rooms.includes(f.room.value))) f.room.value = PLACES[f.place.value].rooms[0];
        }
        if (e.target.name === 'patient_id') {
          const np = d.querySelector('.new-patient');
          np.hidden = f.patient_id.value !== '__new';
          if (!np.hidden) f.new_name.focus();
          const p = store.get('patient', f.patient_id.value);
          if (p && isNew) { const r = f.querySelector(`input[name=place][value="${p.place}"]`); if (r) { r.checked = true; fillRooms(); f.room.value = PLACES[p.place].rooms[0]; } }
        }
        if (e.target.name === 'repeat') d.querySelector('.repeat-until').hidden = !e.target.checked;
        if (e.target.name === 'start') {
          const dur = Math.max(15, toMin(f.end.value || '00:00') - toMin(e.target.dataset.prev || f.start.value));
          f.end.value = fromMin(toMin(f.start.value) + (dur || 60));
          f.start.dataset.prev = f.start.value; // el próximo cambio parte de esta hora (sin re-enfocar)
        }
      });
      f.start.addEventListener('focus', () => { f.start.dataset.prev = f.start.value; });
      d.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', () => {
        d.querySelectorAll('[data-status]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        f.status.value = b.dataset.status;
      }));

      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = d.querySelector('button[type=submit]');
        const data = formData(f);
        if (toMin(data.end) <= toMin(data.start)) { toast('La hora de término debe ser posterior al inicio.', 'err'); return; }
        setBusy(btn, true);
        try {
          let pid = data.patient_id;
          if (pid === '__new') {
            if (!data.new_name) { toast('Escribe el nombre del nuevo paciente.', 'err'); setBusy(btn, false); return; }
            const np = await store.save('patient', { name: data.new_name, place: data.place, billing: 'sesion', rate: 0, active: true, created_at: new Date().toISOString() });
            pid = np.id;
          }
          const base = { patient_id: pid, place: data.place, room: data.room, start: data.start, end: data.end, note: data.note };
          if (isNew) {
            const dates = [data.date];
            if (data.repeat && data.until > data.date) {
              for (let dd = addDays(data.date, 7); dd <= data.until && dates.length < 60; dd = addDays(dd, 7)) dates.push(dd);
            }
            const series_id = dates.length > 1 ? uid() : null;
            await store.saveMany('session', dates.map((date) => ({ ...base, date, status: 'agendada', series_id })));
            toast(dates.length > 1 ? `${dates.length} sesiones agendadas` : 'Sesión agendada');
          } else {
            const changedTime = data.start !== s.start || data.end !== s.end || data.place !== s.place || data.room !== s.room || pid !== s.patient_id;
            let scope = 'one';
            if (series.length > 1 && changedTime) {
              scope = await confirmDialog({ title: '¿Aplicar a qué sesiones?', text: 'Esta sesión es parte de una serie semanal.', options: [
                { label: 'Solo esta', value: 'one', cls: 'btn-plum' },
                { label: 'Esta y las siguientes', value: 'next' },
              ] });
              if (!scope) { setBusy(btn, false); return; }
            }
            await store.save('session', { ...s, ...base, date: data.date, status: data.status });
            if (scope === 'next') {
              const rest = series.filter((x) => x.id !== s.id && x.date > s.date);
              await store.saveMany('session', rest.map((x) => ({ ...x, patient_id: pid, place: data.place, room: data.room, start: data.start, end: data.end })));
            }
            toast('Sesión guardada');
          }
          close();
        } catch (err) { errorToast(err); setBusy(btn, false); }
      });

      d.querySelector('[data-act=delete]')?.addEventListener('click', async () => {
        let ids = [s.id];
        if (series.length > 1) {
          const scope = await confirmDialog({ title: '¿Eliminar sesión?', text: 'Es parte de una serie semanal.', options: [
            { label: 'Solo esta', value: 'one', cls: 'btn-danger' },
            { label: 'Esta y las siguientes', value: 'next', cls: 'btn-danger' },
          ] });
          if (!scope) return;
          if (scope === 'next') ids = series.filter((x) => x.date >= s.date).map((x) => x.id);
        } else if (!(await confirmDialog({ title: '¿Eliminar esta sesión?', text: 'Esta acción no se puede deshacer.' }))) return;
        try { await store.removeMany('session', ids); toast(ids.length > 1 ? `${ids.length} sesiones eliminadas` : 'Sesión eliminada'); close(); }
        catch (err) { errorToast(err); }
      });
      d.querySelector('[data-act=note]')?.addEventListener('click', () => {
        close();
        const existing = store.all('note').find((n) => n.session_id === s.id);
        openNote(existing ? { id: existing.id } : { session_id: s.id, patient_id: s.patient_id, place: s.place, date: s.date });
      });
    },
  });
}

/* ================= Paciente (alta rápida) ================= */
export function openNewPatient({ place } = {}, onSaved) {
  sheet({
    title: 'Nuevo paciente',
    body: html`<form id="f-np" class="grid-2" autocomplete="off">
      <label class="field span-all"><span>Nombre y apellido</span><input name="name" required autofocus></label>
      <div class="field span-all"><span>Lugar de atención</span>${placePicker('place', place || 'sion')}</div>
      <label class="field"><span>Modalidad de cobro</span>
        <select name="billing">${Object.entries(BILLING).map(([k, l]) => html`<option value="${k}">${l}</option>`)}</select></label>
      <label class="field"><span>Valor (CLP)</span><input name="rate" type="number" inputmode="numeric" min="0" step="500" placeholder="0">
        <span class="hint">Por sesión o mensual, según la modalidad.</span></label>
      <label class="field"><span>Teléfono</span><input name="phone" type="tel" inputmode="tel"></label>
      <label class="field"><span>Apoderado/a</span><input name="guardian"></label>
    </form>`,
    foot: html`<span class="spacer"></span><button type="submit" form="f-np" class="btn btn-primary">${icon('check')} Crear ficha</button>`,
    onMount(d, close) {
      const f = d.querySelector('form');
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = d.querySelector('button[type=submit]');
        setBusy(btn, true);
        try {
          const data = formData(f);
          const p = await store.save('patient', { ...data, rate: Number(data.rate) || 0, active: true, created_at: new Date().toISOString() });
          toast('Ficha creada');
          close();
          onSaved?.(p);
        } catch (err) { errorToast(err); setBusy(btn, false); }
      });
    },
  });
}

/* ================= Registro de sesión ================= */
export function openNote({ id, session_id, patient_id, place, date } = {}) {
  const n = id ? store.get('note', id) : null;
  const v = n || { session_id: session_id || '', patient_id: patient_id || '', place: place || 'sion', date: date || today(), content: '', plan: '' };
  const sessionOpts = (pid, pl) => store.all('session')
    .filter((s) => s.patient_id === pid && (!pl || s.place === pl) && s.date <= addDays(today(), 7))
    .sort(bySessionDate).reverse().slice(0, 30);

  sheet({
    title: n ? 'Registro de sesión' : 'Nuevo registro',
    body: html`<form id="f-note" class="grid-2" autocomplete="off">
      <div class="field span-all"><span>Lugar</span>${placePicker('place', v.place)}</div>
      <label class="field span-all"><span>Paciente</span>
        <select name="patient_id" required>${patientOptions(v.patient_id, v.place)}</select></label>
      <label class="field span-all"><span>Sesión asociada <span class="hint">(opcional)</span></span>
        <select name="session_id"></select></label>
      <label class="field span-all"><span>Fecha</span><input type="date" name="date" value="${v.date}" required></label>
      <label class="field span-all"><span>Desarrollo de la sesión</span>
        <textarea name="content" rows="8" placeholder="Temas trabajados, observaciones, estado del paciente…" required>${v.content}</textarea></label>
      <label class="field span-all"><span>Acuerdos y próximos pasos</span>
        <textarea name="plan" rows="3" placeholder="Tareas, objetivos para la próxima sesión…">${v.plan || ''}</textarea></label>
    </form>`,
    foot: html`${n ? html`<button type="button" class="btn btn-danger" data-act="delete">${icon('trash')} Eliminar</button>` : ''}
      <span class="spacer"></span>
      <button type="submit" form="f-note" class="btn btn-primary">${icon('check')} Guardar registro</button>`,
    onMount(d, close) {
      const f = d.querySelector('form');
      const fillSessions = () => {
        const list = sessionOpts(f.patient_id.value, f.place.value);
        f.session_id.innerHTML = html`<option value="">Sin sesión asociada</option>${list.map((s) =>
          html`<option value="${s.id}"${sel(s.id, v.session_id)}>${fmtDate(s.date, { weekday: true })} · ${s.start}</option>`)}`.s;
      };
      fillSessions();
      f.addEventListener('change', (e) => {
        if (e.target.name === 'place') { f.patient_id.innerHTML = patientOptions(f.patient_id.value, f.place.value).s; fillSessions(); }
        if (e.target.name === 'patient_id') {
          if (f.patient_id.value === '__new') {
            f.patient_id.value = '';
            openNewPatient({ place: f.place.value }, (p) => { f.patient_id.innerHTML = patientOptions(p.id, f.place.value).s; fillSessions(); });
            return;
          }
          fillSessions();
        }
        if (e.target.name === 'session_id' && f.session_id.value) {
          const s = store.get('session', f.session_id.value); if (s) f.date.value = s.date;
        }
      });
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = d.querySelector('button[type=submit]');
        setBusy(btn, true);
        try {
          const data = formData(f);
          await store.save('note', { ...(n || { created_at: new Date().toISOString() }), ...data });
          toast('Registro guardado');
          close();
        } catch (err) { errorToast(err); setBusy(btn, false); }
      });
      d.querySelector('[data-act=delete]')?.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: '¿Eliminar este registro?', text: 'Se borrará el texto de la sesión. No se puede deshacer.' }))) return;
        try { await store.remove('note', n.id); toast('Registro eliminado'); close(); } catch (err) { errorToast(err); }
      });
    },
  });
}

/* ================= Pago ================= */
export function openPayment({ id, patient_id, month, amount, payer } = {}) {
  const p = id ? store.get('payment', id) : null;
  const v = p || { payer: payer === 'sion' ? 'sion' : 'paciente', patient_id: patient_id || '', month: month || monthKey(today()), date: today(), amount: amount > 0 ? amount : '', method: 'transferencia', note: '' };
  sheet({
    title: p ? 'Pago' : 'Registrar pago',
    body: html`<form id="f-pay" class="grid-2" autocomplete="off">
      <div class="field span-all"><span>¿Quién paga?</span>
        <div class="seg" role="group" aria-label="Quién paga">
          <button type="button" data-payer="paciente" aria-pressed="${v.payer !== 'sion'}">Paciente</button>
          <button type="button" data-payer="sion" aria-pressed="${v.payer === 'sion'}">Centro Rehabilita-Sion</button>
        </div>
        <input type="hidden" name="payer" value="${v.payer === 'sion' ? 'sion' : 'paciente'}"></div>
      <label class="field span-all pay-patient"${v.payer === 'sion' ? raw(' hidden') : ''}><span>Paciente</span><select name="patient_id"${v.payer === 'sion' ? '' : raw(' required')}>${patientOptions(v.patient_id)}</select></label>
      <p class="hint span-all pay-center"${v.payer === 'sion' ? '' : raw(' hidden')}>Pago mensual del centro por todas las sesiones de sus pacientes.</p>
      <label class="field"><span>Mes que paga</span><input type="month" name="month" value="${v.month}" required></label>
      <label class="field"><span>Fecha de pago</span><input type="date" name="date" value="${v.date}" required></label>
      <label class="field"><span>Monto (CLP)</span><input type="number" name="amount" inputmode="numeric" min="1" step="1" value="${v.amount}" required></label>
      <label class="field"><span>Medio</span><select name="method">${Object.entries(METHODS).map(([k, l]) => html`<option value="${k}"${sel(k, v.method)}>${l}</option>`)}</select></label>
      <label class="field span-all"><span>Comentario</span><input name="note" value="${v.note || ''}" placeholder="N° de boleta, abono parcial…"></label>
    </form>`,
    foot: html`${p ? html`<button type="button" class="btn btn-danger" data-act="delete">${icon('trash')} Eliminar</button>` : ''}
      <span class="spacer"></span><button type="submit" form="f-pay" class="btn btn-primary">${icon('check')} Guardar pago</button>`,
    onMount(d, close) {
      const f = d.querySelector('form');
      f.patient_id.querySelector('option[value="__new"]')?.remove();
      d.querySelectorAll('[data-payer]').forEach((b) => b.addEventListener('click', () => {
        const isCenter = b.dataset.payer === 'sion';
        d.querySelectorAll('[data-payer]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        f.payer.value = b.dataset.payer;
        d.querySelector('.pay-patient').hidden = isCenter;
        d.querySelector('.pay-center').hidden = !isCenter;
        f.patient_id.required = !isCenter;
      }));
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = d.querySelector('button[type=submit]');
        setBusy(btn, true);
        try {
          const data = formData(f);
          if (data.payer === 'sion') data.patient_id = '';
          await store.save('payment', { ...(p || {}), ...data, amount: Number(data.amount) });
          toast(`Pago de ${money(data.amount)} registrado`);
          close();
        } catch (err) { errorToast(err); setBusy(btn, false); }
      });
      d.querySelector('[data-act=delete]')?.addEventListener('click', async () => {
        if (!(await confirmDialog({ title: '¿Eliminar este pago?', text: `${money(p.amount)} · no se puede deshacer.` }))) return;
        try { await store.remove('payment', p.id); toast('Pago eliminado'); close(); } catch (err) { errorToast(err); }
      });
    },
  });
}
export { raw };

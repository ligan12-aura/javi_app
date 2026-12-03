// Registros de sesión separados por lugar.
import * as store from '../store.js';
import { html, PLACES, PLACE_IDS, monthKey, monthLabel, addMonths, today, fmtDate, norm } from '../util.js';
import { icon } from '../ui.js';
import { effectiveStatus, patientName, bySessionDate } from '../calc.js';
import { openNote } from '../forms.js';

let search = '';

export function render(root, q, nav, placeArg) {
  const place = PLACE_IDS.includes(placeArg) ? placeArg : 'sion';
  const m = q.m || monthKey(today());
  const allNotes = store.all('note');
  const notes = allNotes.filter((n) => n.place === place && monthKey(n.date) === m
    && (!search || norm(`${patientName(n.patient_id)} ${n.content} ${n.plan || ''}`).includes(norm(search))))
    .sort((a, b) => b.date.localeCompare(a.date));
  const noted = new Set(allNotes.map((n) => n.session_id).filter(Boolean));
  const pending = store.all('session')
    .filter((s) => s.place === place && monthKey(s.date) === m && effectiveStatus(s) === 'realizada' && !noted.has(s.id))
    .sort(bySessionDate);
  const counts = Object.fromEntries(PLACE_IDS.map((id) => [id, allNotes.filter((n) => n.place === id && monthKey(n.date) === m).length]));

  root.innerHTML = html`<div class="page">
    <div class="page-head">
      <h1>Registros de sesión</h1>
      <span class="spacer"></span>
      <div class="month-nav"><button class="btn btn-icon" data-m="${addMonths(m + '-01', -1).slice(0, 7)}" aria-label="Mes anterior">${icon('left')}</button>
      <strong class="tnum" style="min-width:120px;text-align:center;color:var(--plum)">${cap(monthLabel(m))}</strong>
      <button class="btn btn-icon" data-m="${addMonths(m + '-01', 1).slice(0, 7)}" aria-label="Mes siguiente">${icon('right')}</button></div>
      <button class="btn btn-primary" data-new>${icon('plus')} Nuevo registro</button>
    </div>
    <nav class="place-tabs" aria-label="Lugar">
      ${PLACE_IDS.map((id) => html`<a class="place-tab ${PLACES[id].cls}" href="#/registros/${id}?m=${m}"${id === place ? html` aria-current="page"` : ''}>
        <span class="swatch ${PLACES[id].cls}"></span>${PLACES[id].name}<span class="count">${counts[id]}</span></a>`)}
    </nav>
    ${pending.length ? html`<section class="pending">
      <h2 class="section-title" style="margin-top:4px;font-size:16px">Sesiones sin registro <span class="muted small" style="font-family:var(--font)">${pending.length}</span></h2>
      <div class="pending-list">${pending.slice(0, 24).map((s) => html`<button type="button" class="pending-item" data-pending="${s.id}">
        <span class="avatar sm ${PLACES[place].cls}" style="width:26px;height:26px;font-size:11px">${icon('edit')}</span>
        ${patientName(s.patient_id)} · ${fmtDate(s.date)}</button>`)}
        ${pending.length > 24 ? html`<span class="muted small">y ${pending.length - 24} más</span>` : ''}</div>
    </section>` : ''}
    <div class="toolbar">
      <label class="search field" style="flex:1;max-width:420px"><span class="sr-only">Buscar en registros</span>${icon('search')}
        <input type="search" value="${search}" placeholder="Buscar por paciente o contenido" data-search></label>
    </div>
    ${notes.length ? html`<div class="notes">${notes.map((n) => html`<button type="button" class="note" data-note="${n.id}">
        <span class="when"><b>${Number(n.date.slice(8))}</b><span>${fmtDate(n.date).split(' ')[1]}</span></span>
        <span class="who">${patientName(n.patient_id)}</span>
        <span class="muted small">${fmtDate(n.date, { weekday: true })}</span>
        <span class="txt">${n.content}${n.plan ? '\n→ ' + n.plan : ''}</span>
      </button>`)}</div>`
    : html`<div class="empty"><strong>Sin registros en ${PLACES[place].name} este mes</strong>
        ${pending.length ? 'Toca una sesión sin registro para escribirlo.' : 'Los registros que escribas aparecerán aquí.'}</div>`}
  </div>`.s;

  root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => nav('registros', { m: b.dataset.m }, place)));
  root.querySelector('[data-new]').addEventListener('click', () => openNote({ place }));
  root.querySelectorAll('[data-note]').forEach((b) => b.addEventListener('click', () => openNote({ id: b.dataset.note })));
  root.querySelectorAll('[data-pending]').forEach((b) => b.addEventListener('click', () => {
    const s = store.get('session', b.dataset.pending);
    openNote({ session_id: s.id, patient_id: s.patient_id, place: s.place, date: s.date });
  }));
  const inp = root.querySelector('[data-search]');
  inp.addEventListener('input', () => {
    search = inp.value; const pos = inp.selectionStart;
    render(root, q, nav, place);
    const again = root.querySelector('[data-search]'); again.focus(); again.setSelectionRange(pos, pos);
  });
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

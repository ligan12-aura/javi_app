// Agenda tipo calendario: Mes, Semana, Día y Lista.
import * as store from '../store.js';
import { html, PLACES, PLACE_IDS, DAYS_SHORT, MONTHS, today, addDays, addMonths, startOfWeek, weekday, parseYmd, monthKey, monthStart, monthEnd, toMin, fromMin, nowMin, fmtDate } from '../util.js';
import { icon, placeTag, statusTag } from '../ui.js';
import { effectiveStatus, bySessionDate, patientName } from '../calc.js';
import { openSession } from '../forms.js';

const LS_FILTER = 'javi_app.placeFilter';
let filter = new Set(JSON.parse(localStorage.getItem(LS_FILTER) || 'null') || PLACE_IDS);

function isPhone() { return matchMedia('(max-width: 760px)').matches; }

export function render(root, q, nav) {
  const view = q.v || (isPhone() ? 'lista' : 'semana');
  const d = q.d || today();
  const sessions = store.all('session').filter((s) => filter.has(s.place));

  let guide, prev, next, body;
  if (view === 'mes') {
    const m = monthKey(d);
    const [y, mm] = m.split('-').map(Number);
    guide = html`${cap(MONTHS[mm - 1])} <small>${y}</small>`;
    prev = addMonths(d, -1); next = addMonths(d, 1);
    body = monthGrid(m, sessions);
  } else if (view === 'semana' || view === 'dia') {
    const from = view === 'dia' ? d : startOfWeek(d);
    let days = view === 'dia' ? [d] : [0, 1, 2, 3, 4, 5].map((i) => addDays(from, i));
    const sunday = addDays(startOfWeek(d), 6);
    if (view === 'semana' && sessions.some((s) => s.date === sunday)) days.push(sunday);
    guide = view === 'dia'
      ? html`${cap(fmtDate(d, { weekday: true }))} <small>${parseYmd(d).getFullYear()}</small>`
      : rangeGuide(days[0], days[days.length - 1]);
    const step = view === 'dia' ? 1 : 7;
    prev = addDays(d, -step); next = addDays(d, step);
    body = timeGrid(days, sessions);
  } else { // lista: semana completa en lista (en el celular es lo más legible)
    const from = startOfWeek(d);
    const to = addDays(from, 6);
    guide = rangeGuide(from, to);
    prev = addDays(d, -7); next = addDays(d, 7);
    body = listView(from, to, sessions);
  }

  root.innerHTML = html`
    <div class="page">
      <div class="cal-toolbar">
        <h1 class="guide" aria-live="polite">${guide}</h1>
        <div class="grow"></div>
        <button class="btn btn-icon" data-go="${prev}" aria-label="Anterior">${icon('left')}</button>
        <button class="btn" data-go="${today()}">Hoy</button>
        <button class="btn btn-icon" data-go="${next}" aria-label="Siguiente">${icon('right')}</button>
        <div class="seg" role="group" aria-label="Vista">
          ${[['mes', 'Mes'], ['semana', 'Semana'], ['dia', 'Día'], ['lista', 'Lista']].map(([k, l]) =>
            html`<button type="button" data-view="${k}" aria-pressed="${k === view}">${l}</button>`)}
        </div>
        <div class="chips" role="group" aria-label="Filtrar por lugar">
          ${PLACE_IDS.map((id) => html`<button type="button" class="chip" data-place="${id}" aria-pressed="${filter.has(id)}">
            <span class="swatch ${PLACES[id].cls}"></span>${PLACES[id].short}</button>`)}
        </div>
        <button class="btn btn-primary hide-sm" data-new>${icon('plus')} Nueva sesión</button>
      </div>
      ${body}
    </div>
    <button class="fab" data-new aria-label="Nueva sesión">${icon('plus')}</button>`.s;

  const go = (patch) => nav('agenda', { v: view, d, ...patch });
  root.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go({ d: b.dataset.go })));
  root.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => go({ v: b.dataset.view })));
  root.querySelectorAll('[data-place]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.place;
    if (filter.has(id) && filter.size > 1) filter.delete(id); else filter.add(id);
    localStorage.setItem(LS_FILTER, JSON.stringify([...filter]));
    render(root, q, nav);
  }));
  root.querySelectorAll('[data-new]').forEach((b) => b.addEventListener('click', () => openSession({ date: view === 'mes' ? today() : d })));
  root.querySelectorAll('[data-session]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openSession({ id: b.dataset.session }); }));
  root.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); go({ v: 'dia', d: b.dataset.day }); }));

  // Clic en un espacio vacío de la grilla horaria → nueva sesión a esa hora (redondeada a 30 min).
  root.querySelectorAll('.daycol').forEach((col) => col.addEventListener('click', (e) => {
    if (e.target !== col) return;
    const hourH = parseFloat(getComputedStyle(col).getPropertyValue('--hour-h')) || 56;
    const first = Number(col.dataset.first);
    const mins = first * 60 + Math.floor((e.offsetY / hourH) * 2) * 30;
    openSession({ date: col.dataset.date, start: fromMin(mins) });
  }));
  root.querySelectorAll('.mcell').forEach((c) => c.addEventListener('click', (e) => {
    if (e.target === c) openSession({ date: c.dataset.date });
  }));

  // Llevar la grilla a la hora actual o a la primera sesión.
  const scroller = root.querySelector('.week-scroll');
  if (scroller) {
    const tops = [...root.querySelectorAll('.ev, .nowline')].map((el) => el.offsetTop);
    if (tops.length) scroller.scrollTop = Math.max(0, Math.min(...tops) - 24);
  }
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function rangeGuide(a, b) {
  const da = parseYmd(a), db = parseYmd(b);
  const sameMonth = da.getMonth() === db.getMonth();
  return html`${da.getDate()}${sameMonth ? '' : ' ' + fmtDate(a).split(' ')[1]} – ${fmtDate(b)} <small>${db.getFullYear()}</small>`;
}

/* ---------- Grilla horaria (semana / día) ---------- */
function timeGrid(days, sessions) {
  const inRange = sessions.filter((s) => days.includes(s.date));
  let first = 8, last = 21;
  inRange.forEach((s) => { first = Math.min(first, Math.floor(toMin(s.start) / 60)); last = Math.max(last, Math.ceil(toMin(s.end) / 60)); });
  const hours = []; for (let h = first; h < last; h++) hours.push(h);
  const t = today();
  const hourH = 56;

  const cols = days.map((date) => {
    const list = inRange.filter((s) => s.date === date).sort(bySessionDate);
    // Carriles para sesiones superpuestas.
    const lanes = [];
    const placed = list.map((s) => {
      const a = toMin(s.start), b = toMin(s.end);
      let lane = lanes.findIndex((end) => end <= a);
      if (lane === -1) { lane = lanes.length; lanes.push(b); } else lanes[lane] = b;
      return { s, a, b, lane };
    });
    const groups = placed.map((p) => Math.max(1, ...placed.filter((o) => o.a < p.b && o.b > p.a).map((o) => o.lane + 1)));
    const now = date === t ? nowMin() : null;
    return html`<div class="daycol${date === t ? ' is-today' : ''}" data-date="${date}" data-first="${first}" style="height:${hours.length * hourH}px">
      ${placed.map((p, i) => {
        const n = groups[i];
        const st = effectiveStatus(p.s);
        const top = ((p.a - first * 60) / 60) * hourH;
        const h = Math.max(22, ((p.b - p.a) / 60) * hourH - 2);
        return html`<button type="button" class="ev ${PLACES[p.s.place]?.cls || ''} is-${st}" data-session="${p.s.id}"
          style="top:${top + 1}px;height:${h}px;left:calc(${(p.lane / n) * 100}% + 3px);width:calc(${100 / n}% - 6px)"
          aria-label="${p.s.start} ${patientName(p.s.patient_id)}, ${PLACES[p.s.place]?.name}">
          <b>${st === 'realizada' ? icon('check', 'ok-mark') : ''}${patientName(p.s.patient_id)}</b>
          <span>${p.s.start}–${p.s.end}${h > 44 && p.s.room ? ' · ' + p.s.room : ''}</span>
        </button>`;
      })}
      ${now != null && now >= first * 60 && now <= last * 60 ? html`<div class="nowline" style="top:${((now - first * 60) / 60) * hourH}px"></div>` : ''}
    </div>`;
  });

  return html`<div class="week" style="--cols:${days.length}">
    <div class="week-head"><div></div>
      ${days.map((date) => html`<div class="${date === t ? 'today' : ''}"><button type="button" data-day="${date}">
        ${DAYS_SHORT[weekday(date)]}<b>${parseYmd(date).getDate()}</b></button></div>`)}
    </div>
    <div class="week-scroll"><div class="week-body">
      <div class="hours">${hours.map((h) => html`<div>${String(h).padStart(2, '0')}:00</div>`)}</div>
      ${cols}
    </div></div>
  </div>`;
}

/* ---------- Mes ---------- */
function monthGrid(m, sessions) {
  const start = startOfWeek(monthStart(m));
  const end = addDays(startOfWeek(monthEnd(m)), 6);
  const t = today();
  const cells = [];
  for (let d = start; d <= end; d = addDays(d, 1)) cells.push(d);
  const byDay = new Map();
  sessions.filter((s) => s.date >= start && s.date <= end).sort(bySessionDate).forEach((s) => {
    if (!byDay.has(s.date)) byDay.set(s.date, []);
    byDay.get(s.date).push(s);
  });
  return html`<div class="month">
    <div class="month-head">${DAYS_SHORT.map((x) => html`<div>${x}</div>`)}</div>
    <div class="month-grid">
      ${cells.map((d) => {
        const list = byDay.get(d) || [];
        const max = 3;
        return html`<div class="mcell${monthKey(d) !== m ? ' out' : ''}${d === t ? ' today' : ''}" data-date="${d}">
          <button type="button" class="mday" data-day="${d}" aria-label="Ver ${fmtDate(d, { weekday: true })}">${parseYmd(d).getDate()}</button>
          ${list.slice(0, max).map((s) => html`<button type="button" class="mchip ${PLACES[s.place]?.cls} is-${effectiveStatus(s)}" data-session="${s.id}">${s.start} ${patientName(s.patient_id)}</button>`)}
          ${list.length > max ? html`<button type="button" class="mmore" data-day="${d}">+${list.length - max} más</button>` : ''}
        </div>`;
      })}
    </div>
  </div>`;
}

/* ---------- Lista ---------- */
function listView(from, to, sessions) {
  const t = today();
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const items = sessions.filter((s) => s.date >= from && s.date <= to).sort(bySessionDate);
  if (!items.length) {
    return html`<div class="empty"><strong>Sin sesiones esta semana</strong>Agenda una sesión o importa tu horario desde Ajustes.
      <div><button class="btn btn-primary" data-new>${icon('plus')} Nueva sesión</button></div></div>`;
  }
  return html`<div class="agenda-list">
    ${days.map((d) => {
      const list = items.filter((s) => s.date === d);
      if (!list.length) return '';
      return html`<section class="ag-day${d === t ? ' today' : ''}">
        <h3>${cap(fmtDate(d, { weekday: true }))} <span class="muted small">${list.length} ${list.length === 1 ? 'sesión' : 'sesiones'}</span></h3>
        <div class="ag-items">
          ${list.map((s) => {
            const st = effectiveStatus(s);
            return html`<button type="button" class="ag-item is-${st}" data-session="${s.id}">
              <time>${s.start}<small>${s.end}</small></time>
              <span class="ag-bar ${PLACES[s.place]?.cls}"></span>
              <span class="ag-who"><b>${patientName(s.patient_id)}</b><span>${PLACES[s.place]?.short}${s.room ? ' · ' + s.room : ''}${s.note ? ' · ' + s.note : ''}</span></span>
              ${st !== 'agendada' ? statusTag(st) : ''}
            </button>`;
          })}
        </div>
      </section>`;
    })}
  </div>`;
}
export { placeTag };

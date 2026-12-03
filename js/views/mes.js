// Control mensual: sesiones, cobros y pagos por paciente y por lugar.
// Firma visual: lo pagado (tinta rosa) se sobreimprime sobre lo adeudado (trama ciruela).
import * as store from '../store.js';
import { html, PLACES, PLACE_IDS, BILLING_LABEL, CENTER_NAME, METHODS, monthKey, monthLabel, addMonths, today, money, fmtDateNum, initials } from '../util.js';
import { icon, placeTag } from '../ui.js';
import { monthSummary, patientName } from '../calc.js';
import { openPayment } from '../forms.js';

let placeFilter = 'todos';

export function render(root, q, nav) {
  const m = q.m || monthKey(today());
  const { list: allRows, byPlace, payments, center } = monthSummary(m);
  const showCenter = (placeFilter === 'todos' || placeFilter === 'sion') && (center.done + center.scheduled + center.cancelled + center.absent > 0 || center.paid > 0);
  const rows = allRows.filter((r) => placeFilter === 'todos' || r.place === placeFilter);
  // Las sesiones de Sion ya están en las filas de pacientes; del centro solo se suma el dinero.
  const totRows = showCenter ? [...rows, { done: 0, scheduled: 0, cancelled: 0, absent: 0, due: center.due, paid: center.paid, balance: center.balance }] : rows;
  const tot = totRows.reduce((a, r) => ({ done: a.done + r.done, scheduled: a.scheduled + r.scheduled, cancelled: a.cancelled + r.cancelled, absent: a.absent + r.absent, due: a.due + r.due, paid: a.paid + r.paid, balance: a.balance + r.balance }),
    { done: 0, scheduled: 0, cancelled: 0, absent: 0, due: 0, paid: 0, balance: 0 });
  const maxDue = Math.max(1, ...rows.map((r) => Math.max(r.due, r.paid)), showCenter ? Math.max(center.due, center.paid) : 0);
  const cfg = store.config();
  const payPlace = (p) => (p.payer === 'sion' ? 'sion' : store.get('patient', p.patient_id)?.place);
  const pays = payments.filter((p) => placeFilter === 'todos' || payPlace(p) === placeFilter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const bar = (r, big) => {
    const scale = big ? Math.max(1, r.due, r.paid) : maxDue;
    const owed = (Math.max(r.due, r.paid) / scale) * 100;
    const paid = (Math.min(r.paid, Math.max(r.due, r.paid)) / scale) * 100;
    return html`<div class="overprint${big ? ' big' : ''}" role="img" aria-label="Pagado ${money(r.paid)} de ${money(r.due)}">
      <span class="owed" style="width:${owed}%"></span>${r.paid > 0 ? html`<span class="paid" style="width:calc(${paid}% - 1.5px)"></span>` : ''}</div>`;
  };
  const balCell = (b, r) => (r && !r.due && !r.paid) ? html`<span class="muted">—</span>` : html`<span class="${b > 0 ? 'bal-pos' : b < 0 ? 'bal-neg' : 'bal-zero'}">${b === 0 ? 'Al día' : b < 0 ? `A favor ${money(-b)}` : money(b)}</span>`;

  root.innerHTML = html`<div class="page">
    <div class="page-head">
      <h1>Control mensual</h1>
      <span class="spacer"></span>
      <div class="month-nav"><button class="btn btn-icon" data-m="${addMonths(m + '-01', -1).slice(0, 7)}" aria-label="Mes anterior">${icon('left')}</button>
      <strong style="min-width:130px;text-align:center;color:var(--plum)">${cap(monthLabel(m))}</strong>
      <button class="btn btn-icon" data-m="${addMonths(m + '-01', 1).slice(0, 7)}" aria-label="Mes siguiente">${icon('right')}</button></div>
      <button class="btn btn-primary" data-pay>${icon('coin')} Registrar pago</button>
    </div>

    <div class="sum-strip">
      ${PLACE_IDS.map((id) => {
        const t = byPlace[id];
        return html`<section class="sum-place">
          <h3><span class="swatch ${PLACES[id].cls}"></span>${PLACES[id].name}</h3>
          ${t.due || t.paid ? bar({ due: t.due, paid: t.paid }, true) : ""}
          <dl>
            <dt>Sesiones realizadas</dt><dd>${t.sessions}</dd>
            <dt>Por cobrar</dt><dd>${money(t.due)}</dd>
            <dt>Pagado</dt><dd>${money(t.paid)}</dd>
            <dt>Saldo pendiente</dt><dd class="${t.balance > 0 ? 'owe' : ''}">${money(Math.max(0, t.balance))}</dd>
          </dl>
        </section>`;
      })}
    </div>

    <div class="toolbar">
      <div class="seg" role="group" aria-label="Lugar">
        ${[['todos', 'Todos'], ...PLACE_IDS.map((id) => [id, PLACES[id].short])].map(([k, l]) =>
          html`<button type="button" data-pf="${k}" aria-pressed="${k === placeFilter}">${l}</button>`)}
      </div>
      <span class="spacer" style="flex:1"></span>
      <div class="legend"><span><i class="l-owed"></i>Por cobrar</span><span><i class="l-paid"></i>Pagado</span></div>
    </div>

    ${rows.length || showCenter ? html`
    <div class="table-wrap m-table"><table class="t">
      <thead><tr><th>Paciente</th><th>Cobro</th>
        <th class="num" title="Realizadas">Realiz.</th><th class="num" title="Agendadas por venir">Por venir</th><th class="num" title="Canceladas o no asistió">Cancel./aus.</th>
        <th class="num">Por cobrar</th><th class="num">Pagado</th><th style="min-width:110px"><span class="sr-only">Pagado sobre por cobrar</span></th><th class="num">Saldo</th><th></th></tr></thead>
      <tbody>
      ${showCenter ? html`<tr class="center-row">
        <td><span class="name name-sw"><span class="swatch p-sion"></span>${CENTER_NAME}</span><div class="muted small">${center.patients.size} pacientes · paga el centro</div></td>
        <td class="small">${center.modo === 'mensual' ? 'Mensual fijo' : 'Por sesión'}<div class="muted tnum">${center.valor ? money(center.valor) : html`<a href="#/ajustes">definir valor</a>`}</div></td>
        <td class="num">${center.done}</td><td class="num muted">${center.scheduled || ''}</td><td class="num muted">${(center.cancelled + center.absent) || ''}</td>
        <td class="num">${money(center.due)}</td><td class="num">${money(center.paid)}</td>
        <td>${bar(center)}</td>
        <td class="num">${balCell(center.balance, center)}</td>
        <td><button class="btn btn-sm btn-icon" title="Registrar pago del centro" data-pay-center data-amount="${Math.max(0, center.balance)}">${icon('plus')}<span class="sr-only">Registrar pago del centro</span></button></td>
      </tr>` : ''}
      ${rows.map((r) => html`<tr>
        <td><a class="name name-sw" href="#/paciente/${r.id}" style="text-decoration:none"><span class="swatch ${PLACES[r.place]?.cls}" title="${PLACES[r.place]?.name}"></span>${r.name}</a></td>
        <td class="small">${BILLING_LABEL[r.billing]}${r.billing === 'centro' ? '' : html`<div class="muted tnum">${r.rate ? money(r.rate) : html`<a href="#/paciente/${r.id}">definir valor</a>`}</div>`}</td>
        <td class="num">${r.done}</td><td class="num muted">${r.scheduled || ''}</td><td class="num muted">${(r.cancelled + r.absent) || ''}</td>
        <td class="num">${r.billing === 'centro' && !r.due ? html`<span class="muted">—</span>` : money(r.due)}</td><td class="num">${r.billing === 'centro' && !r.paid ? html`<span class="muted">—</span>` : money(r.paid)}</td>
        <td>${r.billing === 'centro' && !r.due && !r.paid ? '' : bar(r)}</td>
        <td class="num">${balCell(r.balance, r)}</td>
        <td>${r.billing === 'centro' && !r.due ? '' : html`<button class="btn btn-sm btn-icon" title="Registrar pago" data-pay-for="${r.id}" data-amount="${Math.max(0, r.balance)}">${icon('plus')}<span class="sr-only">Registrar pago</span></button>`}</td>
      </tr>`)}</tbody>
      <tfoot><tr><td colspan="2">Total ${placeFilter === 'todos' ? '' : PLACES[placeFilter].short}</td>
        <td class="num">${tot.done}</td><td class="num">${tot.scheduled || ''}</td><td class="num">${(tot.cancelled + tot.absent) || ''}</td>
        <td class="num">${money(tot.due)}</td><td class="num">${money(tot.paid)}</td><td></td><td class="num">${balCell(tot.balance)}</td><td></td></tr></tfoot>
    </table></div>
    <div class="m-rows">${showCenter ? html`<div class="m-row center-row">
      <span class="avatar sm p-sion">${icon('coin')}</span>
      <span class="who"><b>${CENTER_NAME}</b><span>${center.done} realizadas${center.scheduled ? ` · ${center.scheduled} por venir` : ''} · ${center.patients.size} pacientes</span></span>
      <span style="text-align:right">${balCell(center.balance, center)}<br><span class="small muted tnum">${money(center.paid)} / ${money(center.due)}</span></span>
      ${bar(center)}
      <button class="btn btn-sm" data-pay-center data-amount="${Math.max(0, center.balance)}">${icon('plus')} Pago del centro</button>
    </div>` : ''}${rows.map((r) => html`<div class="m-row">
      <span class="avatar sm ${PLACES[r.place]?.cls}">${initials(r.name)}</span>
      <a class="who" href="#/paciente/${r.id}" style="text-decoration:none;color:inherit"><b>${r.name}</b>
        <span>${r.done} realizadas${r.scheduled ? ` · ${r.scheduled} por venir` : ''} · ${BILLING_LABEL[r.billing]}</span></a>
      <span style="text-align:right">${balCell(r.balance, r)}<br><span class="small muted tnum">${money(r.paid)} / ${money(r.due)}</span></span>
      ${r.billing === 'centro' && !r.due && !r.paid ? '' : html`${bar(r)}
      <button class="btn btn-sm" data-pay-for="${r.id}" data-amount="${Math.max(0, r.balance)}">${icon('plus')} Registrar pago</button>`}
    </div>`)}</div>
    <p class="muted small" style="margin-top:10px">${icon('info')} “Por cobrar” incluye las sesiones agendadas que faltan en el mes. Las sesiones de Rehabilita-Sion las paga el centro${center.modo === 'mensual' ? ' con un monto mensual fijo' : ' por sesión'}.
      ${cfg.pasadasRealizadas ? 'Las sesiones pasadas sin marcar se cuentan como realizadas.' : ''}
      ${cfg.cobrarAusencias ? 'Las inasistencias se cobran.' : 'Las inasistencias no se cobran.'} <a href="#/ajustes">Cambiar</a></p>`
    : html`<div class="empty"><strong>Sin movimientos en ${monthLabel(m)}</strong>Cuando agendes sesiones aparecerán aquí con su cobro.</div>`}

    <h2 class="section-title">Pagos del mes</h2>
    ${pays.length ? html`<div class="table-wrap"><table class="t">
      <thead><tr><th>Fecha</th><th>Pagó</th><th class="hide-sm">Medio</th><th class="num">Monto</th></tr></thead>
      <tbody>${pays.map((p) => html`<tr data-payment="${p.id}" data-href="1" tabindex="0">
        <td class="tnum">${fmtDateNum(p.date)}</td><td class="name">${p.payer === 'sion' ? CENTER_NAME : patientName(p.patient_id)}${p.note ? html`<div class="muted small" style="font-weight:400">${p.note}</div>` : ''}</td>
        <td class="hide-sm small">${METHODS[p.method] || p.method}</td><td class="num">${money(p.amount)}</td></tr>`)}</tbody>
    </table></div>` : html`<p class="muted">Aún no hay pagos registrados para este mes.</p>`}
  </div>`.s;

  root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => nav('mes', { m: b.dataset.m })));
  root.querySelectorAll('[data-pf]').forEach((b) => b.addEventListener('click', () => { placeFilter = b.dataset.pf; render(root, q, nav); }));
  root.querySelector('[data-pay]').addEventListener('click', () => openPayment({ month: m }));
  root.querySelectorAll('[data-pay-center]').forEach((b) => b.addEventListener('click', () => openPayment({ payer: 'sion', month: m, amount: Number(b.dataset.amount) })));
  root.querySelectorAll('[data-pay-for]').forEach((b) => b.addEventListener('click', () => openPayment({ patient_id: b.dataset.payFor, month: m, amount: Number(b.dataset.amount) })));
  root.querySelectorAll('[data-payment]').forEach((tr) => tr.addEventListener('click', () => openPayment({ id: tr.dataset.payment })));
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

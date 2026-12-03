// Cálculos: estado efectivo de una sesión y resumen mensual por paciente.
import * as store from './store.js';
import { today, toMin, nowMin, monthKey, ymd, PLACE_IDS } from './util.js';

// Una sesión pasada que quedó "agendada" se cuenta como realizada si la configuración lo indica.
export function effectiveStatus(s, cfg = store.config()) {
  if (s.status && s.status !== 'agendada') return s.status;
  if (!cfg.pasadasRealizadas) return 'agendada';
  const t = today();
  if (s.date < t || (s.date === t && toMin(s.end || s.start) <= nowMin())) return 'realizada';
  return 'agendada';
}

export function sessionsOf(patientId) {
  return store.all('session').filter((s) => s.patient_id === patientId).sort(bySessionDate);
}
export function bySessionDate(a, b) { return (a.date + a.start).localeCompare(b.date + b.start); }

export function patientName(id) { return store.get('patient', id)?.name || 'Sin paciente'; }

// Rehabilita-Sion paga como centro, una vez al mes, por todos sus pacientes:
// sus sesiones no se cobran al paciente sino al centro (por sesión realizada o monto mensual fijo, según Ajustes).
export function monthSummary(month) {
  const cfg = store.config();
  const sessions = store.all('session').filter((s) => monthKey(s.date) === month);
  const payments = store.all('payment').filter((p) => p.month === month);
  const rows = new Map();
  const ensure = (pid) => {
    if (!rows.has(pid)) {
      const p = store.get('patient', pid);
      const place = p?.place || 'particular';
      rows.set(pid, {
        patient: p, id: pid, name: p?.name || 'Paciente eliminado', place,
        billing: place === 'sion' ? 'centro' : (p?.billing || 'sesion'), rate: Number(p?.rate) || 0,
        done: 0, cancelled: 0, absent: 0, scheduled: 0, bDone: 0, bSched: 0, bAbsent: 0,
        due: 0, paid: 0, balance: 0, places: new Set(),
      });
    }
    return rows.get(pid);
  };
  const center = { done: 0, scheduled: 0, cancelled: 0, absent: 0, modo: cfg.sionModo, valor: Number(cfg.sionValor) || 0, due: 0, paid: 0, balance: 0, patients: new Set() };
  sessions.forEach((s) => {
    const r = ensure(s.patient_id);
    r.places.add(s.place);
    const st = effectiveStatus(s, cfg);
    const k = st === 'realizada' ? 'done' : st === 'cancelada' ? 'cancelled' : st === 'ausente' ? 'absent' : 'scheduled';
    r[k]++;
    if (s.place === 'sion') { center[k]++; center.patients.add(s.patient_id); }
    else if (k === 'done') r.bDone++; else if (k === 'scheduled') r.bSched++; else if (k === 'absent') r.bAbsent++;
  });
  // Pacientes con mensualidad activos (fuera de Sion) se cobran aunque no tengan sesiones este mes,
  // pero no en meses anteriores a su inicio de atención (o a la creación de la ficha).
  const since = (p) => (p.start_date ? monthKey(p.start_date) : p.created_at ? monthKey(ymd(new Date(p.created_at))) : '');
  store.all('patient').filter((p) => p.place !== 'sion' && p.billing === 'mensual' && p.active !== false && month >= since(p)).forEach((p) => ensure(p.id));
  payments.forEach((p) => {
    if (p.payer === 'sion') center.paid += Number(p.amount) || 0;
    else ensure(p.patient_id).paid += Number(p.amount) || 0;
  });

  rows.forEach((r) => {
    if (r.billing === 'centro') r.due = r.bDone || r.bSched ? (r.bDone + r.bSched + (cfg.cobrarAusencias ? r.bAbsent : 0)) * r.rate : 0;
    else if (r.billing === 'mensual') r.due = r.rate;
    else r.due = (r.bDone + r.bSched + (cfg.cobrarAusencias ? r.bAbsent : 0)) * r.rate;
    r.balance = r.due - r.paid;
    if (!r.places.size) r.places.add(r.place);
  });
  const list = [...rows.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const billed = center.done + center.scheduled + (cfg.cobrarAusencias ? center.absent : 0);
  center.due = center.modo === 'mensual' ? (billed || center.cancelled ? center.valor : 0) : billed * center.valor;
  center.balance = center.due - center.paid;

  const byPlace = Object.fromEntries(PLACE_IDS.map((id) => [id, { done: 0, cancelled: 0, absent: 0, scheduled: 0, due: 0, paid: 0, balance: 0, patients: 0 }]));
  list.forEach((r) => {
    if (r.billing === 'centro') return;
    const t = byPlace[r.place] || byPlace.particular;
    t.patients++; t.due += r.due; t.paid += r.paid; t.balance += r.balance;
  });
  Object.assign(byPlace.sion, { due: center.due, paid: center.paid, balance: center.balance, patients: center.patients.size });
  // Conteo de sesiones por lugar real de la sesión (un paciente puede atenderse en más de un lugar).
  PLACE_IDS.forEach((id) => { byPlace[id].sessions = sessions.filter((s) => s.place === id && effectiveStatus(s, cfg) === 'realizada').length; });
  return { list, byPlace, payments, center };
}

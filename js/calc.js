// Cálculos: estado efectivo de una sesión y resumen mensual por paciente.
import * as store from './store.js';
import { today, toMin, nowMin, monthKey, PLACE_IDS } from './util.js';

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

export function monthSummary(month) {
  const cfg = store.config();
  const sessions = store.all('session').filter((s) => monthKey(s.date) === month);
  const payments = store.all('payment').filter((p) => p.month === month);
  const rows = new Map();
  const ensure = (pid) => {
    if (!rows.has(pid)) {
      const p = store.get('patient', pid);
      rows.set(pid, {
        patient: p, id: pid, name: p?.name || 'Paciente eliminado', place: p?.place || 'particular',
        billing: p?.billing || 'sesion', rate: Number(p?.rate) || 0,
        done: 0, cancelled: 0, absent: 0, scheduled: 0, due: 0, paid: 0, balance: 0, places: new Set(),
      });
    }
    return rows.get(pid);
  };
  sessions.forEach((s) => {
    const r = ensure(s.patient_id);
    r.places.add(s.place);
    const st = effectiveStatus(s, cfg);
    if (st === 'realizada') r.done++;
    else if (st === 'cancelada') r.cancelled++;
    else if (st === 'ausente') r.absent++;
    else r.scheduled++;
  });
  // Pacientes con mensualidad activos se cobran aunque no tengan sesiones este mes.
  store.all('patient').filter((p) => p.billing === 'mensual' && p.active !== false).forEach((p) => ensure(p.id));
  payments.forEach((p) => { ensure(p.patient_id).paid += Number(p.amount) || 0; });

  rows.forEach((r) => {
    if (r.billing === 'mensual') r.due = r.rate;
    else r.due = (r.done + r.scheduled + (cfg.cobrarAusencias ? r.absent : 0)) * r.rate;
    r.balance = r.due - r.paid;
    if (!r.places.size) r.places.add(r.place);
  });
  const list = [...rows.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const byPlace = Object.fromEntries(PLACE_IDS.map((id) => [id, { done: 0, cancelled: 0, absent: 0, scheduled: 0, due: 0, paid: 0, balance: 0, patients: 0 }]));
  list.forEach((r) => {
    const t = byPlace[r.place] || byPlace.particular;
    t.patients++; t.done += r.done; t.cancelled += r.cancelled; t.absent += r.absent; t.scheduled += r.scheduled;
    t.due += r.due; t.paid += r.paid; t.balance += r.balance;
  });
  // Conteo de sesiones por lugar real de la sesión (un paciente puede atenderse en más de un lugar).
  PLACE_IDS.forEach((id) => { byPlace[id].sessions = sessions.filter((s) => s.place === id && effectiveStatus(s, cfg) === 'realizada').length; });
  return { list, byPlace, payments };
}

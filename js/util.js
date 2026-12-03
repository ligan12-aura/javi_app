// Fechas, formato y plantillas HTML seguras.

export const PLACES = {
  sion: { id: 'sion', name: 'Rehabilita-Sion', short: 'Sion', cls: 'p-sion', rooms: ['Sala Niños', 'Sala Adultos y Adolescentes', 'Domicilio / visita colegio'] },
  bethel: { id: 'bethel', name: 'Colegio Bethelhouse', short: 'Bethelhouse', cls: 'p-bethel', rooms: ['Colegio Bethelhouse'] },
  particular: { id: 'particular', name: 'Particular', short: 'Particular', cls: 'p-part', rooms: ['Consulta', 'Domicilio', 'Online'] },
};
export const PLACE_IDS = Object.keys(PLACES);
export const STATUSES = {
  agendada: 'Agendada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
  ausente: 'No asistió',
};
export const BILLING = { sesion: 'Por sesión', mensual: 'Mensualidad' };
export const BILLING_LABEL = { ...BILLING, centro: 'Paga el centro' };
export const CENTER_NAME = 'Centro Rehabilita-Sion';
export const METHODS = { transferencia: 'Transferencia', efectivo: 'Efectivo', otro: 'Otro' };

export const DAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const DAYS_LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];

const pad = (n) => String(n).padStart(2, '0');
export function ymd(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); }
export function today() { return ymd(new Date()); }
export function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
export function addMonths(s, n) { const d = parseYmd(s); d.setDate(1); d.setMonth(d.getMonth() + n); return ymd(d); }
export function weekday(s) { return (parseYmd(s).getDay() + 6) % 7; } // 0 = lunes
export function startOfWeek(s) { return addDays(s, -weekday(s)); }
export function monthKey(s) { return s.slice(0, 7); }
export function monthStart(m) { return `${m}-01`; }
export function monthEnd(m) { const d = parseYmd(`${m}-01`); d.setMonth(d.getMonth() + 1); d.setDate(0); return ymd(d); }
export function monthLabel(m) { const [y, mm] = m.split('-').map(Number); return `${MONTHS[mm - 1]} ${y}`; }
export function toMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }
export function fromMin(n) { return `${pad(Math.floor(n / 60) % 24)}:${pad(n % 60)}`; }
export function nowMin() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }

export function fmtDate(s, opts = {}) {
  const d = parseYmd(s);
  const base = `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
  if (opts.weekday) return `${DAYS_LONG[weekday(s)]} ${base}${opts.year ? ' ' + d.getFullYear() : ''}`;
  return opts.year ? `${base} ${d.getFullYear()}` : base;
}
export function fmtDateNum(s) { const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; }

const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });
export function money(n) { return clp.format(Math.round(Number(n) || 0)); }

export function uid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
export function initials(name = '') {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || '') + (p[1]?.[0] || '')).toUpperCase() || '·';
}
export function norm(s = '') { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
export function age(birth) {
  if (!birth) return '';
  const b = parseYmd(birth); const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--;
  return a >= 0 ? `${a} años` : '';
}

// Plantillas: html`...` escapa cada valor; raw() marca HTML ya seguro.
const RAW = Symbol('raw');
export function raw(s) { return { [RAW]: true, s: String(s) }; }
export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function val(v) {
  if (v == null || v === false) return '';
  if (Array.isArray(v)) return v.map(val).join('');
  if (typeof v === 'object' && v[RAW]) return v.s;
  return esc(v);
}
export function html(strings, ...values) {
  let out = '';
  strings.forEach((s, i) => { out += s + (i < values.length ? val(values[i]) : ''); });
  return raw(out);
}
export function sel(value, current) { return value === current ? raw(' selected') : ''; }
export function chk(cond) { return cond ? raw(' checked') : ''; }

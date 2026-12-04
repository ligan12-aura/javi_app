// Agenda en formato iCalendar (.ics) para suscribirse desde Calendario de iPhone / iCloud.
// GET /functions/v1/ical?t=<token>. El token (tabla calendar_feeds) identifica la cuenta; sin token válido → 404.
// Solo se publican nombre del paciente, lugar, sala y horario: nunca notas ni registros clínicos.
import { createClient } from 'npm:@supabase/supabase-js@2';

const TZ = 'America/Santiago';
const PLACES: Record<string, string> = { sion: 'Rehabilita-Sion', bethel: 'Colegio Bethelhouse', particular: 'Particular' };
const STATUS: Record<string, string> = { agendada: 'Agendada', realizada: 'Realizada', ausente: 'No asistió', cancelada: 'Cancelada' };

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

// Hora local de Santiago → instante UTC (respeta el horario de verano).
function offsetMin(utcMs: number): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return (asUtc - utcMs) / 60000;
}
function toUtc(date: string, time: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = (time || '00:00').split(':').map(Number);
  const naive = Date.UTC(y, m - 1, d, hh, mm);
  let t = naive - offsetMin(naive) * 60000;
  t = naive - offsetMin(t) * 60000;
  return new Date(t);
}
const stamp = (dt: Date) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s: string) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Líneas de máx. 75 octetos (RFC 5545).
function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = []; let cur = '';
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
    cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
}

Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get('t') || '';
  if (token.length < 32) return new Response('No encontrado', { status: 404 });
  const { data: feed } = await sb.from('calendar_feeds').select('owner').eq('token', token).maybeSingle();
  if (!feed) return new Response('No encontrado', { status: 404 });

  const since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const [{ data: sessions, error: e1 }, { data: patients, error: e2 }] = await Promise.all([
    sb.from('items').select('id,data').eq('owner', feed.owner).eq('kind', 'session').gte('data->>date', since).limit(5000),
    sb.from('items').select('id,data').eq('owner', feed.owner).eq('kind', 'patient').limit(5000),
  ]);
  if (e1 || e2) return new Response('Error', { status: 500 });
  const names = new Map((patients || []).map((p) => [p.id, p.data?.name || 'Paciente']));

  const now = stamp(new Date());
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Consulta Ps. Javi//Agenda//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Consulta Ps. Javi', `X-WR-TIMEZONE:${TZ}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M',
  ];
  for (const { id, data: s } of sessions || []) {
    if (!s?.date || !s?.start || s.status === 'cancelada') continue;
    const place = PLACES[s.place] || 'Particular';
    const who = names.get(s.patient_id) || 'Sesión';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${id}@consulta-ps-javi`,
      `DTSTAMP:${now}`,
      `LAST-MODIFIED:${s.updated_at ? stamp(new Date(s.updated_at)) : now}`,
      `DTSTART:${stamp(toUtc(s.date, s.start))}`,
      `DTEND:${stamp(toUtc(s.date, s.end || s.start))}`,
      `SUMMARY:${esc(`${who} · ${place}`)}`,
      `LOCATION:${esc(s.room ? `${place} — ${s.room}` : place)}`,
      `DESCRIPTION:${esc(`Estado: ${STATUS[s.status] || 'Agendada'}`)}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.map(fold).join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="consulta-ps-javi.ics"',
      'Cache-Control': 'no-store',
    },
  });
});

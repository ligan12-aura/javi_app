// Capa de datos: Supabase (nube, con inicio de sesión) o localStorage (modo local).
// Todo se guarda en una sola tabla "items" (id, owner, kind, data jsonb) protegida por RLS.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { uid } from './util.js';

export const KINDS = ['patient', 'session', 'note', 'payment', 'config'];
export const MODE = SUPABASE_URL && SUPABASE_ANON_KEY ? 'cloud' : 'local';
const LS_KEY = 'javi_app.v1';

let sb = null;
const state = Object.fromEntries(KINDS.map((k) => [k, new Map()]));
const listeners = new Set();

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { listeners.forEach((fn) => fn()); }

/* ---------- Auth (solo nube) ---------- */
export async function initCloud() {
  if (MODE !== 'cloud' || sb) return sb;
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.49.4');
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  return sb;
}
export async function currentUser() {
  if (MODE !== 'cloud') return { email: null, local: true };
  const { data } = await sb.auth.getSession();
  return data.session?.user || null;
}
export async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : error.message);
}
export async function resetPassword(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error) throw error;
}
export async function updatePassword(password) {
  const { error } = await sb.auth.updateUser({ password });
  if (error) throw error;
}
export async function signOut() { if (sb) await sb.auth.signOut(); }
export function onAuth(fn) { if (sb) sb.auth.onAuthStateChange((ev, session) => fn(ev, session)); }

/* ---------- Carga ---------- */
function fill(rows) {
  KINDS.forEach((k) => state[k].clear());
  rows.forEach((r) => { if (state[r.kind]) state[r.kind].set(r.id, r.data); });
}
function localRows() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '{"rows":[]}').rows || []; } catch { return []; }
}
function persistLocal() {
  const rows = [];
  KINDS.forEach((k) => state[k].forEach((data, id) => rows.push({ id, kind: k, data })));
  localStorage.setItem(LS_KEY, JSON.stringify({ rows }));
}

export async function load() {
  if (MODE === 'local') { fill(localRows()); emit(); return; }
  const rows = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb.from('items').select('id,kind,data').range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  fill(rows);
  emit();
}

/* ---------- Lectura ---------- */
export function all(kind) { return [...state[kind].values()]; }
export function get(kind, id) { return state[kind].get(id) || null; }
export function config() {
  return { cobrarAusencias: false, pasadasRealizadas: true, sionModo: 'sesion', sionValor: 0, ...(state.config.get('config') || {}) };
}

/* ---------- Escritura ---------- */
export async function saveMany(kind, objs) {
  if (!objs.length) return [];
  const stamp = new Date().toISOString();
  const list = objs.map((o) => ({ ...o, id: o.id || uid(), updated_at: stamp }));
  if (MODE === 'cloud') {
    for (let i = 0; i < list.length; i += 500) {
      const chunk = list.slice(i, i + 500).map((o) => ({ id: o.id, kind, data: o, updated_at: stamp }));
      const { error } = await sb.from('items').upsert(chunk, { onConflict: 'id' });
      if (error) throw error;
    }
  }
  list.forEach((o) => state[kind].set(o.id, o));
  if (MODE === 'local') persistLocal();
  emit();
  return list;
}
export async function save(kind, obj) { return (await saveMany(kind, [obj]))[0]; }
export async function saveConfig(patch) { return save('config', { ...config(), ...patch, id: 'config' }); }

export async function removeMany(kind, ids) {
  if (!ids.length) return;
  if (MODE === 'cloud') {
    for (let i = 0; i < ids.length; i += 200) {
      const { error } = await sb.from('items').delete().in('id', ids.slice(i, i + 200));
      if (error) throw error;
    }
  }
  ids.forEach((id) => state[kind].delete(id));
  if (MODE === 'local') persistLocal();
  emit();
}
export async function remove(kind, id) { return removeMany(kind, [id]); }

/* ---------- Respaldo ---------- */
export function exportAll() {
  const out = { app: 'javi_app', version: 1, exported_at: new Date().toISOString() };
  KINDS.forEach((k) => { out[k] = all(k); });
  return out;
}
export async function importAll(json) {
  if (!json || typeof json !== 'object') throw new Error('El archivo no tiene el formato esperado.');
  let n = 0;
  for (const k of KINDS) {
    const list = Array.isArray(json[k]) ? json[k].filter((o) => o && typeof o === 'object') : [];
    if (list.length) { await saveMany(k, list); n += list.length; }
  }
  if (!n) throw new Error('El archivo no contiene pacientes, sesiones, registros ni pagos.');
  return n;
}
export async function wipeLocal() {
  if (MODE !== 'local') return;
  localStorage.removeItem(LS_KEY);
  fill([]);
  emit();
}

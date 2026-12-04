-- Consulta · Ps. Javi — esquema de Supabase.
-- Pégalo completo en Supabase → SQL Editor → New query → Run.
-- Una sola tabla guarda pacientes, sesiones, registros, pagos y ajustes (columna "kind").
-- RLS: cada usuario solo puede ver y modificar sus propias filas.
-- Delegados (admin): una cuenta en "delegates" trabaja sobre los datos de otra (acts_for).

create table if not exists public.items (
  id          text primary key,
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('patient', 'session', 'note', 'payment', 'config')),
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);

create index if not exists items_owner_kind_idx on public.items (owner, kind);

alter table public.items enable row level security;

-- Cuentas admin que ven y editan los datos de otra cuenta.
create table if not exists public.delegates (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  acts_for uuid not null references auth.users (id) on delete cascade
);
alter table public.delegates enable row level security;
revoke all on public.delegates from anon, authenticated;

create or replace function public.data_owner() returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce((select acts_for from public.delegates where user_id = auth.uid()), auth.uid());
$$;
revoke all on function public.data_owner() from public, anon;
grant execute on function public.data_owner() to authenticated;

alter table public.items alter column owner set default public.data_owner();

drop policy if exists "items: leer propias" on public.items;
drop policy if exists "items: crear propias" on public.items;
drop policy if exists "items: editar propias" on public.items;
drop policy if exists "items: borrar propias" on public.items;
create policy "items: leer propias"   on public.items for select to authenticated using (owner = public.data_owner());
create policy "items: crear propias"  on public.items for insert to authenticated with check (owner = public.data_owner());
create policy "items: editar propias" on public.items for update to authenticated using (owner = public.data_owner()) with check (owner = public.data_owner());
create policy "items: borrar propias" on public.items for delete to authenticated using (owner = public.data_owner());

-- Para agregar un admin (con los id de auth.users):
-- insert into public.delegates (user_id, acts_for) values ('<id-admin>', '<id-psicologa>');

-- Nadie sin sesión puede leer nada.
revoke all on public.items from anon;
grant select, insert, update, delete on public.items to authenticated;

-- Calendario suscrito (iCloud/iPhone): enlace secreto por cuenta; lo lee la función supabase/functions/ical.
create table if not exists public.calendar_feeds (
  token      text primary key check (length(token) >= 32),
  owner      uuid not null default public.data_owner() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.calendar_feeds enable row level security;
drop policy if exists "feeds: leer" on public.calendar_feeds;
drop policy if exists "feeds: crear" on public.calendar_feeds;
drop policy if exists "feeds: borrar" on public.calendar_feeds;
create policy "feeds: leer"   on public.calendar_feeds for select to authenticated using (owner = public.data_owner());
create policy "feeds: crear"  on public.calendar_feeds for insert to authenticated with check (owner = public.data_owner());
create policy "feeds: borrar" on public.calendar_feeds for delete to authenticated using (owner = public.data_owner());
revoke all on public.calendar_feeds from anon;
grant select, insert, delete on public.calendar_feeds to authenticated;

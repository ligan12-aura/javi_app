-- Consulta · Ps. Javi — esquema de Supabase.
-- Pégalo completo en Supabase → SQL Editor → New query → Run.
-- Una sola tabla guarda pacientes, sesiones, registros, pagos y ajustes (columna "kind").
-- RLS: cada usuario solo puede ver y modificar sus propias filas.

create table if not exists public.items (
  id          text primary key,
  owner       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('patient', 'session', 'note', 'payment', 'config')),
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);

create index if not exists items_owner_kind_idx on public.items (owner, kind);

alter table public.items enable row level security;

drop policy if exists "items: leer propias" on public.items;
drop policy if exists "items: crear propias" on public.items;
drop policy if exists "items: editar propias" on public.items;
drop policy if exists "items: borrar propias" on public.items;

create policy "items: leer propias"   on public.items for select to authenticated using (owner = auth.uid());
create policy "items: crear propias"  on public.items for insert to authenticated with check (owner = auth.uid());
create policy "items: editar propias" on public.items for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "items: borrar propias" on public.items for delete to authenticated using (owner = auth.uid());

-- Nadie sin sesión puede leer nada.
revoke all on public.items from anon;
grant select, insert, update, delete on public.items to authenticated;

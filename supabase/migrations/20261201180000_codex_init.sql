-- Codex: Tabellen für Verlauf, Einstellungen und Hauptkonto.
-- Das Supabase-Projekt wird mit anderen Apps geteilt: nur codex_-Objekte anlegen.

-- Hauptkonto(s): dürfen alle Verläufe lesen (eigene und Gast)
create table if not exists public.codex_admins (
  user_id uuid primary key,
  created_at timestamptz not null default now()
);
alter table public.codex_admins enable row level security;

create policy "codex_admins: eigenen Eintrag lesen" on public.codex_admins
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Ist der angemeldete Nutzer ein Hauptkonto?
create or replace function public.codex_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.codex_admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.codex_is_admin() from public, anon;
grant execute on function public.codex_is_admin() to authenticated;

-- Ist die Sitzung ein anonymer Gast?
create or replace function public.codex_is_guest()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false);
$$;
revoke all on function public.codex_is_guest() from public, anon;
grant execute on function public.codex_is_guest() to authenticated;

-- Verlauf
create table if not exists public.codex_history (
  id uuid primary key,
  user_id uuid not null default auth.uid(),
  owner text not null check (owner in ('guest', 'me')),
  created_at timestamptz not null,
  updated_at timestamptz not null default now(),
  tool text not null check (char_length(tool) <= 40),
  mode text not null default '' check (char_length(mode) <= 40),
  params jsonb not null default '{}'::jsonb,
  input text not null default '' check (char_length(input) <= 20000),
  output text not null default '' check (char_length(output) <= 20000)
);
create index if not exists codex_history_created_idx on public.codex_history (created_at desc);
create index if not exists codex_history_owner_idx on public.codex_history (owner, created_at desc);
create index if not exists codex_history_user_idx on public.codex_history (user_id);
alter table public.codex_history enable row level security;

-- Lesen: Hauptkonto alles; Gäste alle Gast-Einträge; jeder seine eigenen
create policy "codex_history: lesen" on public.codex_history
  for select to authenticated
  using (
    (select public.codex_is_admin())
    or user_id = (select auth.uid())
    or (owner = 'guest' and (select public.codex_is_guest()))
  );

-- Schreiben: nur eigene Zeilen; «me» nur als Hauptkonto, «guest» als Gast oder Hauptkonto
create policy "codex_history: anlegen" on public.codex_history
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      (select public.codex_is_admin())
      or (owner = 'guest' and (select public.codex_is_guest()))
    )
  );

create policy "codex_history: ändern" on public.codex_history
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (
      (select public.codex_is_admin())
      or (owner = 'guest' and (select public.codex_is_guest()))
    )
  );

-- Löschen: Hauptkonto alles, sonst nur eigene
create policy "codex_history: löschen" on public.codex_history
  for delete to authenticated
  using ((select public.codex_is_admin()) or user_id = (select auth.uid()));

-- Einstellungen pro Konto (nur Hauptkonto/angemeldete Nutzer, keine Gäste)
create table if not exists public.codex_settings (
  user_id uuid primary key default auth.uid(),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.codex_settings enable row level security;

create policy "codex_settings: eigene" on public.codex_settings
  for all to authenticated
  using (user_id = (select auth.uid()) and not (select public.codex_is_guest()))
  with check (user_id = (select auth.uid()) and not (select public.codex_is_guest()));

-- Keine Rechte für nicht angemeldete Zugriffe (anon-Rolle)
revoke all on public.codex_admins, public.codex_history, public.codex_settings from anon;

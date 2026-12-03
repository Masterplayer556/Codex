-- Fall-Notizbuch (take-my-usage I14): Notizen, Variablen und gesammelte Ergebnisse je Fall (z. B. Geocache).
-- Jede Person (auch Gäste) sieht und ändert nur die eigenen Fälle.
create table if not exists public.codex_cases (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  notes text not null default '' check (char_length(notes) <= 20000),
  vars text not null default '' check (char_length(vars) <= 2000),
  entries jsonb not null default '[]'::jsonb check (jsonb_typeof(entries) = 'array' and jsonb_array_length(entries) <= 200 and pg_column_size(entries) <= 1000000),
  updated_at timestamptz not null default now()
);
create index if not exists codex_cases_user_idx on public.codex_cases (user_id);
alter table public.codex_cases enable row level security;

create policy "codex_cases: eigene" on public.codex_cases
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.codex_cases from anon;
revoke all on public.codex_cases from authenticated;
grant select, insert, update, delete on public.codex_cases to authenticated;

-- Höchstens 200 Fälle pro Person, Zeit nicht in die Zukunft
create or replace function public.codex_cases_guard() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  n int;
begin
  if new.updated_at > now() + interval '5 minutes' then
    new.updated_at := now();
  end if;
  if tg_op = 'INSERT' then
    select count(*) into n from public.codex_cases where user_id = new.user_id;
    if n >= 200 then
      raise exception 'codex_cases: zu viele Fälle' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists codex_cases_guard on public.codex_cases;
create trigger codex_cases_guard
  before insert or update on public.codex_cases
  for each row execute function public.codex_cases_guard();

-- Gäste mit Fällen nicht aufräumen
create or replace function public.codex_cleanup_guests()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  if not exists (select 1 from public.codex_admins a where a.user_id = (select auth.uid())) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  delete from auth.users u
  where u.is_anonymous
    and u.raw_user_meta_data ->> 'app' = 'codex'
    and u.created_at < now() - interval '30 days'
    and coalesce(u.last_sign_in_at, u.created_at) < now() - interval '30 days'
    and not exists (select 1 from public.codex_history h where h.user_id = u.id)
    and not exists (select 1 from public.codex_settings s where s.user_id = u.id)
    and not exists (select 1 from public.codex_recipes r where r.user_id = u.id)
    and not exists (select 1 from public.codex_cases c where c.user_id = u.id);

  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.codex_cleanup_guests() from public, anon;
grant execute on function public.codex_cleanup_guests() to authenticated;

-- Werkbank-Rezepte: nur im eigenen Konto (keine Gäste, kein Teilen)
create table if not exists public.codex_recipes (
  id uuid primary key,
  user_id uuid not null default auth.uid(),
  name text not null check (char_length(name) between 1 and 100),
  steps jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists codex_recipes_user_idx on public.codex_recipes (user_id);
alter table public.codex_recipes enable row level security;

create policy "codex_recipes: eigene" on public.codex_recipes
  for all to authenticated
  using (user_id = (select auth.uid()) and not (select public.codex_is_guest()))
  with check (user_id = (select auth.uid()) and not (select public.codex_is_guest()));

revoke all on public.codex_recipes from anon;

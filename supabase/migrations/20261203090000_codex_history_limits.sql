-- Grenzen gegen Spam im geteilten Gast-Verlauf und Härtung der Tabellenrechte (take-my-usage B7, B25)

-- Grösse einzelner Einträge begrenzen (Codex speichert nur kurze Texte und Einstellungen)
alter table public.codex_history
  add constraint codex_history_params_size check (pg_column_size(params) <= 16000),
  add constraint codex_history_text_size check (char_length(coalesce(input, '')) <= 20000 and char_length(coalesce(output, '')) <= 20000);

-- Zeit nicht in die Zukunft (ein Eintrag stünde sonst für immer oben) und höchstens 2000 Gast-Einträge pro Gast
create or replace function public.codex_history_guard() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  n int;
begin
  if new.created_at > now() + interval '5 minutes' then
    new.created_at := now();
  end if;
  if tg_op = 'INSERT' and new.owner = 'guest' then
    select count(*) into n from public.codex_history where user_id = new.user_id and owner = 'guest';
    if n >= 2000 then
      raise exception 'codex_history: zu viele Gast-Einträge' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists codex_history_guard on public.codex_history;
create trigger codex_history_guard
  before insert or update on public.codex_history
  for each row execute function public.codex_history_guard();

revoke execute on function public.codex_history_guard() from public, anon, authenticated;

-- TRUNCATE umgeht RLS; REFERENCES und TRIGGER braucht die App nicht
revoke truncate, references, trigger on public.codex_history, public.codex_settings, public.codex_recipes, public.codex_admins from authenticated, anon;

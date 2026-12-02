-- Aufräumen alter Codex-Gäste.
-- Das Projekt teilen sich mehrere Apps: Gelöscht werden NUR anonyme Nutzer mit der Markierung app = 'codex'
-- (setzt Codex beim Anlegen eines Gastes), die seit 30 Tagen nicht aktiv waren und keine Einträge in den
-- codex_-Tabellen haben. Ausführen darf es nur das Hauptkonto (codex_admins); die App ruft es dort höchstens
-- einmal am Tag auf. Gäste anderer Apps und unmarkierte Gäste bleiben unberührt.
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
    and not exists (select 1 from public.codex_recipes r where r.user_id = u.id);

  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.codex_cleanup_guests() from public, anon;
grant execute on function public.codex_cleanup_guests() to authenticated;

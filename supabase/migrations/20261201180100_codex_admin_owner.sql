-- Hauptkonto festlegen: dasselbe Konto wie bei Kalender und Gaming-Bibliothek.
-- Für einen Umzug (z. B. selbst gehostetes Supabase auf dem Pi) die ID anpassen.
insert into public.codex_admins (user_id)
values ('c1ab80e5-418e-437e-95f8-1835c1636d2c')
on conflict (user_id) do nothing;

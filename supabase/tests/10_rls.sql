-- RLS-Tests (take-my-usage I19): Hauptkonto, normales Konto, zwei Gäste, nicht angemeldet.
-- Läuft mit psql -v ON_ERROR_STOP=1; jede verletzte Erwartung bricht mit Fehler ab.
\set admin '''c1ab80e5-418e-437e-95f8-1835c1636d2c'''
\set user1 '''11111111-1111-4111-8111-111111111111'''
\set guest1 '''22222222-2222-4222-8222-222222222222'''
\set guest2 '''33333333-3333-4333-8333-333333333333'''

insert into auth.users (id, email, is_anonymous, raw_user_meta_data) values
  (:admin, 'admin@example.test', false, '{}'),
  (:user1, 'user@example.test', false, '{}'),
  (:guest1, null, true, '{"app":"codex"}'),
  (:guest2, null, true, '{"app":"codex"}');

-- Hilfsfunktion: erwarteter Abbruch wegen Rechten oder RLS
create or replace function public.t_expect_denied(sql text, what text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when insufficient_privilege or check_violation then
    return;
  end;
  raise exception 'FEHLER: erlaubt, sollte verboten sein: %', what;
end $$;
grant execute on function public.t_expect_denied(text, text) to anon, authenticated;

create or replace function public.t_eq(got bigint, want bigint, what text) returns void language plpgsql as $$
begin
  if got is distinct from want then
    raise exception 'FEHLER: % = %, erwartet %', what, got, want;
  end if;
end $$;
grant execute on function public.t_eq(bigint, bigint, text) to anon, authenticated;

-- ── Gast 1 ──
select set_config('request.jwt.claims', format('{"sub":%s,"is_anonymous":true}', to_json(:guest1::text)), false);
set role authenticated;
insert into public.codex_history (id, owner, created_at, tool, input, output) values ('a0000000-0000-4000-8000-000000000001', 'guest', now(), 'caesar', 'KDOOR', 'HALLO');
select public.t_expect_denied($$insert into public.codex_history (id, owner, created_at, tool) values (gen_random_uuid(), 'me', now(), 'caesar')$$, 'Gast schreibt owner=me');
select public.t_expect_denied(format($$insert into public.codex_history (id, user_id, owner, created_at, tool) values (gen_random_uuid(), %L, 'guest', now(), 'caesar')$$, :guest2), 'Gast schreibt für anderen Gast');
select public.t_expect_denied($$insert into public.codex_settings (user_id) values (auth.uid())$$, 'Gast speichert Einstellungen');
select public.t_expect_denied($$insert into public.codex_recipes (id, name) values (gen_random_uuid(), 'R')$$, 'Gast speichert Rezept');
insert into public.codex_cases (id, name, notes) values ('c0000000-0000-4000-8000-000000000001', 'GC1', 'geheim');
select public.t_expect_denied(format($$insert into public.codex_cases (id, user_id, name) values (gen_random_uuid(), %L, 'X')$$, :guest2), 'Gast legt Fall für anderen an');
select public.t_expect_denied($$select public.codex_cleanup_guests()$$, 'Gast räumt Gäste auf');
-- Zeit in der Zukunft wird gekappt
insert into public.codex_history (id, owner, created_at, tool) values ('a0000000-0000-4000-8000-000000000002', 'guest', now() + interval '10 years', 'caesar');
select public.t_eq((select count(*) from public.codex_history where id = 'a0000000-0000-4000-8000-000000000002' and created_at < now() + interval '1 hour'), 1, 'Zukunftszeit gekappt');
reset role;

-- ── Hauptkonto ──
select set_config('request.jwt.claims', format('{"sub":%s,"is_anonymous":false}', to_json(:admin::text)), false);
set role authenticated;
insert into public.codex_history (id, owner, created_at, tool, input, output) values ('b0000000-0000-4000-8000-000000000001', 'me', now(), 'vigenere', 'privat', 'privat');
insert into public.codex_settings (user_id) values (auth.uid());
insert into public.codex_recipes (id, name) values ('d0000000-0000-4000-8000-000000000001', 'Admin-Rezept');
select public.t_eq((select count(*) from public.codex_history), 3, 'Hauptkonto sieht alle Verläufe');
select public.t_eq((select count(*) from public.codex_cases), 0, 'Hauptkonto sieht keine fremden Fälle');
reset role;

-- ── Gast 2 ──
select set_config('request.jwt.claims', format('{"sub":%s,"is_anonymous":true}', to_json(:guest2::text)), false);
set role authenticated;
select public.t_eq((select count(*) from public.codex_history where owner = 'guest'), 2, 'Gäste teilen den Gast-Verlauf');
select public.t_eq((select count(*) from public.codex_history where owner = 'me'), 0, 'Gast sieht privaten Verlauf nicht');
select public.t_eq((select count(*) from public.codex_cases), 0, 'Gast sieht fremde Fälle nicht');
select public.t_eq((select count(*) from public.codex_recipes), 0, 'Gast sieht Rezepte nicht');
select public.t_eq((select count(*) from public.codex_settings), 0, 'Gast sieht Einstellungen nicht');
with u as (update public.codex_history set output = 'x' where id = 'a0000000-0000-4000-8000-000000000001' returning 1) select public.t_eq((select count(*) from u), 0, 'Gast ändert fremden Eintrag');
with d as (delete from public.codex_history where id = 'a0000000-0000-4000-8000-000000000001' returning 1) select public.t_eq((select count(*) from d), 0, 'Gast löscht fremden Eintrag');
with u as (update public.codex_cases set notes = 'x' returning 1) select public.t_eq((select count(*) from u), 0, 'Gast ändert fremden Fall');
reset role;

-- ── Normales Konto (kein Hauptkonto, kein Gast) ──
select set_config('request.jwt.claims', format('{"sub":%s,"is_anonymous":false}', to_json(:user1::text)), false);
set role authenticated;
select public.t_eq((select count(*) from public.codex_history), 0, 'Konto sieht fremde Verläufe nicht');
select public.t_expect_denied($$insert into public.codex_history (id, owner, created_at, tool) values (gen_random_uuid(), 'me', now(), 'caesar')$$, 'Konto schreibt owner=me');
insert into public.codex_recipes (id, name) values ('d0000000-0000-4000-8000-000000000002', 'Mein Rezept');
select public.t_eq((select count(*) from public.codex_recipes), 1, 'Konto sieht nur eigene Rezepte');
select public.t_eq((select count(*) from public.codex_settings), 0, 'Konto sieht fremde Einstellungen nicht');
select public.t_eq((select count(*) from public.codex_admins), 0, 'Konto sieht Hauptkonto-Liste nicht');
select public.t_expect_denied($$update public.codex_recipes set user_id = 'c1ab80e5-418e-437e-95f8-1835c1636d2c'$$, 'Konto schiebt Rezept einem anderen zu');
reset role;

-- ── Nicht angemeldet ──
select set_config('request.jwt.claims', '', false);
set role anon;
select public.t_expect_denied($$select 1 from public.codex_history$$, 'anon liest Verlauf');
select public.t_expect_denied($$select 1 from public.codex_cases$$, 'anon liest Fälle');
select public.t_expect_denied($$select 1 from public.codex_recipes$$, 'anon liest Rezepte');
select public.t_expect_denied($$insert into public.codex_history (id, owner, created_at, tool) values (gen_random_uuid(), 'guest', now(), 'caesar')$$, 'anon schreibt Verlauf');
reset role;

-- ── Gäste-Aufräumen (als Hauptkonto) löscht nur alte Codex-Gäste ohne Daten ──
insert into auth.users (id, is_anonymous, raw_user_meta_data, created_at) values
  ('44444444-4444-4444-8444-444444444444', true, '{"app":"codex"}', now() - interval '60 days'),
  ('55555555-5555-4555-8555-555555555555', true, '{"app":"andere-app"}', now() - interval '60 days');
select set_config('request.jwt.claims', format('{"sub":%s,"is_anonymous":false}', to_json(:admin::text)), false);
set role authenticated;
select public.t_eq((select public.codex_cleanup_guests()), 1, 'Aufräumen entfernt genau den alten Codex-Gast');
reset role;
select public.t_eq((select count(*) from auth.users where id = '55555555-5555-4555-8555-555555555555'), 1, 'Gast einer anderen App bleibt');

\echo 'RLS-Tests: alle Erwartungen erfüllt'

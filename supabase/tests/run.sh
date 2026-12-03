#!/usr/bin/env bash
# RLS-Tests gegen eine LEERE Postgres-Datenbank (nie gegen das echte Projekt!): Auth-Nachbildung, alle Migrationen, Tests.
# Aufruf: DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?DATABASE_URL fehlt}"
case "$DATABASE_URL" in *supabase.co*|*supabase.com*) echo "Abbruch: nicht gegen Supabase ausführen" >&2; exit 1;; esac
run() { psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -o /dev/null -f "$1"; }
run tests/00_stub_auth.sql
for f in migrations/*.sql; do run "$f"; done
run tests/10_rls.sql

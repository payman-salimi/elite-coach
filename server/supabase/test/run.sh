#!/usr/bin/env bash
# Runs coach_schema.sql and the RLS tests against a throwaway local Postgres.
# Needs the Postgres server binaries (initdb, pg_ctl) on PATH or in /usr/lib/postgresql/*/bin.
set -euo pipefail
# Postgres won't run as root; in a root shell (some containers), run as the postgres user.
if [ "$(id -u)" = 0 ] && id postgres >/dev/null 2>&1; then
  exec su postgres -s /bin/bash -c "bash '$(cd "$(dirname "$0")" && pwd)/$(basename "$0")'"
fi
here="$(cd "$(dirname "$0")" && pwd)"
bin="$(dirname "$(command -v initdb 2>/dev/null || ls /usr/lib/postgresql/*/bin/initdb | tail -1)")"
work="$(mktemp -d)"
trap '"$bin/pg_ctl" -D "$work/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$work"' EXIT
"$bin/initdb" -D "$work/db" -U postgres -A trust >/dev/null
"$bin/pg_ctl" -D "$work/db" -o "-k $work -c listen_addresses=''" -l "$work/log" start >/dev/null
psql=(psql -h "$work" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -t -A)
"${psql[@]}" -f "$here/supabase_stub.sql"
"${psql[@]}" -f "$here/../coach_schema.sql"
"${psql[@]}" -f "$here/rls_test.sql"

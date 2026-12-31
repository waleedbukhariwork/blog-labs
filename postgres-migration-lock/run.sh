#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL to an empty disposable PostgreSQL database}"

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
DROP TABLE IF EXISTS migration_accounts;
CREATE TABLE migration_accounts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id bigint NOT NULL,
  email text NOT NULL
);
INSERT INTO migration_accounts (tenant_id, email)
SELECT (n % 1000) + 1, 'user-' || n || '@example.test'
FROM generate_series(1, 100000) AS n;
SQL

blocker_log=$(mktemp)
migration_log=$(mktemp)
reader_log=$(mktemp)
locks_log=$(mktemp)

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 >"$blocker_log" 2>&1 <<'SQL' &
BEGIN;
LOCK TABLE migration_accounts IN ACCESS SHARE MODE;
SELECT pg_sleep(1.5);
COMMIT;
SQL
blocker_pid=$!

sleep 0.1

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 >"$migration_log" 2>&1 <<'SQL' &
\timing on
SET lock_timeout = '800ms';
SET statement_timeout = '2s';
ALTER TABLE migration_accounts ADD COLUMN migration_marker integer;
SQL
migration_pid=$!

sleep 0.1

psql "$DATABASE_URL" -X -A -F '|' >"$locks_log" -c \
  "SELECT mode, granted FROM pg_locks WHERE relation = 'migration_accounts'::regclass ORDER BY granted, mode;"

set +e
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 >"$reader_log" 2>&1 <<'SQL'
\timing on
SET statement_timeout = '300ms';
SELECT count(*) FROM migration_accounts;
SQL
reader_status=$?
wait "$migration_pid"
migration_status=$?
set -e
wait "$blocker_pid"

printf '%s\n' '--- waiting locks observed ---'
cat "$locks_log"

printf '%s\n' '--- queued migration ---'
cat "$migration_log"
printf '%s\n' '--- later reader ---'
cat "$reader_log"

test "$migration_status" -ne 0
test "$reader_status" -ne 0
grep -q 'canceling statement due to lock timeout' "$migration_log"
grep -q 'canceling statement due to statement timeout' "$reader_log"

printf '%s\n' '--- retry after blocker exits ---'
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
\timing on
SET lock_timeout = '800ms';
SET statement_timeout = '2s';
ALTER TABLE migration_accounts ADD COLUMN migration_marker integer;
SELECT count(*) AS rows_after_migration FROM migration_accounts;
SQL

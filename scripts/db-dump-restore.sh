#!/usr/bin/env bash
# Dump Supabase Cloud → restore into the VPS/local Postgres container.
#
# Prerequisites:
#   - SUPABASE_DB_URL in .env (Settings → Database → URI, use session mode / direct)
#   - docker compose stack with service `postgres` running
#   - pg_dump / psql on PATH (or use the postgres container for restore)
#
# Usage (from repo root):
#   ./scripts/db-dump-restore.sh                 # dump + restore into n8n compose
#   COMPOSE_FILE=docker-compose.prod.yml ./scripts/db-dump-restore.sh
#   ./scripts/db-dump-restore.sh --dump-only
#   ./scripts/db-dump-restore.sh --restore-only dumps/radar-latest.sql

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

COMPOSE_FILE="${COMPOSE_FILE:-n8n/docker-compose.yml}"
COMPOSE=(docker compose -f "$COMPOSE_FILE")
DUMP_DIR="${DUMP_DIR:-dumps}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DUMP_PATH="${DUMP_DIR}/radar-${STAMP}.sql"
MODE="all"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dump-only) MODE=dump; shift ;;
    --restore-only) MODE=restore; DUMP_PATH="$2"; shift 2 ;;
    *) echo "Unknown arg: $1"; exit 1 ;;
  esac
done

mkdir -p "$DUMP_DIR"

dump() {
  if [[ -z "${SUPABASE_DB_URL:-}" ]]; then
    echo "Set SUPABASE_DB_URL in .env (Supabase → Project Settings → Database)."
    exit 1
  fi
  echo "Dumping public schema from Supabase..."
  pg_dump --no-owner --no-acl --schema=public --format=plain \
    --exclude-schema=auth --exclude-schema=storage --exclude-schema=realtime \
    "$SUPABASE_DB_URL" -f "$DUMP_PATH"
  ln -sfn "$(basename "$DUMP_PATH")" "$DUMP_DIR/radar-latest.sql"
  echo "Wrote $DUMP_PATH"
}

restore() {
  if [[ ! -f "$DUMP_PATH" ]]; then
    echo "Dump not found: $DUMP_PATH"
    exit 1
  fi
  echo "Waiting for postgres..."
  "${COMPOSE[@]}" up -d postgres
  "${COMPOSE[@]}" exec -T postgres pg_isready -U "${POSTGRES_USER:-radar}" -d "${POSTGRES_DB:-radar}"

  echo "Restoring $DUMP_PATH into container postgres..."
  # Drop+recreate public objects carefully: truncate is safer if schema already applied via init.
  "${COMPOSE[@]}" exec -T postgres \
    psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER:-radar}" -d "${POSTGRES_DB:-radar}" \
    -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO PUBLIC;"

  # Re-apply roles stub if needed
  "${COMPOSE[@]}" exec -T postgres \
    psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER:-radar}" -d "${POSTGRES_DB:-radar}" \
    < db/init/00-roles.sql

  "${COMPOSE[@]}" exec -T postgres \
    psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER:-radar}" -d "${POSTGRES_DB:-radar}" \
    < "$DUMP_PATH"

  echo "Restore complete. Smoke check:"
  "${COMPOSE[@]}" exec -T postgres \
    psql -U "${POSTGRES_USER:-radar}" -d "${POSTGRES_DB:-radar}" \
    -c "SELECT count(*) AS radar_items FROM public.radar_items; SELECT count(*) AS radar_daily FROM public.radar_daily;"
}

case "$MODE" in
  dump) dump ;;
  restore) restore ;;
  all) dump; DUMP_PATH="$DUMP_DIR/radar-latest.sql"; restore ;;
esac

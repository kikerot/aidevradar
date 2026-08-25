#!/bin/bash
# Applies supabase/migrations in filename order on first database init only.
set -euo pipefail

MIG_DIR="${MIGRATIONS_DIR:-/migrations}"

if [[ ! -d "$MIG_DIR" ]]; then
  echo "No migrations directory at $MIG_DIR — skipping schema apply."
  exit 0
fi

echo "Applying radar schema from $MIG_DIR ..."
shopt -s nullglob
files=("$MIG_DIR"/*.sql)
IFS=$'\n' sorted=($(printf '%s\n' "${files[@]}" | sort))
unset IFS

for f in "${sorted[@]}"; do
  echo "→ $(basename "$f")"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f "$f"
done

echo "Schema apply complete (${#sorted[@]} files)."

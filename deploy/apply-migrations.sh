#!/usr/bin/env bash
# Apply supabase/migrations onto an already-initialized Postgres volume.
# Safe to re-run for files that use IF NOT EXISTS / DROP IF EXISTS.
# Does NOT re-apply seed inserts blindly — pass filenames or use --pending.
set -euo pipefail
cd "$(dirname "$0")/.."

compose=(docker compose -f docker-compose.prod.yml)
MIG_DIR="${MIG_DIR:-supabase/migrations}"

files=()
if [[ "${1:-}" == "--all" ]]; then
  while IFS= read -r f; do files+=("$f"); done < <(ls -1 "$MIG_DIR"/*.sql | sort)
else
  files=("$@")
fi

if [[ ${#files[@]} -eq 0 ]]; then
  echo "Usage: $0 --all | $0 supabase/migrations/FILE.sql [...]" >&2
  exit 1
fi

for f in "${files[@]}"; do
  echo "→ $(basename "$f")"
  "${compose[@]}" exec -T postgres psql -v ON_ERROR_STOP=1 -U radar -d radar < "$f"
done

echo "Migrations applied (${#files[@]} files)."

#!/usr/bin/env bash
# Restore a backup made by backup.sh into the production database.
# Usage: docker/scripts/restore.sh backups/gestion_arca-YYYYmmdd-HHMMSS.sql.gz [--yes]
# DESTRUCTIVE: replaces current data. Stop app and worker first:
#   docker compose -f docker/compose.prod.yml --env-file docker/prod.env stop app worker
set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 ]]; then
  echo "Usage: $0 <backup.sql.gz> [--yes]" >&2
  exit 2
fi
file="$1"
[[ -f "$file" ]] || { echo "File not found: $file" >&2; exit 1; }
file="$(cd "$(dirname "$file")" && pwd)/$(basename "$file")"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
ENV_FILE="${COMPOSE_ENV_FILE:-docker/prod.env}"
COMPOSE=(docker compose -f docker/compose.prod.yml --env-file "$ENV_FILE")

gzip -t "$file"

if [[ "${2:-}" != "--yes" ]]; then
  read -r -p "This REPLACES the production database with $file. Type 'restore' to continue: " answer
  [[ "$answer" == "restore" ]] || { echo "Aborted."; exit 1; }
fi

# shellcheck disable=SC2016 # vars must expand inside the container
gunzip -c "$file" \
  | "${COMPOSE[@]}" exec -T postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 --single-transaction'

echo "Restore complete. Restart services:"
echo "  ${COMPOSE[*]} up -d app worker"

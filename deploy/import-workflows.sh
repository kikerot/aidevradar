#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

compose=(docker compose -f docker-compose.prod.yml)

# Credentials: create Radar Postgres once in the UI or import a decrypted JSON
# generated from POSTGRES_* (see n8n/bootstrap-credentials.ps1 for the local equivalent).

for file in \
  ai-radar-github-collector.json \
  ai-radar-skills-collector.json \
  ai-radar-mcp-collector.json \
  ai-radar-llm-collector.json \
  ai-radar-youtube-collector.json \
  ai-radar-tools-monitor.json \
  ai-radar-tools-discovery.json \
  ai-radar-daily-builder.json \
  ai-radar-developer-news-collector.json \
  ai-radar-news-signal-refresh.json
do
  "${compose[@]}" exec -u node n8n n8n import:workflow --input="/workflows/${file}"
done

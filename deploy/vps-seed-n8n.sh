#!/bin/bash
set -euo pipefail
cd /opt/radar-ai

echo "=== schema ==="
docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U radar -d radar -c "select to_regclass('public.radar_catalog') as catalog, to_regclass('public.youtube_video_radar') as yvr;"
docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U radar -d radar -c "select count(*) as items from radar_items;"
docker logs radar-ai-postgres-1 2>&1 | grep -E 'Schema apply|ERROR' | tail -20 || true

echo "=== seed credentials ==="
PW=$(grep '^POSTGRES_PASSWORD=' .env | cut -d= -f2-)
DB=$(grep '^POSTGRES_DB=' .env | cut -d= -f2- || true)
USER=$(grep '^POSTGRES_USER=' .env | cut -d= -f2- || true)
DB=${DB:-radar}
USER=${USER:-radar}
GH=$(grep '^GITHUB_TOKEN=' .env | cut -d= -f2- || true)
GROQ=$(grep '^GROQ_API_KEY=' .env | cut -d= -f2- || true)

export PW DB USER GH GROQ
python3 - <<'PY'
import json, os
pw = os.environ["PW"]
db = os.environ["DB"]
user = os.environ["USER"]
gh = os.environ.get("GH") or ""
groq = os.environ.get("GROQ") or ""
creds = [{
  "id": "radar-postgres-local",
  "name": "Radar Postgres",
  "type": "postgres",
  "data": {
    "host": "postgres",
    "port": 5432,
    "database": db,
    "user": user,
    "password": pw,
    "ssl": "disable",
    "sshTunnel": False,
  },
}]
if gh:
  creds.append({
    "id": "b20a46ae-d529-4370-a599-7169420b2666",
    "name": "GitHub Token",
    "type": "httpHeaderAuth",
    "data": {"name": "Authorization", "value": f"Bearer {gh}"},
  })
if groq:
  creds.append({
    "id": "caHhLvh7715Qtow2",
    "name": "Groq account",
    "type": "groqApi",
    "data": {"apiKey": groq},
  })
open("/tmp/n8n-creds.json", "w").write(json.dumps(creds))
print(f"wrote {len(creds)} credentials")
PY

docker cp /tmp/n8n-creds.json radar-ai-n8n-1:/tmp/n8n-creds.json
docker compose -f docker-compose.prod.yml exec -u node -T n8n \
  n8n import:credentials --input=/tmp/n8n-creds.json
rm -f /tmp/n8n-creds.json

echo "=== import workflows ==="
for f in \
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
  docker compose -f docker-compose.prod.yml exec -u node -T n8n \
    n8n import:workflow --input="/workflows/$f"
done

docker compose -f docker-compose.prod.yml exec -u node -T n8n n8n list:workflow || true
echo DONE

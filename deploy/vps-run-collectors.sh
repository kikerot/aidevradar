#!/bin/bash
set -euo pipefail
cd /opt/radar-ai
source /root/.n8n-owner.env
N8N=http://127.0.0.1:5678
JAR=$(mktemp)
trap 'rm -f "$JAR"' EXIT

curl -sS -c "$JAR" -X POST "$N8N/rest/login" -H 'Content-Type: application/json' \
  -d "{\"emailOrLdapLoginId\":\"$N8N_OWNER_EMAIL\",\"password\":\"$N8N_OWNER_PASSWORD\"}" >/dev/null

IDS=(
  aiRadarLlmCollector
  aiRadarMcpCollector
  aiRadarGithubCollector
  aiRadarSkillsCollector
  aiRadarYoutubeCollector
  aiRadarToolsDiscovery
  aiRadarToolsMonitor
  aiRadarDailyBuilder
)

for id in "${IDS[@]}"; do
  curl -sS -b "$JAR" "$N8N/rest/workflows/$id" -o /tmp/wf.json
  VID=$(python3 -c "import json; d=json.load(open('/tmp/wf.json')); d=d.get('data',d); print(d.get('versionId') or '')")
  code=$(curl -sS -b "$JAR" -X POST "$N8N/rest/workflows/$id/activate" \
    -H 'Content-Type: application/json' \
    -d "{\"versionId\":\"$VID\"}" -o /tmp/act.json -w '%{http_code}')
  echo "activate $id http=$code"
done

# Kick collectors (not daily builder yet — needs data first)
for id in aiRadarLlmCollector aiRadarMcpCollector aiRadarGithubCollector aiRadarSkillsCollector aiRadarYoutubeCollector; do
  code=$(curl -sS -b "$JAR" -X POST "$N8N/rest/workflows/$id/run" \
    -H 'Content-Type: application/json' \
    -d '{"triggerToStartFrom":{"name":"When clicking Test workflow"}}' \
    -o /tmp/run.json -w '%{http_code}')
  echo "run $id http=$code $(head -c 120 /tmp/run.json)"
done

echo "Waiting 3 minutes for collectors..."
sleep 180

docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U radar -d radar -c "select type, count(*) from radar_items group by type order by 1;"
docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U radar -d radar -c "select count(*) as metrics from radar_metrics; select count(*) as daily from radar_daily;"

# Daily builder after some data
code=$(curl -sS -b "$JAR" -X POST "$N8N/rest/workflows/aiRadarDailyBuilder/run" \
  -H 'Content-Type: application/json' \
  -d '{"triggerToStartFrom":{"name":"When clicking Test workflow"}}' \
  -o /tmp/run-daily.json -w '%{http_code}')
echo "run daily http=$code $(head -c 120 /tmp/run-daily.json)"
sleep 60
docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U radar -d radar -c "select radar_date from radar_daily order by radar_date desc limit 5;"

echo DONE

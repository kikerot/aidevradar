#!/bin/bash
set -euo pipefail
cd /opt/radar-ai

docker compose -f docker-compose.prod.yml exec -T postgres psql -U radar -d radar <<'SQL'
select type,
  count(*) as n,
  count(*) filter (where seo_indexable) as idx,
  count(*) filter (where slug is not null) as with_slug,
  count(*) filter (where developer_value_score is not null) as with_value,
  count(*) filter (where trend_score is not null) as with_trend,
  count(*) filter (where youtube_impact_score is not null) as with_yt,
  count(*) filter (where developer_relevance_score is not null) as with_rel
from radar_items
group by type
order by 1;

select count(*) as public_videos_ge40
from youtube_video_radar
where coalesce(developer_relevance_score,0) >= 40;

select radar_date,
  jsonb_array_length(coalesce(videos,'[]'::jsonb)) as n_videos,
  jsonb_array_length(coalesce(llms,'[]'::jsonb)) as n_llms,
  jsonb_array_length(coalesce(mcps,'[]'::jsonb)) as n_mcps,
  jsonb_array_length(coalesce(repos,'[]'::jsonb)) as n_repos
from radar_daily;
SQL

source /root/.n8n-owner.env
python3 <<'PY'
import json, urllib.request, http.cookiejar
N8N = "http://127.0.0.1:5678"
email = None
password = None
for line in open("/root/.n8n-owner.env"):
    if line.startswith("N8N_OWNER_EMAIL="):
        email = line.split("=",1)[1].strip()
    if line.startswith("N8N_OWNER_PASSWORD="):
        password = line.split("=",1)[1].strip()
cj = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
req = urllib.request.Request(
    N8N + "/rest/login",
    data=json.dumps({"emailOrLdapLoginId": email, "password": password}).encode(),
    headers={"Content-Type": "application/json"},
)
opener.open(req).read()

def walk(obj, path=""):
    if isinstance(obj, dict):
        if "message" in obj and ("error" in path.lower() or obj.get("name") or "stack" in obj):
            yield path, obj.get("message"), obj.get("name")
        if obj.get("error"):
            err = obj["error"]
            if isinstance(err, dict):
                yield path+".error", err.get("message"), (err.get("node") or {}).get("name") if isinstance(err.get("node"), dict) else None
            else:
                yield path+".error", str(err)[:300], None
        for k,v in obj.items():
            yield from walk(v, path+"."+str(k))
    elif isinstance(obj, list):
        for i,v in enumerate(obj[:50]):
            yield from walk(v, path+f"[{i}]")

for eid in (3,4,5):
    raw = opener.open(N8N + f"/rest/executions/{eid}?includeData=true").read()
    j = json.loads(raw)
    d = j.get("data", {})
    print(f"==== {eid} {d.get('workflowId')} {d.get('status')}")
    payload = d.get("data")
    found = list(walk(payload))[:12]
    if not found:
        print(" payload type", type(payload), "preview", str(payload)[:250])
    for path, msg, name in found:
        print(f"  {name or path}: {msg}")
PY

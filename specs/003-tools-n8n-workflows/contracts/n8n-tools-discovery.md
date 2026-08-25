# Contract: n8n AI Radar — Tools Discovery

**Workflow file**: `n8n/ai-radar-tools-discovery.json`  
**Visible name**: `AI Radar — Tools Discovery`  
**active**: `false` until imported and tested  
**Runbook**: `docs/n8n/tools-discovery.md`

## Triggers

- Manual
- Schedule: cron `0 8 * * *` timezone `Europe/Madrid` (editable; **before** Monitor)
- Optional `TOOLS_DISCOVERY_LIMIT` (default 5, matching current collector `LIMIT 5`)

## Pipeline

```text
Load discovery signals (GitHub repos already in radar_items)
  → Code: canonicalize name/github/domain keys (lib/tools/canonicalize.ts parity)
  → Exclude existing tools + tool_aliases collisions
  → Developer-relevance text filter (cli / agent / IDE / copilot / …)
  → Resolve official URLs only if already present on the repo row (do not invent)
  → INSERT radar_items type=tool
        default: candidate, needs_review, seo_indexable=false, no tool_plans
  → INSERT tool_sources for github (and homepage/pricing only if URL known)
  → ON CONFLICT (url) / alias unique → do nothing
  → summary counters
```

Discovery ≠ verification. **No** Groq pricing extract on this workflow in V1.

## Sources allowed (V1)

- `radar_items.type = 'repo'` with `github.com` URL (same intent as current `Discover GitHub candidates` node).
- Not Product Hunt.
- Not third-party directories as pricing authority.

## Credentials

| n8n credential | Use |
|----------------|-----|
| **Radar Postgres** | All SQL |

No Groq required for V1 Discovery.

## Writes

| Table | Operation |
|-------|-----------|
| `radar_items` | INSERT tool candidate (`source = 'github-discovery'`), `url` suffix `#aidevradar-tool` if needed to avoid UNIQUE clash with the repo URL |
| `tool_aliases` | INSERT `ON CONFLICT DO NOTHING` |
| `tool_sources` | INSERT github (and others only with known official URLs) |

**Forbidden**: `tool_plans` / snapshots / verified prices from README or search snippets; `publish_status = published` without operator or a later Monitor cycle on real pricing sources; Product Hunt inserts.

## Idempotency

- `NOT EXISTS` on `github_url` / `url` / `tool_aliases.github`.
- `ON CONFLICT (url) DO NOTHING`.
- Second identical run: `candidatesDiscovered = 0` new rows.

## Confidence

| State | Rule (V1) |
|-------|-----------|
| `NEEDS_REVIEW` | Default GitHub existence path |
| `REJECTED` | Fails developer-relevance filter (not inserted) |
| `HIGH` / published | Only if official homepage **and** pricing URL already stored on the signal row and no alias collision — still no invented numeric prices |

Monitor becomes responsible once `tool_sources` for `pricing`/`changelog` exist and `active = true`.

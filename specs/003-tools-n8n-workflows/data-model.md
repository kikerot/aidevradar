# Data Model: Explicit n8n Workflows for AI Tools

**Feature**: `specs/003-tools-n8n-workflows`  
**Date**: 2026-08-25

No new entity tables. Workflows read/write the schema from `supabase/migrations/20260825120000_radar_items_tools.sql`.

## Entities (existing)

### Tool (`radar_items`, `type = 'tool'`)

| Field | Monitor | Discovery |
|-------|---------|-----------|
| `id`, `name`, `slug`, `url` | Read; update scores / github stats if joined | Insert candidate or published |
| `publish_status` | Prefer `published` + active sources | `candidate` until high-confidence official sources exist |
| `needs_review`, `seo_indexable` | Unchanged unless scores/SEO refresh | `needs_review = true`, `seo_indexable = false` on GitHub-only inserts |
| `github_url`, `official_domain` | Join to repo / aliases | Set when known; never invent |
| Score components, `is_breakout` | Recalc after meaningful plan/event writes using `lib/tools` rules | Optional after published+plans only (V1 GitHub path: skip) |
| `first_seen` | Never overwrite with `now()` on merge | Set once on insert |

### Official source (`tool_sources`)

| Field | Role |
|-------|------|
| `source_type` | `homepage` \| `pricing` \| `docs` \| `changelog` \| `release_notes` \| `github` \| `status` |
| `url` | HTTPS preferred; validated before fetch |
| `active` | Monitor processes `active = true` only |
| `content_hash`, `previous_content_hash` | Full-page hash after normalize |
| `region_hash`, `previous_region_hash` | Pricing/changelog region |
| `last_checked_at` | Every successful or failed check |
| `last_changed_at` | Only when relevant content hash/region changed |
| `status` | `ok` \| `unchanged` \| `changed` \| `error` \| `source_unavailable` |
| `parse_status` | `ok` \| `partial` \| `failed` \| `skipped_unchanged` \| `needs_browser` |
| Unique | `(tool_id, source_type)` |

Monitor eligibility: `radar_items.type = 'tool'` AND at least one `tool_sources.active`. Do not hardcode tool names.

### Source revision (`tool_source_revisions`)

Insert when Monitor decides the region/full content changed (before LLM). Cap `normalized_text` (existing CHECK 200k).

### Plan + snapshot (`tool_plans`, `tool_plan_snapshots`)

- UPSERT plans by `(tool_id, plan_slug)`.
- Snapshots INSERT-only (trigger forbids UPDATE).
- Snapshot `content_hash` uniqueness (partial index) supports idempotent inserts.
- Fetch failure: **no** UPDATE that sets `price` NULL.

### Event (`tool_events`)

Closed `event_type` list in CHECK. Feature may add:

`PLAN_RENAMED`, `FREE_TRIAL_ADDED`, `FREE_TRIAL_REMOVED`, `TRIAL_CHANGED`

Idempotency: do not insert a second row for the same `(tool_id, event_type, plan_slug, previous_value, new_value)` within the same UTC day if the comparable plan snapshot hash did not change. Prefer: insert event only when a new `tool_plan_snapshots` row was inserted or changelog classifier emits a new material event with distinct `raw_diff` hash.

### Alias (`tool_aliases`)

`UNIQUE (alias_type, alias_value)`. Discovery MUST consult aliases (`name`, `domain`, `github`, `url`) before insert. Merge rule if collision: published wins; else oldest `first_seen` (existing runbook).

## State machines

### Source check (Monitor)

```text
fetch
  ├─ HTTP fail / empty     → SOURCE_UNAVAILABLE / FETCH_FAILED
  │                          last_checked_at; keep plans; no LLM
  └─ body OK
       hash vs previous
         ├─ unchanged      → UNCHANGED; last_checked_at; no LLM
         └─ changed        → store revision → extract → validate
                             ├─ parse fail → PARSE_FAILED; keep plans
                             └─ ok → plans + snapshot? + events + scores
```

Homepage/docs/github/status: hash + `last_checked_at` only (no LLM), even if full page changed (nav noise).

### Candidate (Discovery)

```text
signal (repo)
  → normalize + alias keys
  → exists? → stop
  → developer-relevance text? → no → skip (rejected count)
  → official pricing URL resolvable without invention?
       no  → candidate + needs_review + github source only
       yes → tool + tool_sources (homepage/pricing/…) + still no unverified prices
```

V1 default: GitHub path always `needs_review` (current collector). “High confidence published” is allowed only when official URLs are already on the repo/tool row and aliases do not collide.

## Validation rules

1. LLM output must match [001 llm-pricing-extract.schema.json](../001-tools-intelligence/contracts/llm-pricing-extract.schema.json).
2. Numbers not literal in DATA → `null`.
3. `percentage_change` only when both sides numeric and previous ≠ 0 (`lib/tools/change.ts`).
4. Composite Tool Radar Score is SQL `tool_radar_score` / `score.ts`, never LLM.
5. `refresh_tool_seo()` after Monitor cycle that changed published tools.

## Migration notes

| Change | When |
|--------|------|
| Extend `tool_events_type_check` + TS `TOOL_EVENT_TYPES` | If Monitor will persist trial/rename types |
| Unique/idempotency index on events | Only if INSERT-only cannot be made idempotent in Code |
| New tables | **Forbidden** |

# Contract: Ops panel HTTP / Server Actions

**Surface**: Next.js `/ops/tools` (App Router)  
**AuthN**: Supabase session  
**AuthZ**: email ∈ `OPS_OPERATOR_EMAILS`  
**Data**: Postgres via `DATABASE_URL` (server only)

## Gate

Every page and mutation:

1. No session → redirect/sign-in or 401
2. Session email not allowlisted → 403 (no mutation side effects)
3. Allowlisted → proceed

## Routes (UI)

| Path | Purpose |
|------|---------|
| `/ops/tools` | List/search; filters: missing pricing source, needs category, publish_status |
| `/ops/tools/new` | Create candidate tool |
| `/ops/tools/[id]` | Edit identity, pricing URL, categories, publish, check now |

Unauthenticated and non-allowlisted users must not receive mutation forms that work.

## Server Actions (logical)

Names are illustrative; implement under `lib/ops/`.

### `createTool`

**Input**: `{ name, slug?, short_description, homepage_url?, pricing_url, primary_category?, secondary_categories? }`  
**Rules**: validate URLs; hard-block duplicate name alias / official domain; insert `radar_items` (`type=tool`, `publish_status=candidate`); upsert `tool_sources` pricing; upsert aliases; Tier‑2 → `authoritative=false` + warning flag in result.  
**Output**: `{ tool_id, slug, warnings[] }` or typed error `DUPLICATE_TOOL` with `existing_id`.

### `updateToolIdentity`

**Input**: ids + editable identity fields (not prices/limits).  
**Rules**: same duplicate checks excluding self; never accept numeric price fields.

### `setPricingSource`

**Input**: `{ tool_id, url }`  
**Rules**: URL required/valid; upsert pricing `tool_sources`; set `authoritative` from Tier‑2 heuristic; sync denorm URL columns; do not clear plans.  
**Output**: `{ authoritative, warning? }`.

### `setCategories`

**Input**: `{ tool_id, primary_category, secondary_categories[] }`  
**Rules**: slugs must exist in `tool_categories` and be `active` (or allow inactive only if already assigned — prefer active-only for new assigns).

### `setPublishStatus`

**Input**: `{ tool_id, publish_status: 'candidate' | 'published' }`  
**Rules**: no verification prerequisite; do not invent `seo_indexable=true` beyond existing Tools rules/helpers.

### `createCategory` / `renameCategory`

**Input**: slug, labels, sort_order.  
**Delete**: blocked while referenced.

### `checkToolNow`

**Input**: `{ tool_id }`  
**Rules**: allowlisted only; POST to Monitor webhook (see [n8n-tools-monitor-check-now.md](./n8n-tools-monitor-check-now.md)); return accepted/queued. UI polls or reloads source status — no fake “verified” until Monitor writes.

## Public surfaces (unchanged contracts)

Public Tools directory/filter remains [001 public-http](../../001-tools-intelligence/contracts/public-http.md). Ops must not add public mutation endpoints.

## Revalidate

After publish or meaningful identity change that affects public listing, optionally `POST /api/revalidate` with `x-radar-secret` (same as collectors). Check-now relies on Monitor’s existing dirty revalidate when plans/events change.

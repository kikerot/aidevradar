# Data model: AI Tools Intelligence

PostgreSQL via `supabase/migrations`. All new `radar_items` columns are **nullable** (or have defaults) so repos, skills, MCP, models, and videos are unchanged.

## Existing tables / views reused

| Object | Role for Tools |
|--------|----------------|
| `radar_items` | Canonical tool row, `type = 'tool'` |
| `radar_metrics` | Optional daily adoption snapshot if a linked repo exists (stars/forks). Not the plan matrix |
| `radar_daily` | Add `tools jsonb` (same pattern as `videos`) |
| `radar_scores` | Recreate: add `when ri.type = 'tool'` composite formula |
| `radar_catalog` | Recreate: expose denormalized tool listing fields |
| `radar_trending` / `*_growth` | Joined only for linked repos, not for tool type directly |
| `touch_radar_item_last_seen` | Already preserves `first_seen`; do not bypass |
| RLS | Keep enabled; `service_role` / owner (`radar`) for n8n; public site uses server `DATABASE_URL` (existing `postgres` client) |

## Schema changes on `radar_items`

Widen check:

```text
type in ('repo', 'skill', 'mcp', 'llm', 'video', 'tool')
```

Add nullable tool columns (do **not** add full plan lists here):

| Column | Purpose |
|--------|---------|
| `short_description` | One-line directory copy |
| `pricing_url`, `docs_url`, `changelog_url`, `github_url`, `status_url`, `logo_url` | Official / display URLs (`url` = homepage) |
| `official_domain` | Registrable domain for canonicalization |
| `categories` | `text[]` secondary tags; `category` (existing) = primary |
| `free_available` | boolean |
| `free_type` | enum-like text: see Pricing labels |
| `pricing_labels` | `text[]` multi-label: FREE, FREE_WITH_LIMITS, … |
| `free_plan_name` | text |
| `free_limit_value` | numeric, **null if unknown** |
| `free_limit_unit`, `free_limit_period` | text |
| `free_limit_text`, `free_limit_notes` | original wording |
| `requires_payment_method` | boolean |
| `trial_days` | integer |
| `cheapest_paid_price`, `cheapest_paid_currency`, `cheapest_paid_period` | listing denorm from plans |
| `self_hosted`, `byok` | boolean (`is_open_source` already exists) |
| `pricing_verified_at`, `changelog_checked_at`, `latest_release_at` | timestamptz |
| `pricing_source_url` | last official pricing URL used |
| `last_changed_at` | last material tool event |
| `linked_repo_id` | uuid FK → `radar_items(id)` ON DELETE SET NULL |
| `publish_status` | `candidate` \| `published` \| `rejected` (default `published` for seed) |
| `needs_review` | boolean default false |
| `developer_relevance_score` | already exists (videos); reuse for tools 0–100 |
| `price_value_score`, `community_score`, `documentation_score`, `updates_score`, `adoption_score` | numeric 0–100 components |
| `is_breakout` | already exists; Tools uses extra-signal rule |

Do not treat existing `is_free` as source of truth for Tools. Collector may set it as a **derived** convenience for generic catalog columns; UI reads `pricing_labels` / plans.

## New tables

### `tool_categories`

Configurable taxonomy (not hardcoded in every component).

- `slug` PK (e.g. `ai-ide`)
- `label_en`, `label_es`
- `sort_order`, `active`

Seed the spec’s initial list including `other`.

### `tool_aliases`

Canonicalization.

- `id`
- `tool_id` FK → `radar_items` ON DELETE CASCADE
- `alias_type`: `domain` \| `github` \| `name` \| `url`
- `alias_value` (normalized)
- UNIQUE (`alias_type`, `alias_value`)

### `tool_plans`

Current plans (mutable current row; history is snapshots).

- `id` uuid PK
- `tool_id` FK CASCADE
- `plan_name`, `plan_slug` (unique per tool)
- `description` text
- `price` numeric **nullable** (null if custom/enterprise/unknown)
- `currency` text (ISO)
- `billing_period`: `monthly` \| `annual` \| `usage` \| `custom` \| `free` \| `unknown`
- `annual_price`, `monthly_equivalent` numeric nullable
- `is_free`, `is_trial`, `is_enterprise`, `is_custom_pricing` boolean
- `trial_days` int nullable
- `free_limit_value` numeric nullable
- `free_limit_unit`, `free_limit_period`, `free_limit_text`
- `features` jsonb (string array)
- `source_url` text
- `last_verified_at` timestamptz
- `active` boolean default true
- `created_at`, `updated_at`
- UNIQUE (`tool_id`, `plan_slug`)

### `tool_plan_snapshots`

**Insert-only** historical records. No UPDATE of payload columns.

- `id`
- `plan_id` FK (nullable if plan removed; keep `tool_id` + `plan_slug` denorm)
- `tool_id` FK
- `captured_at` timestamptz default now()
- Copy of comparable fields: name, slug, price, currency, billing_period, limits, trial, flags
- `content_hash` of the serialized comparable payload
- `source_url`

Unique optional: (`tool_id`, `plan_slug`, `captured_at`) or hash+tool+slug to avoid duplicate same-day no-ops.

### `tool_sources`

Monitored URLs.

- `id`
- `tool_id` FK CASCADE
- `source_type`: `homepage` \| `pricing` \| `docs` \| `changelog` \| `release_notes` \| `github` \| `status`
- `url` text not null
- `authoritative` boolean
- `active` boolean
- `content_hash`, `previous_content_hash`
- `region_hash`, `previous_region_hash`
- `last_checked_at`, `last_changed_at`
- `status`: `ok` \| `unchanged` \| `changed` \| `error` \| `source_unavailable`
- `parse_status`: `ok` \| `partial` \| `failed` \| `skipped_unchanged` \| `needs_browser`
- `error_message` text
- `http_status` int
- UNIQUE (`tool_id`, `source_type`) for the primary URL of that type (allow extra rows later with `ordinal` if needed)

### `tool_source_revisions`

Normalized text when `region_hash` changes (for diffs / audit). Cap size (e.g. 200k chars). Untrusted; never rendered as HTML.

### `tool_events`

First-class Radar signals.

- `id`
- `tool_id` FK
- `event_type` text (see states)
- `title`, `summary`
- `previous_value`, `new_value` text
- `percentage_change` numeric nullable
- `source_url`
- `detected_at`, `effective_at`
- `importance_score`, `developer_impact_score` numeric 0–100
- `verified` boolean
- `raw_diff` text
- `ai_analysis` jsonb (confidence, evidence; not shown as verified fact)
- `published_to_daily` boolean default false

### `tool_relations`

- `tool_id`, `related_tool_id` FK
- `relation_type`: `alternative` \| `related_repo` (prefer `linked_repo_id`) \| `related_model` \| `related_mcp` \| `related_skill` \| `related_video`
- `related_item_id` uuid nullable for cross-family links
- UNIQUE pair + type

## Views to add or replace

### `radar_scores` (replace)

For `type = 'tool'`:

```text
radar_score =
  usefulness×0.30 + adoption×0.20 + updates×0.15 + price_value×0.15
  + maturity×0.10 + community×0.05 + documentation×0.05
```

`radar_priority` from score bands **except** BREAKOUT requires `is_breakout = true`. If score ≥ 95 and `is_breakout` is false → `must_try`.

### `radar_catalog` (replace)

Join new listing columns: pricing labels, free limit summary, cheapest paid, verification timestamp, `publish_status` filter in queries not necessarily in the view (view can include all types; Next filters `type = 'tool' AND publish_status = 'published'`).

### `tool_verification` (new)

`tool_id`, derived `verification_status`, `pricing_verified_at`, `pricing_source_url`.

### `tool_plan_changes` (new)

Analogous to `llm_price_changes`: compare latest snapshot vs previous for same `plan_slug` (LATERAL), expose `%` when both prices numeric and > 0.

## State machines

### Publish

`candidate` → (`published` | `rejected`) via operator (SQL/n8n). Public site: `published` only.

### Source check

`ok` / `unchanged` / `changed` / `error` / `source_unavailable`. Error does not null out plans.

### Event types

`PRICE_INCREASE`, `PRICE_DECREASE`, `FREE_LIMIT_INCREASE`, `FREE_LIMIT_DECREASE`, `NEW_FREE_PLAN`, `FREE_PLAN_REMOVED`, `NEW_PAID_PLAN`, `PLAN_REMOVED`, `FEATURE_RELEASE`, `MAJOR_RELEASE`, `LICENSING_CHANGE`, `OPEN_SOURCE_CHANGE`, `SELF_HOSTING_CHANGE`, `BYOK_CHANGE`, `PRODUCT_RENAME`, `ACQUISITION`, `DEPRECATION`, `OTHER`.

### Pricing labels (multi)

`FREE`, `FREE_WITH_LIMITS`, `FREE_TRIAL`, `OPEN_SOURCE`, `SELF_HOSTED_FREE`, `BYOK`, `PAID_ONLY`, `ENTERPRISE`, `UNKNOWN`.

## Validation rules

- Never write `free_limit_value` unless the official text contains a parseable number (deterministic parser).
- `price` null when `is_custom_pricing` or `is_enterprise` or unknown.
- Snapshots: no UPDATE of comparable fields; new insert on change.
- `first_seen` protected by existing trigger.
- Seed migration inserts identity + source URLs only; all price/limit columns null until collector runs.
- Dedup: insert alias; if conflict, merge into existing `tool_id` (keep earliest `first_seen`, re-point FKs).

## Daily Radar JSON (`radar_daily.tools`)

Array length 0–5. See `contracts/daily-radar-tools.schema.json`. Builder MUST NOT pad.

## Indexes

- `radar_items (type)` already exists; add `(type, publish_status)` where type = tool
- `tool_plans (tool_id, active)`
- `tool_events (tool_id, detected_at desc)`
- `tool_events (event_type, detected_at desc)` for daily builder
- `tool_aliases (alias_value)`
- `tool_sources (last_checked_at)`

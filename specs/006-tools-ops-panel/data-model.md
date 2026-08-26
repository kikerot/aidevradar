# Data model: Tools Ops Panel

Reuses Tools intelligence schema. This feature adds **write paths and authorization**, not a parallel catalog.

## Existing entities (ops-relevant)

### `radar_items` (`type = 'tool'`)

| Field | Ops use |
|-------|---------|
| `id`, `slug`, `name` | Identity; slug unique; create/edit |
| `url` | Official homepage |
| `short_description` | Directory one-liner |
| `official_domain` | Canonical domain; duplicate hard-block |
| `category` | Primary use category slug |
| `categories` | Secondary use category slugs (`text[]`) |
| `pricing_url`, `docs_url`, `changelog_url`, `github_url` | Identity URLs editable in panel |
| `publish_status` | `candidate` \| `published` \| `rejected` |
| `needs_review` | Optional flag; panel can clear when publishing |
| `seo_indexable` | Must stay false for thin candidates; publish path must not force indexable without existing Tools rules |
| `pricing_verified_at`, `pricing_source_url` | Read-only in panel (Monitor-owned) |

**Validation (create/update)**:
- `name` required, non-empty
- `short_description` required for create
- At least one pricing URL (or Tier‑1 official URL treated as pricing) required on create
- Slug: auto from name if omitted; reject collision
- Hard-block if `nameAliasKey(name)` or `official_domain` matches another tool

### `tool_sources`

| Field | Ops use |
|-------|---------|
| `tool_id` + `source_type = 'pricing'` | One pricing row per tool (unique) |
| `url` | Operator-curated pricing page |
| `authoritative` | `true` for Tier‑1; `false` when Tier‑2 warning path |
| `active` | `true` when monitoring should include |
| `status`, `parse_status`, `error_message`, `http_status`, `last_checked_at` | Read-only status for repair UI |

**Replace semantics**: UPDATE url on existing pricing row; do not insert a second pricing type.

### `tool_categories`

| Field | Ops use |
|-------|---------|
| `slug` | PK; filter key |
| `label_en`, `label_es` | Public labels |
| `sort_order`, `active` | Directory ordering / hide |

**Delete rule**: Refuse delete while any tool has `category = slug` or `slug = any(categories)`; require reassignment first.

### `tool_aliases`

On create/successful identity edit, upsert aliases:
- `name` → `nameAliasKey(name)`
- `domain` → `officialDomain(...)`
- optional `url` for homepage/pricing

Used for duplicate detection.

## New / config-only (no table required in V1)

### Operator allowlist

- Source: env `OPS_OPERATOR_EMAILS`
- Not stored in Postgres in V1
- Entity conceptually: set of emails authorized for `/ops`

### Check-now request

- Ephemeral: POST payload `{ tool_id }` to Monitor webhook
- No persistent job table in V1; status appears when `tool_sources` updates

## State transitions

### Publish

```text
candidate --publish--> published
published --unpublish--> candidate
* --reject--> rejected (optional; out of critical path)
```

Independent of verification timestamps.

### Pricing source authority

```text
save Tier-1 URL → authoritative=true, active=true
save Tier-2 URL → authoritative=false, active=true, UI warning
swap to Tier-1 later → authoritative=true
```

Monitor must only promote verified commercial facts from `authoritative = true` pricing sources.

## Relationships

```text
tool_categories 1──* radar_items.category (primary)
tool_categories *──* radar_items.categories (secondary)
radar_items 1──1 tool_sources (pricing type)
radar_items 1──* tool_aliases
```

## Indexes / helpers (optional migration)

Only if missing and queries need them:

- Partial index: tools with no active pricing source
- Expression/index support for listing `publish_status`, `category is null`

Prefer application-side filters first; add SQL only if measured slow.

# Data model: Developer AI News Intelligence

PostgreSQL via `supabase/migrations`. **Do not** alter `radar_items.type` check. News tables are additive. Existing catalog families unchanged.

Time zone for “today” / recency windows: **Europe/Madrid** (same as Daily Radar / home `intelligenceDay`). Snapshot hours stored in **UTC**.

## Existing objects reused (read-only from News)

| Object | Role |
|--------|------|
| `getSql()` / `DATABASE_URL` | Next.js public reads |
| n8n **Radar Postgres** | Collector writes |
| `radar_items` | Optional related-entity FK target (published rows only). No News type. |
| `POST /api/revalidate` | Extend path list with `/news` |
| `pageMetadata`, `messages`, `LocaleLink` | Chrome + SEO |
| `tool_categories` pattern | Copied conceptually as `news_categories` — not shared rows |

## New tables

### `news_categories`

Central taxonomy (not UI constants).

| Column | Notes |
|--------|--------|
| `slug` | PK, e.g. `ai-hardware` |
| `label_en`, `label_es` | Required |
| `sort_order` | int, default 100 |
| `active` | bool, default true |

**Seed slugs**: `ai-hardware`, `developer-platforms`, `ai-infrastructure`, `agents-standards`, `cloud-ai`, `ai-security`, `open-source`, `industry`, `research-to-production`, `developer-tools`, `other-technical`.

### `news_sources`

| Column | Notes |
|--------|--------|
| `id` | uuid PK |
| `name`, `slug` | slug UNIQUE |
| `domain` | registrable host used for SSRF allowlist (no `www.`) |
| `source_type` | `official` \| `specialist` \| `community` \| `general` |
| `fetch_method` | `RSS` \| `ATOM` \| `API` \| `HTML` \| `COMMUNITY_API` |
| `source_url`, `feed_url` | nullable until verified |
| `category_hint` | FK slug → `news_categories` nullable |
| `authority_tier` | `official` \| `specialist` \| `general` \| `community` \| `unknown` |
| `authority_score` | numeric 0–100, default from tier |
| `language` | text, e.g. `en` |
| `active` | bool |
| `poll_interval_minutes` | int, default 60 |
| `last_checked_at`, `last_success_at`, `last_failure_at` | timestamptz |
| `consecutive_failures` | int default 0 |
| `etag`, `last_modified` | text, conditional GET |
| `last_status` | `ok` \| `FETCH_FAILED` \| `PARSE_FAILED` \| `RATE_LIMITED` \| `SOURCE_UNAVAILABLE` \| `INVALID_RESPONSE` \| `NOT_MODIFIED` |
| `notes` | operator text (e.g. needs manual URL) |
| `created_at`, `updated_at` | timestamptz |

UNIQUE (`slug`). UNIQUE (`domain`, `fetch_method`, `feed_url`) where `feed_url` is not null.

**Due for poll**: `active` and (`last_checked_at` is null or `last_checked_at + poll_interval_minutes <= now()`).

Do not auto-DELETE sources. Do not auto-set `active = false` in V1 (manual quarantine).

### `news_stories`

Canonical event.

| Column | Notes |
|--------|--------|
| `id` | uuid PK |
| `slug` | UNIQUE, `radar_slugify(display_title)` + suffix on clash |
| `original_title` | source headline (may stay source language) |
| `display_title` | editorial/display; may equal original |
| `primary_source_id` | FK `news_sources` ON DELETE SET NULL |
| `primary_url` | official/canonical article URL |
| `category` | FK slug → `news_categories` |
| `published_at`, `discovered_at`, `last_seen_at` | timestamptz |
| `summary_es`, `summary_en` | editorial |
| `why_it_matters_es`, `why_it_matters_en` | editorial |
| `key_facts` | jsonb, flexible |
| `affected_areas` | text[] |
| `developer_relevance_score` | 0–100, LLM |
| `technical_impact_score` | 0–100, LLM |
| `novelty_score` | 0–100, LLM (may be min’d with deterministic novelty) |
| `source_authority_score` | 0–100, copied from primary source at score time |
| `community_score` | 0–100 optional denorm; bonus uses snapshots |
| `community_bonus` | 0–10 |
| `news_impact_score` | 0–100 deterministic |
| `radar_status` | `ignore` \| `low_priority` \| `watch` \| `important` \| `must_know` \| `breakout` |
| `is_breakout` | bool, fail-closed |
| `is_featured` | bool, reserved; V1 unused for ranking |
| `seo_indexable` | bool |
| `content_language` | source language hint |
| `story_fingerprint` | text, unique where not null |
| `breakout_flags` | jsonb |
| `created_at`, `updated_at` | |

**radar_status mapping** (display; News remaps try/must_try copy):

| Score | status |
|-------|--------|
| 0–39 | ignore |
| 40–59 | low_priority |
| 60–74 | watch |
| 75–89 | important |
| 90–94 | must_know |
| ≥95 | must_know unless `is_breakout` then breakout |

Public listing: `news_impact_score >= 60` and status ≠ ignore.

Editorial complete: all four of `summary_es`, `summary_en`, `why_it_matters_es`, `why_it_matters_en` non-empty.

Indexes: `(published_at desc)`, `(news_impact_score desc)`, `(category, published_at desc)`, `(seo_indexable)`, `(story_fingerprint)`, `(primary_url)`.

### `news_mentions`

| Column | Notes |
|--------|--------|
| `id` | uuid PK |
| `news_story_id` | FK CASCADE |
| `source_id` | FK `news_sources` |
| `title` | |
| `url`, `normalized_url` | |
| `published_at`, `discovered_at` | |
| `is_primary` | bool |
| `source_role` | `PRIMARY` \| `DISCOVERY` \| `ANALYSIS` \| `COMMUNITY` |
| `external_id` | feed guid / HN id |
| `raw_metadata` | jsonb (bounded; **never** full article HTML) |
| `created_at` | |

UNIQUE (`source_id`, `normalized_url`). UNIQUE (`source_id`, `external_id`) where `external_id` is not null.

At most one `is_primary` per story (partial unique index).

HN mentions: `source_role = COMMUNITY`, `external_id =` HN item id. Never `is_primary` when an official/specialist primary exists.

### `news_metrics`

Insert-only snapshots (community).

| Column | Notes |
|--------|--------|
| `id` | bigserial PK |
| `news_story_id` | FK CASCADE |
| `captured_at` | timestamptz default now() |
| `snapshot_hour` | generated UTC hour trunc (same pattern as `radar_video_snapshots`) |
| `hn_item_id` | text |
| `hn_points`, `hn_comments`, `hn_rank` | int nullable |
| `community_velocity` | numeric (pts/hour) |
| `payload` | jsonb optional extras |

UNIQUE (`news_story_id`, `snapshot_hour`). UPDATE of metric payload forbidden (trigger like tool snapshots) — new hour = new row. Same hour re-run: skip insert (idempotent).

### `news_ingestion_runs`

| Column | Notes |
|--------|--------|
| `id` | uuid PK |
| `workflow` | `collector` \| `signal_refresh` |
| `started_at`, `completed_at` | |
| `status` | `running` \| `ok` \| `partial` \| `failed` |
| `sources_processed`, `sources_ok`, `sources_failed` | int |
| `entries_discovered`, `mentions_inserted`, `duplicates` | int |
| `stories_created`, `stories_updated` | int |
| `ai_analyses`, `high_signal`, `breakouts`, `hn_matches` | int |
| `revalidated` | bool |
| `errors` | jsonb array of `{ source_slug, code, message }` |
| `metadata` | jsonb (limits, dry-run) |

Not public. No PII.

### `news_story_entities` (optional V1)

| Column | Notes |
|--------|--------|
| `id` | uuid PK |
| `news_story_id` | FK CASCADE |
| `item_id` | FK `radar_items` ON DELETE CASCADE |
| `confidence` | numeric |
| `evidence` | text |

UNIQUE (`news_story_id`, `item_id`). Only published catalog items. Confidence ≥ 0.8 to display.

## SQL helpers (same file as migration)

- `news_impact_score(r, a, t, n, bonus)` → numeric, weights 35/25/25/15, `min(100, base+bonus)`.
- `news_radar_status(score, is_breakout)` → text.
- `news_seo_eligible(story)` → bool (impact ≥75, editorial complete, primary_url not null, impact listing floor already implied).
- `news_normalize` is **application-side** (tests); do not reimplement poorly in SQL except generated stored `normalized_url` written by n8n.

Keep weights in sync with `lib/news/constants.ts` (comment in SQL).

## Fingerprint

```text
story_fingerprint = sha256(
  normalize_title(original_title or display_title)
  + "|"
  + madrid_date(published_at)
)
```

`normalize_title`: NFKC, lowercase, strip combining marks, replace punctuation with space, collapse whitespace, trim. Do **not** unique-index fingerprint without the 12h proximity check in app logic (index for lookup only; uniqueness is “merge if equal fingerprint AND |Δ published_at| < 12h”). Unique constraint on fingerprint is **not** applied globally (two different events can share a bland title on the same calendar day). Lookup index yes.

## Primary source resolution

Order: existing PRIMARY mention from `authority_tier = official` → new official URL extracted from a specialist item → specialist ANALYSIS → never HN.

When a later official URL arrives, UPDATE `primary_source_id`, `primary_url`, `is_primary`, `source_authority_score`, recompute impact. Keep old DISCOVERY mention.

## State transitions

```text
feed entry
  → mention upsert
  → resolve story (match or create candidate)
  → prefilter (freshness 72h, denylist, keyword/entity allow)
       fail → no LLM; story stays unlisted (impact 0 / ignore) or mention-only
  → LLM (if new or material title/url change and prefilter pass)
  → deterministic scores + seo_indexable + is_breakout
  → listed if impact ≥ 60
```

Fetch failure: source health only; **no** DELETE of stories/mentions.

## Retention

V1: no automatic purge. Metrics accumulate hourly for stories in the 7-day refresh window; older stories are not refreshed. Operators may add retention later.

## Volume (V1)

~15–40 source rows (many inactive). Tens of mentions/hour. Public listing is a small high-signal set, not an unbounded feed.

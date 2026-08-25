# Research: AI Tools Intelligence

**Feature**: `specs/001-tools-intelligence`  
**Date**: 2026-08-25

All Technical Context unknowns are resolved against the live repo (not a greenfield stack).

---

## Decision: Reuse the existing three-layer Radar, do not add a fourth app

**Decision**: Tools ships as another catalog family inside `ai-development-radar` (Next.js App Router), `supabase/migrations` (PostgreSQL), and versioned `n8n/*.json` collectors — the same split used by repos, skills, MCP, models, and videos.

**Rationale**: The spec forbids a parallel architecture. Videos (2026-08-24) is the template for a sixth family: widen `radar_items_type_check`, add family tables, drop/recreate `radar_scores` + `radar_catalog`, extend `radar_daily`, add a collector JSON, wire `TYPE_SECTION`, sitemap, nav, i18n, and `revalidate`.

**Alternatives considered**:
- Standalone tools microservice — rejected (duplication, extra deploy).
- Store all pricing as jsonb on `radar_items` — rejected by spec (normalized plans + immutable snapshots).
- In-app Next.js cron — rejected (collectors already live in n8n; Next must stay read-only for visitors).

---

## Decision: `radar_items.type = 'tool'` with a unique official URL

**Decision**: Canonical tool identity is one `radar_items` row. `url` remains the existing UNIQUE natural key and MUST be the official homepage (normalized). `external_id` is `tool:<registrable-domain>` (e.g. `tool:cursor.com`). Aliases live in `tool_aliases`, not extra catalog rows.

**Rationale**: GitHub collector already upserts on `url`. Videos use `external_id` + `video_id`. Tools need domain-level identity plus aliases so “Claude Code” / “Anthropic Claude Code” collapse.

**Alternatives considered**:
- Unique on slug only — weaker for ingestion.
- Unique on GitHub repo — many tools have no repo or several repos.

---

## Decision: Dual-hash change detection (page vs region)

**Decision**: After fetch, strip scripts/styles, normalize Unicode/whitespace, then compute:
1. `content_hash` — SHA-256 of the full cleaned text (any material page change).
2. `region_hash` — SHA-256 of the extracted pricing or changelog region only.

LLM / structured extraction runs **only if `region_hash` changed** (or the region could not be isolated and `content_hash` changed). If hashes match, update `last_checked_at` and stop.

**Rationale**: Spec forbids sending every official page to an LLM daily. Nav/cookie banners would otherwise retrigger extraction.

**Alternatives considered**:
- Hash raw HTML — too noisy (CDN, timestamps).
- Hash only JSON-LD — misses sites without schema.
- Always LLM — cost, prompt-injection surface, noise.

---

## Decision: Deterministic parse first, LLM second, never invent numbers

**Decision**: Extraction order for a changed pricing region:
1. JSON-LD `Offer` / `AggregateOffer` if present and internally consistent.
2. Regex/table parse for `$N/mo`, `N requests / month`, ISO currencies.
3. LLM structured JSON with explicit nulls, confidence, and evidence spans — wrapped as untrusted DATA.
4. Persist official wording in `free_limit_text` when no numeric parse succeeds.

**Rationale**: Matches spec and existing Radar rule: Trend/Radar Score is never LLM-computed; LLMs write summaries and component judgments only.

**Alternatives considered**: Browser automation (Playwright) in n8n — heavy new dependency, rejected for V1 unless a seed site is JS-only and blocking. Document those URLs as `parse_status = needs_browser` for later.

---

## Decision: Tool Radar Score lives in SQL + mirrored TypeScript, not in the LLM

**Decision**: n8n writes **component** scores (`developer_value_score`, `maturity_score`, `hype_risk`, plus new `price_value_score`, `community_score`, `documentation_score`, `updates_score`, `adoption_score`). Composite Tool Radar Score and `radar_priority` are computed in an updated `radar_scores` view using centralized weights. TypeScript `lib/tools/score.ts` implements the **same** formula for unit tests and BREAKOUT gating. n8n may set `is_breakout` only via the TypeScript-equivalent rule (or a SQL function used by both).

**Rationale**: Videos already special-case `radar_scores`. Repos use trend×0.40 + value×0.45 + (100−hype)×0.15. Tools MUST NOT reuse that mix. Keeping the composite out of Groq/Gemini prevents score drift.

**Weights (source of truth duplicated in SQL comment + `lib/tools/constants.ts`)**:

| Component | Weight |
|-----------|--------|
| Developer usefulness | 30% |
| Adoption / growth | 20% |
| Recent meaningful updates | 15% |
| Price / value | 15% |
| Maturity | 10% |
| Community | 5% |
| Documentation | 5% |

**BREAKOUT**: numeric band 95–100 **and** at least one extraordinary signal (documented in `lib/tools/breakout.ts`). Unlike current `isBreakout()` for non-video types (which returns true when no signals object is passed), Tools MUST fail closed.

**Alternatives considered**: Store only the composite on `radar_items` — harder to retune weights. LLM composite — forbidden by spec.

---

## Decision: Verification freshness is a view over timestamps, not copied magics in UI

**Decision**: Status is derived from `pricing_verified_at` and last fetch error:

| Status | Rule |
|--------|------|
| VERIFIED | successful official verify ≤ 7 days |
| RECENTLY_VERIFIED | 8–21 days |
| STALE | > 21 days |
| UNVERIFIED | never successfully verified |
| SOURCE_UNAVAILABLE | latest check failed; **keep previous verified plan rows** |

Constants live in `lib/tools/constants.ts` and a SQL helper `tool_verification_status(...)`.

**Rationale**: Spec requires centralized thresholds. UI only displays the derived enum + relative time.

---

## Decision: Testing — introduce Node’s runner + `tsx` as a **devDependency**

**Decision**: The app currently has **no** test script or `*.test.ts` files (`ai-development-radar/package.json` is lint + build only). V1 adds `node --test` executed via `tsx` **devDependency** on pure modules under `lib/tools/`. No production runtime dependency. Do not add Playwright for V1.

**Rationale**: Spec FR-042 requires independent checks of classification, limits, % change, freshness, score, BREAKOUT, dedup, URL normalize. Screenshots cannot cover that. `tsx` is the lightest way to run TypeScript tests without a new test framework (Vitest/Jest rejected as heavier).

**Alternatives considered**: Duplicate logic in root `scripts/*.mjs` — drift. Vitest — extra stack. Postgres integration tests in V1 — optional later; unit tests first.

---

## Decision: n8n workflow JSON in-repo **and** operator docs

**Decision**: Follow `n8n/ai-radar-youtube-collector.json` / GitHub collector: commit `n8n/ai-radar-tools-collector.json` (inactive by default, daily schedule Europe/Madrid) **and** `docs/n8n/ai-tools-collector.md` (credentials, hash pipeline, prompt injection, failure modes). Extend `n8n/ai-radar-daily-builder.json` to SELECT from `tool_events` and UPSERT `radar_daily.tools`.

**Rationale**: Workflows **are** versioned. Docs alone would diverge. JSON is the integration; docs are the runbook.

**LLM in collector**: reuse existing Groq (GitHub) or Gemini (Daily Builder) credentials already documented in sticky notes — do not add a new vendor unless those keys cannot do JSON-mode extraction.

---

## Decision: Public UI is a new family surface, not `EntityView`

**Decision**: `/tools` and `/tools/[slug]` get dedicated Server Components + client view (table desktop / cards mobile), similar to `/videos` rather than `CatalogView`/`EntityView`. Reuse `JsonLd`, radar level icons, `pageMetadata`, `force-dynamic` on slug pages (same 500-avoidance as models/repos). Filters are `searchParams` on the server; if any filter/sort query is present, `robots: { index: false, follow: true }` and canonical stays `/tools`.

**Rationale**: Entity pages assume repo/skill/mcp/llm metrics. Tools need pricing, free-tier, verification, history. Reusing `EntityView` would force boolean `is_free` UX the spec forbids.

**Logos**: `next.config.ts` `images.remotePatterns` currently allow only YouTube hosts. V1: only display `logo_url` when the host equals the tool’s official registrable domain (or a documented static allowlist). Do not add a wildcard image CDN.

---

## Decision: SEO indexability for tools is stricter than `refresh_radar_seo`

**Decision**: Existing `refresh_radar_seo()` marks indexable when trend≥60 or value≥60 or recommendation=`try`. That would index thin unverified tools. Tools use a **dedicated** function `refresh_tool_seo()` (called from collector / migration):

- `publish_status = published`
- slug + short description
- at least one authoritative source URL
- pricing classification present (including honest UNKNOWN after an official attempt)
- not `needs_review`

General `refresh_radar_seo` MUST skip `type = 'tool'` or leave tool `seo_indexable` untouched.

**Rationale**: Spec: no thin pages; official verification over generic score gates.

**JSON-LD**: `ItemList` on `/tools` (names + URLs only). Tool page: `SoftwareApplication` or `WebApplication` **without** `aggregateRating`. Never emit Review/Rating from Radar Score (same honesty rule as the rest of the site).

---

## Decision: Discovery is schema-ready; V1 does not auto-publish

**Decision**: Collector may insert `publish_status = candidate`, `needs_review = true`. Public queries only `published`. No Product Hunt in V1. Optional GitHub search (existing GitHub token) for discovery only — existence, not price.

**Rationale**: Spec assumption. Reduces SEO spam and invented pricing.

---

## Decision: GitHub enrichment is a relation, not a second collector

**Decision**: Nullable `linked_repo_id` → existing `radar_items` of type `repo`. Stars/forks/license/archived come from that row / `radar_metrics`. Tools collector does not scrape GitHub HTML if the GitHub collector already tracks the repo. If no repo item exists, store `github_url` and skip metrics until a repo is linked.

**Rationale**: Spec: do not duplicate GitHub collectors.

---

## Decision: Additive migrations, view recreation, fail-closed fetches

**Decision**: One (or few sequential) migrations: widen type check; add nullable tool columns; create child tables; drop/recreate `radar_scores` and `radar_catalog` (same pattern as `20260824160000_youtube_videos.sql`); add `radar_daily.tools jsonb`. Failed HTTP never `UPDATE` plan prices to null. Snapshots are insert-only.

**Rollback**: reverse migration drops new tables/columns and restores previous view definitions from the videos migration. Existing families keep working because new columns are nullable and non-tool rows ignore them.

**Alternatives considered**: Manual production SQL — forbidden by spec and `db/init/01-apply-migrations.sh`.

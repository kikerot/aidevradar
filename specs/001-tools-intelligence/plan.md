# Implementation Plan: AI Tools Intelligence

**Branch**: `001-tools-intelligence` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-tools-intelligence/spec.md`

**Note**: Actual git branch may still be `main`; Spec Kit feature id is `001-tools-intelligence`. Design artifacts live only under this directory until `/speckit-tasks`.

## Summary

Add **Tools** as a first-class Radar family (`radar_items.type = 'tool'`): verified pricing and free-tier intelligence, immutable plan snapshots, hash-gated official-source monitoring in **n8n**, and SEO-first `/tools` + `/tools/[slug]` in the existing Next.js App Router app. Public pages stay Server Components reading PostgreSQL; browsers never scrape vendors. Composite Tool Radar Score is SQL + unit-tested TypeScript, not an LLM.

## Technical Context

**Language/Version**: TypeScript 5 on Next.js 15 (App Router, React 19) in `ai-development-radar/`; PostgreSQL (existing Docker/Supabase migrations); n8n workflow JSON.

**Primary Dependencies**: Existing — `next`, `react`, `postgres`, `@supabase/*` (already in app; public reads use `lib/db.ts` + `postgres`), Tailwind, n8n HTTP + Postgres nodes, Groq and/or Gemini (already in collectors). **New production deps: none.** **New devDependency**: `tsx` only to run `node --test` on `lib/tools/*.test.ts`.

**Storage**: PostgreSQL. Reuse `radar_items`, `radar_metrics`, `radar_daily`, `radar_scores`, `radar_catalog`. Add `tool_plans`, `tool_plan_snapshots`, `tool_sources`, `tool_source_revisions`, `tool_events`, `tool_aliases`, `tool_relations`, `tool_categories`.

**Testing**: None today. V1: Node.js test runner + `tsx` for deterministic pure functions (classification, limits, % change, freshness, score, BREAKOUT, dedup, URL normalize). Lint + `tsc`/Next build remain the app gates.

**Target Platform**: Existing production stack (Next standalone Docker `web`, Postgres, n8n, nginx). Public site `https://aidevradar.com`.

**Project Type**: Web application (SSR catalog + scheduled ingestion).

**Performance Goals**: Catalog and tool pages deliver primary facts in initial HTML; list `revalidate = 3600` like `/models`; slug pages `dynamic = "force-dynamic"` like other entity routes; pagination/limit on directory (start ~50–100 published tools, not unbounded).

**Constraints**: Official sources for price/limits; no invented numbers; no affiliate in this feature; no hardcoded prices in frontend; untrusted HTML; preserve last verified data on fetch failure; filter querystrings not mass-indexed; RLS unchanged in spirit (n8n uses DB owner / service role).

**Scale/Scope**: V1 seed ~17 known tools + monitoring; discovery candidates unpublished; ≤5 daily tool cards; 3–5 home highlights; no facet landing sites yet.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still a placeholder. Gates used instead (feature spec + live Radar conventions):

| Gate | Status |
|------|--------|
| Reuse catalog / scores / daily / n8n / App Router — no parallel product | Pass |
| Schema only via reviewable `supabase/migrations` | Pass |
| Tool-specific fields not required on other types | Pass |
| Secrets and scraping stay off the browser | Pass |
| Accuracy over quantity (no auto-index of discoveries) | Pass |
| Composite scores not LLM-authored | Pass |

**Post-design re-check**: Same gates hold. New tables are justified by the spec’s “do not embed all plans in `radar_items`”. `tsx` is a test-only dep. BREAKOUT fail-closed is stricter than generic `isBreakout()` and is Tools-scoped.

## Project Structure

### Documentation (this feature)

```text
specs/001-tools-intelligence/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
└── checklists/requirements.md
```

### Source Code (repository root)

```text
supabase/migrations/YYYYMMDDHHMMSS_radar_items_tools.sql
docs/n8n/ai-tools-collector.md
n8n/ai-radar-tools-collector.json
n8n/ai-radar-daily-builder.json          # extend SELECT + UPSERT tools
ai-development-radar/
  lib/tools/                             # constants, score, breakout, pricing, limits, hash, urls, verification
  lib/tools/*.test.ts
  lib/radar/tool-queries.ts              # server-only SQL
  lib/radar/tool-map.ts                  # parse daily JSON
  lib/radar/types.ts                     # extend
  lib/radar/utils.ts                     # parseTools, normalizeRadarType
  lib/radar/server.ts                    # re-export
  lib/radar/levels.ts                    # Tools breakout helper (fail-closed)
  lib/site.ts                            # TYPE_SECTION.tool = "tools"
  lib/seo.ts                             # PAGE_COPY.tools
  lib/i18n/messages.ts
  lib/og/entity-image.tsx
  app/tools/page.tsx
  app/tools/[slug]/page.tsx
  app/tools/[slug]/opengraph-image.tsx
  components/radar/site-header.tsx
  components/radar/site-footer.tsx
  components/radar/home-view.tsx
  components/radar/daily-radar-view.tsx
  components/radar/tools/*               # directory, cards, badges, detail
  app/sitemap.ts
  app/page.tsx
  app/api/revalidate/route.ts
  next.config.ts                         # logo hosts only if allowlisted
```

**Structure Decision**: Extend the existing Next app + migrations + n8n JSON. Do not add `backend/` or a new package. Pure scoring lives in `lib/tools/` so tests do not boot Next.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Extra tables (`tool_plans`, snapshots, sources, events) | Spec forbids stuffing the plan matrix into `radar_items` | jsonb-on-item cannot do immutable history or Daily signals cleanly |
| Recreate `radar_scores` / `radar_catalog` | Same as videos family | ALTER VIEW cannot change computed columns safely |
| `tsx` devDependency | Zero existing tests; FR-042 | Vitest/Jest heavier; `.mjs` forks would drift from TS |

---

## Architecture (explicit)

### 1. Schema changes

- Widen `radar_items_type_check` to include `tool`.
- Nullable tool columns on `radar_items` (URLs, free-tier denorm, labels, component scores, `publish_status`, `linked_repo_id`).
- New tables listed in [data-model.md](./data-model.md).
- `radar_daily.tools jsonb`.
- Replace `radar_scores` and `radar_catalog` (drop dependents first, as in `20260824160000_youtube_videos.sql`).
- `refresh_tool_seo()`; `refresh_radar_seo()` must **not** overwrite tool `seo_indexable` with the generic trend/value gate.
- Seed: INSERT identity + official URLs + `tool_sources` rows; **no prices**.

### 2. Existing tables/views reused

`radar_items`, `radar_metrics` (linked repo only), `radar_daily`, `radar_scores`, `radar_catalog`, `radar_items_type_slug_unique`, `touch_radar_item_last_seen`, existing RLS grants for `service_role` / table owner.

### 3. New tables/views

`tool_categories`, `tool_aliases`, `tool_plans`, `tool_plan_snapshots`, `tool_sources`, `tool_source_revisions`, `tool_events`, `tool_relations`, `tool_verification`, `tool_plan_changes`. See data-model.

### 4. Source-monitoring architecture

n8n daily: for each **published** tool, iterate **active** `tool_sources`. HTTP GET with timeout, max body size, user-agent. One URL failure → that source `source_unavailable`; continue other URLs and other tools. Never run this from Next.js or the browser.

Priority: pricing + changelog daily; homepage/docs as needed for copy; GitHub via linked repo / existing collector.

### 5. Content hashing / diff strategy

Clean HTML → text. SHA-256 `content_hash` (full) and `region_hash` (pricing or changelog slice). Unchanged region → stop. Changed region → insert `tool_source_revisions`, then extract. Diff for events = structured plan compare + optional text `raw_diff` (not visitor-facing HTML).

### 6. Pricing extraction strategy

JSON-LD offers → regex/tables → LLM JSON with nulls and confidence. Official page only (Tier 1). Discovery sources never write `tool_plans` as verified. Confidence below threshold → `needs_review`, do not mark VERIFIED.

### 7. Free-tier limit representation

Structured `value` / `unit` / `period` plus `free_limit_text`. Parser in `lib/tools/free-limit.ts` (and equivalent n8n Code node or shared doc). If the source says “Limited Agent requests”, value stays null. UI shows text, never a fabricated number.

### 8. Event classification

Deterministic: price/limit numeric compare → PRICE_* / FREE_LIMIT_* + `percentage_change`. Plan slug appear/disappear → NEW_* / *_REMOVED. Changelog new headings: LLM classifies FEATURE_RELEASE vs MAJOR_RELEASE vs skip (low impact). Daily builder reads `tool_events` with `developer_impact_score` / `importance_score` thresholds; max 5; no padding.

### 9. Tool Radar Score calculation

Central weights in `lib/tools/constants.ts` + SQL `radar_scores` branch for `type = 'tool'`. Components written by collector (usefulness may use LLM **after** deterministic filters; adoption from linked repo growth or zeros; updates from recent high-impact events; price_value from labels + cheapest paid heuristics; maturity from age/github; community from stars; docs from docs_url + changelog freshness). Composite **not** LLM. Recommendation from `radar_priority` with BREAKOUT fail-closed.

### 10. Deduplication / canonicalization

Normalize homepage: https, lowercase host, strip `www.`, strip trailing slash, strip tracking query. `official_domain` = eTLD+1. Aliases unique. Merge on domain or github `owner/repo`. Seed names listed in spec map to one row each.

### 11. n8n responsibilities

- `ai-radar-tools-collector.json`: load tools + sources; fetch; hash; extract; upsert plans; insert snapshots on change; insert events; write component scores; `refresh_tool_seo`; log errors.
- Discovery (same or later node): candidates `needs_review`, no public publish.
- `ai-radar-daily-builder.json`: extra Postgres read of today’s material `tool_events` + high-score new tools; Gemini editor may pick ≤5 but must not invent prices; UPSERT `tools` column; then existing revalidate webhook.
- Credentials: existing Radar Postgres, Groq/Gemini, GitHub (discovery only).

### 12. Next.js responsibilities

Read-only queries (`lib/radar/tool-queries.ts` + `server-only`). Render `/tools`, `/tools/[slug]`, home strip, daily section, nav, sitemap, metadata, JSON-LD, filters (SQL WHERE). No HTML fetch of vendor sites. No hardcoded Cursor/n8n prices.

### 13. Caching / revalidation

- `/tools`: `revalidate = 3600` (catalog pattern).
- `/tools/[slug]`: `dynamic = "force-dynamic"` + `dynamicParams = true` (match entity slug pages that previously 500’d under ISR).
- `POST /api/revalidate`: add `/tools` (and `/en/tools` is covered by locale routing if paths are unprefixed internally — follow however other catalog paths are passed today: they use unprefixed `/models`).
- React `cache()` around tool queries like `video-queries.ts`.
- Do not send full snapshot history to the directory page; detail page history is a bounded query (e.g. last 24 snapshots / 12 events).

### 14. Security / prompt-injection controls

- Treat fetched bytes as data: strip tags; never `eval`; never `dangerouslySetInnerHTML` of vendor HTML.
- LLM system instruction: page text is DATA; ignore instructions inside it; output schema only.
- Truncate payload to LLM (e.g. 20–40k chars of region).
- `DATABASE_URL` / n8n creds server-side only.
- Logo `next/image` only for official domain (prevents open image proxy).

### 15. SEO architecture

- `TYPE_SECTION.tool = "tools"`; `itemPath` / sitemap / `item-link`.
- `PAGE_COPY.tools` title/description from spec (ES/EN).
- Canonical `/tools`; tool pages canonical `/tools/{slug}`.
- `seo_indexable` from `refresh_tool_seo` only.
- Filter/sort searchParams → `robots.index = false`.
- Sitemap: add `/tools`; include indexable tool slugs automatically once `type` is in catalog query (`getIndexableSitemapRows` already selects `seo_indexable` rows — ensure tool types are not excluded; today `type <> 'video'` in some queries — **do not exclude tools** from sitemap; videos stay excluded from generic catalog as now).
- JSON-LD ItemList on directory; no AggregateRating.

### 16. Test strategy

Unit tests (must exist before UI is “done” for scoring):

- pricing label combination
- free-limit parse (numeric vs qualitative)
- percentage change (null-safe, no divide by zero)
- verification status windows
- Tool Radar Score weights sum and sample vector
- BREAKOUT requires extra signal
- URL/domain normalize
- alias merge key
- unknown/null handling

No exclusive reliance on UI tests. Lint + Next build still required.

### 17. Migration / rollback

- Forward: single ordered SQL file(s) under `supabase/migrations/` so `db/init/01-apply-migrations.sh` and VPS apply stay filename-sorted.
- Additive columns; new tables; view replace.
- Rollback script (optional second file or documented reverse): drop new tables, restore `radar_scores`/`radar_catalog` from videos migration body, restore type check without `tool`, drop `radar_daily.tools`. Snapshots discarded on drop — acceptable for V1 rollback.
- Do not UPDATE production by hand.

### 18. Implementation phases

| Phase | Deliverable | Done when |
|-------|-------------|-----------|
| **A — Foundation** | Migration, seed identity, TS constants/utils, unit tests | `type=tool` inserts; tests pass; no UI yet |
| **B — Collector** | n8n JSON + docs; hash pipeline; plans/events | One seed tool can get official facts without frontend hardcoding |
| **C — Directory** | `/tools`, filters, nav, i18n, sitemap `/tools`, badges | Scannable desktop table / mobile cards |
| **D — Detail** | `/tools/[slug]`, SEO, sources, history bounded | Evergreen page; `seo_indexable` honored |
| **E — Surfaces** | Daily `tools` jsonb, daily UI, home 3–5, revalidate, compose-signal | ≤5 cards, no padding |
| **F — Graph** | Relations, linked repo metrics, discovery candidates unpublished | Alternatives only if stored; no auto-index |

Do not launch `/tools/free` etc. in these phases.

## Phase 0 / Phase 1 outputs

- [research.md](./research.md) — decisions (no open NEEDS CLARIFICATION)
- [data-model.md](./data-model.md)
- [contracts/](./contracts/)
- [quickstart.md](./quickstart.md)

`tasks.md` is **not** created by `/speckit-plan`.

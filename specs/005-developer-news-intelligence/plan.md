# Implementation Plan: Developer AI News Intelligence

**Branch**: `005-developer-news-intelligence` | **Date**: 2026-08-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-developer-news-intelligence/spec.md`

**Note**: Actual git branch may still be `main`; Spec Kit feature id is `005-developer-news-intelligence`. Design artifacts live only under this directory until `/speckit-tasks`.

## Summary

Add **News** as a first-class, time-bound Radar family: curated official/specialist/community sources in PostgreSQL, n8n collector + HN signal refresh, deterministic clustering and News Impact Score, and SSR `/news`, `/news/[slug]`, plus one homepage “Today’s Big Story” **after** the high-impact row. Not a consumer aggregator, not `radar_items.type = 'news'`, not Daily Radar, not mixed Top 5. Dual ES/EN editorial in one LLM pass; Impact Score never LLM-authored.

## Technical Context

**Language/Version**: TypeScript 5 on Next.js 15 (App Router, React 19) in `ai-development-radar/`; PostgreSQL 16 (existing Docker); n8n workflow JSON.

**Primary Dependencies**: Existing — `next`, `react`, `postgres`, Tailwind, n8n HTTP + Postgres + Groq, `tsx` for tests. **New production deps: none.**

**Storage**: PostgreSQL. New tables `news_*` only. Do not widen `radar_items` type check.

**Testing**: Node test runner + `tsx` on `lib/news/*.test.ts` (extend `ai-development-radar` `npm test` glob). Lint + `tsc` + Next build remain app gates.

**Target Platform**: Existing production stack (Next standalone Docker `web`, Postgres, n8n, nginx). Public site `https://aidevradar.com`.

**Project Type**: Web application (SSR listings + scheduled ingestion).

**Performance Goals**: `/news` primary HTML in first response (`revalidate = 1800`); detail force-dynamic; collector batches ≤3 sources; HN ≤60 item fetches per refresh; LLM only after prefilter; payload ≤ ~8k chars.

**Constraints**: No invented feed URLs; no full-article storage; no paywall bypass; no HN HTML scrape; no Supabase/BaaS; no client-side collection; SSRF allowlist; prompt-injection DATA wrapper; secrets never in workflow JSON or `NEXT_PUBLIC_*`; V1 clustering deterministic only.

**Scale/Scope**: Curated V1 sources (many inactive until verified). Homepage 0–1 story. Listing paginated ~20. Two n8n workflows.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still a placeholder. Gates used instead (feature spec + live Radar conventions):

| Gate | Status |
|------|--------|
| Reuse App Router + PostgreSQL + n8n — no parallel product | Pass |
| Schema only via reviewable `supabase/migrations` | Pass |
| News not stuffed into `radar_items` / mixed Top 5 / Daily Radar | Pass |
| Secrets and vendor fetch stay off the browser | Pass |
| Accuracy over quantity (noindex, listing floor, curated sources) | Pass |
| Composite News Impact not LLM-authored | Pass |
| Clarifications 2026-08-26 honored (home slot, dual i18n, slugs, no daily, deterministic cluster) | Pass |

**Post-design re-check**: Same gates hold. Extra tables are required by event clustering. `n8n_news` DB role is documented, not a second database. HTML fetch stub does not expand V1 into a scraper.

## Project Structure

### Documentation (this feature)

```text
specs/005-developer-news-intelligence/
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
supabase/migrations/YYYYMMDDHHMMSS_radar_news.sql
docs/news/architecture.md
docs/news/sources.md
docs/news/scoring.md
docs/news/production-deployment.md
docs/n8n/developer-news-collector.md
docs/n8n/news-signal-refresh.md
n8n/ai-radar-developer-news-collector.json
n8n/ai-radar-news-signal-refresh.json
n8n/docker-compose.yml                    # mount new JSON
docker-compose.prod.yml                   # mount new JSON
deploy/import-workflows.sh
deploy/vps-seed-n8n.sh
scripts/patch-news-collector.mjs          # optional: sync Code nodes from lib/news
ai-development-radar/
  lib/news/                               # constants, url, fingerprint, score, breakout, rank, filters, ssrf
  lib/news/*.test.ts
  lib/radar/news-queries.ts               # server-only SQL
  lib/radar/news-map.ts                   # row → view models
  lib/radar/home.ts                       # add topNews
  lib/radar/home-map.ts                   # pickTopNews
  lib/radar/types.ts                      # HomeExecutive.topNews
  lib/radar/server.ts                     # re-export
  lib/radar/levels.ts                     # news status labels (must know)
  lib/seo.ts                              # PAGE_COPY.news
  lib/i18n/index.ts                       # typeMessageKey news
  lib/i18n/messages.ts                    # nav.news, home.news*, pages.news*
  lib/og/entity-image.tsx                 # optional news OG
  app/news/page.tsx
  app/news/[slug]/page.tsx
  app/news/[slug]/opengraph-image.tsx     # optional
  app/sitemap.ts
  app/api/revalidate/route.ts
  components/radar/site-header.tsx        # TRENDING + News
  components/radar/site-footer.tsx        # optional link
  components/radar/home-view.tsx          # section after HighImpactRow
  components/radar/home/todays-big-story.tsx
  components/radar/news/*                 # NewsRadarCard, news-view, news-detail-view, filters
```

**Structure Decision**: Extend the existing Next app + SQL migrations + n8n JSON. Do not add `backend/` or a new package. Pure scoring/URL/fingerprint live in `lib/news/` so tests do not boot Next.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Separate `news_*` tables vs `radar_items` | Time-bound many-URLs-per-event; spec forbids catalog stuffing | `type=news` breaks `url` uniqueness and mixed Top 5 |
| Two n8n workflows | Signal refresh must not re-run editorial LLM | One workflow would mix cadences and costs |
| Dual ES/EN editorial columns | Clarified product requirement | Single `ai_summary` fails `/en` morning scan |
| Optional `news_story_entities` | Evidence-based internal links | Guessing slugs for SEO is forbidden |

---

## Architecture (explicit)

### 1. Schema changes

Single ordered SQL file under `supabase/migrations/` (timestamp after latest Tools migration). Create tables/indexes/helpers/seed categories + inactive source **families** from [data-model.md](./data-model.md). Seed HN as `COMMUNITY_API` **active** with verified Firebase URLs. All other families `active = false` until feed verification.

### 2. Existing tables/views reused

Read `radar_items` only for optional entity linking. Do not recreate `radar_scores` / `radar_catalog`. Do not add `radar_daily.news`.

### 3. New tables

`news_categories`, `news_sources`, `news_stories`, `news_mentions`, `news_metrics`, `news_ingestion_runs`, optional `news_story_entities`.

### 4. Source-monitoring architecture

Collector: SQL due sources → batch 3 → switch fetch_method → conditional GET → parse → normalize → freshness 72h → mention upsert → deterministic cluster → prefilter → LLM if viable → score → source health → run log → revalidate if dirty.

SSRF: resolve hostname; reject private IPs; host must match `news_sources.domain` (or `*.domain`).

### 5. Deduplication

See research: normalized URL, canonical, extracted original vendor link, fingerprint + 12h window. No embeddings.

### 6. Scoring

`lib/news/constants.ts` + `score.ts` + `breakout.ts` + `rank.ts` + SQL `news_impact_score`. LLM: R, T, N only.

### 7. n8n responsibilities

- Collector: names, cadence, env `NEWS_COLLECTOR_LIMIT`, Groq DATA wrapper, Postgres, revalidate.
- Signal refresh: env `NEWS_REFRESH_LIMIT` (max stories), HN Firebase bounded, metrics insert, recompute bonus/impact/breakout, no LLM, revalidate if dirty.

### 8. Next.js responsibilities

Read-only queries. Render home card, `/news`, `/news/[slug]`, nav, sitemap `/news` + indexable slugs, metadata, JSON-LD (`ItemList` listing; `Article` as **analysis** with `citation`/`sameAs` original URL — Radar is not the original publisher). No fetch of news sources from RSC except Postgres.

### 9. Caching / revalidation

- `/news`: `revalidate = 1800`.
- `/news/[slug]`: `dynamic = "force-dynamic"`.
- Home: existing 3600; dirty collector revalidates `/` and `/news` and `sitemap.xml`.
- Extend `POST /api/revalidate` with `/news` only when that endpoint is used (it currently revalidates many paths already including `/`).

Dirty if: new listed story, `|Δ impact| ≥ 3`, band change, breakout flip, Top Story id change, editorial fields changed.

### 10. Security

Prompt-injection wrapper (see contracts). SSRF allowlist. No secrets in client. Truncate LLM input. Never `dangerouslySetInnerHTML` of vendor HTML. Metrics/raw_metadata must not store full articles.

### 11. SEO

`PAGE_COPY.news` from spec titles. Canonical `/news`. Detail canonical `/news/{slug}`. `seo_indexable` from helper. Filter/page query → noindex. Sitemap: `/news` + indexable details; exclude videos unchanged. JSON-LD: no AggregateRating.

### 12. i18n / nav / home

`nav.news`. Home section after `HighImpactRow`, before Top 5. Trending menu: Trending, New, **News**, Price Drops. Active: `/news` prefix → Trending group.

### 13. Test strategy

URL normalize, SSRF reject, fingerprint, cluster match/no-match, authority, impact vector, community bonus age, breakout fail-closed, recency rank, Top Story eligibility, filter noindex, primary source preference, mention unique keys. Home-map: omit News when none eligible. No Playwright required for V1.

### 14. Migration / rollback

Forward: one additive SQL file; `apply-migrations.sh`. Rollback: drop `news_*` tables/functions; revert app/n8n; catalog data untouched. Snapshots discarded on drop — acceptable for V1.

### 15. Implementation phases

| Phase | Deliverable | Done when |
|-------|-------------|-----------|
| **A — Foundation** | Migration, constants, url/score/breakout/rank tests | SQL applies; unit tests pass |
| **B — Collector** | n8n JSON + runbook; HN source row; inactive families | Manual limited run writes mentions/stories; one failing source continues |
| **C — Signal refresh** | Second workflow | HN match snapshots; no LLM; idempotent hour |
| **D — Public News** | `/news`, `/news/[slug]`, nav, i18n, sitemap, metadata | SSR listing; noindex filters; dual editorial |
| **E — Home** | Today’s Big Story + revalidate paths | 0–1 story after high-impact row |
| **F — Ops** | docs, compose mounts, import script, VPS notes | Importable inactive workflows; seed verification documented |

## Phase 0 / Phase 1 outputs

- [research.md](./research.md) — decisions (no open NEEDS CLARIFICATION)
- [data-model.md](./data-model.md)
- [contracts/](./contracts/)
- [quickstart.md](./quickstart.md)

`tasks.md` is **not** created by `/speckit-plan`.

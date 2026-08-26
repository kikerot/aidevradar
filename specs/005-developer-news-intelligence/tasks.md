---
description: "Task list for Developer AI News Intelligence implementation"
---

# Tasks: Developer AI News Intelligence

**Input**: Design documents from `/specs/005-developer-news-intelligence/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included. Spec FR-066/067 and plan §13 require automated checks for URL normalize, SSRF, fingerprint/cluster, authority, News Impact, community bonus, Breakout fail-closed, recency rank, filter/noindex, primary-source pick, and upsert keys where testable.

**Organization**: Setup → Foundational (blocks all stories) → US1–US7 in spec priority → Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (`[US1]`…`[US7]`) — setup/foundational/polish have none
- Every task includes an exact file path

## Path Conventions

Existing Next app `ai-development-radar/`, migrations `supabase/migrations/`, collectors `n8n/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Wire News into test/scripts/copy without schema or UI yet

- [X] T001 Extend `npm test` glob to include `lib/news/*.test.ts` in `ai-development-radar/package.json`
- [X] T002 Create News Impact weights (0.35/0.25/0.25/0.15), authority defaults, bonus cap 10, band thresholds, listing floor 60, indexable floor 75, freshness 72h, Top Story 48h, listing 7d, page size 20 in `ai-development-radar/lib/news/constants.ts`
- [X] T003 [P] Add `PAGE_COPY.news` (ES/EN title **Developer AI News** / **Noticias de IA para desarrolladores** and spec subtitle) in `ai-development-radar/lib/seo.ts`
- [X] T004 [P] Add `nav.news`, `home.news*`, `pages.news*` (Must Know status, empty states, original-source label) in `ai-development-radar/lib/i18n/messages.ts`
- [X] T005 [P] Register any new message key types for News in `ai-development-radar/lib/i18n/index.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, pure scoring/URL/cluster libs, server queries. **No public News UI or n8n until this phase is done.**

**⚠️ CRITICAL**: User story work must not start before this checkpoint

### Tests (write first; they MUST fail)

- [X] T006 [P] Add failing article URL normalize tests (strip `utm_*`/`fbclid`; keep content `id=`; drop trailing slash) in `ai-development-radar/lib/news/url.test.ts`
- [X] T007 [P] Add failing SSRF reject tests (localhost, RFC1918, metadata hosts, non-http) in `ai-development-radar/lib/news/ssrf.test.ts`
- [X] T008 [P] Add failing fingerprint + 12h cluster match/no-match tests in `ai-development-radar/lib/news/fingerprint.test.ts`
- [X] T009 [P] Add failing News Impact + community bonus age-normalization tests in `ai-development-radar/lib/news/score.test.ts`
- [X] T010 [P] Add failing Breakout fail-closed tests (score ≥95, empty flags → not breakout) in `ai-development-radar/lib/news/breakout.test.ts`
- [X] T011 [P] Add failing recency `rank_key` / Top Story 48h eligibility tests in `ai-development-radar/lib/news/rank.test.ts`
- [X] T012 [P] Add failing `newsDirectoryImpliesNoindex` / parse tests (`page=2`, `category=`) in `ai-development-radar/lib/news/filters.test.ts`
- [X] T013 [P] Add failing primary-source preference tests (official > specialist > never HN) in `ai-development-radar/lib/news/primary.test.ts`

### Implementation (make T006–T013 pass)

- [X] T014 [P] Implement article URL normalize in `ai-development-radar/lib/news/url.ts` (do **not** call `lib/tools/url.ts` `normalizeHomepage`)
- [X] T015 [P] Implement SSRF host allowlist helpers in `ai-development-radar/lib/news/ssrf.ts`
- [X] T016 [P] Implement story fingerprint + deterministic cluster match in `ai-development-radar/lib/news/fingerprint.ts`
- [X] T017 [P] Implement `newsImpactScore` + community bonus (log-cap) in `ai-development-radar/lib/news/score.ts`
- [X] T018 [P] Implement News Breakout fail-closed rules in `ai-development-radar/lib/news/breakout.ts`
- [X] T019 [P] Implement recency factor + Top Story eligibility helpers in `ai-development-radar/lib/news/rank.ts`
- [X] T020 [P] Implement `parseNewsDirectoryQuery` + `newsDirectoryImpliesNoindex` in `ai-development-radar/lib/news/filters.ts`
- [X] T021 [P] Implement primary-source / authority pick helpers in `ai-development-radar/lib/news/primary.ts`
- [X] T022 Add News radar status labels (Must Know remap; icon + text + score) in `ai-development-radar/lib/radar/levels.ts`

### Schema & data access

- [X] T023 Create additive migration (`news_categories`, `news_sources`, `news_stories`, `news_mentions`, `news_metrics`, `news_ingestion_runs`, optional `news_story_entities`; helpers `news_impact_score` / `news_radar_status` / `news_seo_eligible`; seed categories; seed HN active `COMMUNITY_API`; other families `active=false`) in `supabase/migrations/20260826130000_radar_news.sql` — do **not** widen `radar_items.type`
- [X] T024 Add `NewsStoryCard` / listing types and `HomeExecutive.topNews` in `ai-development-radar/lib/radar/types.ts`
- [X] T025 Implement listing/detail/Top Story SQL (`getNewsListingSections`, `getNewsBySlug`, `getTopNewsCandidate`, indexable sitemap rows) in `ai-development-radar/lib/radar/news-queries.ts` (`server-only`)
- [X] T026 Map DB rows → view models (locale editorial pick, status, HN snapshot fields) in `ai-development-radar/lib/radar/news-map.ts`
- [X] T027 Re-export News queries from `ai-development-radar/lib/radar/server.ts`

**Checkpoint**: `npm test` in `ai-development-radar` passes; migration applies; HN source row active; other families inactive; no invented feed URLs marked valid

---

## Phase 3: User Story 1 - See today’s material ecosystem event on the homepage (Priority: P1) 🎯 MVP

**Goal**: Exactly one “Today’s Big Story” after the high-impact row and before mixed Top 5 when a 48h-eligible story exists; omit section when empty or on News query failure.

**Independent Test**: With a SQL fixture (high-impact recent vs weaker older), homepage shows one story with score/status/why-it-matters and links to analysis + `/news`. Empty News catalog → no News block; Editor’s Pick / Video / Top 5 / Tools / price drop unchanged.

### Tests for User Story 1

- [X] T028 [P] [US1] Add failing `pickTopNews` tests (48h window, breakout preference, omit when none) in `ai-development-radar/lib/radar/home-map.test.ts` (or `lib/news/rank.test.ts` if home-map lacks a test file yet)

### Implementation for User Story 1

- [X] T029 [US1] Implement `pickTopNews` (48h Madrid, listing floor, editorial complete, primary resolved) in `ai-development-radar/lib/radar/home-map.ts`
- [X] T030 [US1] Load `topNews` inside `getHomeExecutive` (fail → `null`, never fake headlines) in `ai-development-radar/lib/radar/home.ts`
- [X] T031 [P] [US1] Create `TodaysBigStory` card (category, headline, source, age, impact+status, why-it-matters, HN if any, analysis + all-News links) in `ai-development-radar/components/radar/home/todays-big-story.tsx`
- [X] T032 [US1] Render News section after `HighImpactRow` and before Top 5; omit when `topNews` is null in `ai-development-radar/components/radar/home-view.tsx`
- [X] T033 [US1] Ensure dirty revalidation includes `/` when Top Story identity changes (document or extend) in `ai-development-radar/app/api/revalidate/route.ts`

**Checkpoint**: Home shows 0–1 News block in correct slot; fixture-driven; rest of home intact

---

## Phase 4: User Story 2 - Scan high-signal News without an endless feed (Priority: P1)

**Goal**: SSR `/news` with Top Story (7d), Must Know, Breakout, Latest High-Signal (≥60, last 7 days, page size 20), category filters, no IGNORE, no duplicate Top Story in Must Know/Latest.

**Independent Test**: Clustered duplicates + mixed scores → one card per event; category filter works; Ignore-band absent; `?category=` / `page>1` → noindex; canonical `/news`.

### Implementation for User Story 2

- [X] T034 [P] [US2] Create `NewsRadarCard` (rich desktop, stacked mobile; source count; impact+status; not a wide table) in `ai-development-radar/components/radar/news/news-radar-card.tsx`
- [X] T035 [P] [US2] Create category filter chips from `news_categories` in `ai-development-radar/components/radar/news/news-filters.tsx`
- [X] T036 [US2] Create `NewsView` sections (Top Story / Must Know / Breakout / Latest + pagination) omitting empty sections in `ai-development-radar/components/radar/news/news-view.tsx`
- [X] T037 [US2] Add Server Component `/news` (`revalidate = 1800`, parse query, robots via `newsDirectoryImpliesNoindex`, ItemList JSON-LD without AggregateRating) in `ai-development-radar/app/news/page.tsx`
- [X] T038 [US2] Include `/news` (both locales) in `ai-development-radar/app/sitemap.ts`
- [X] T039 [US2] Add `revalidatePath("/news")` in `ai-development-radar/app/api/revalidate/route.ts`

**Checkpoint**: `/news` SSR from HTML; filters noindex; Top Story id excluded from Must Know and Latest

---

## Phase 5: User Story 3 - Read Radar analysis and reach the original source (Priority: P1)

**Goal**: `/news/[slug]` force-dynamic analysis page: dual editorial, score explanation, source roles, original link; reachable noindex when `seo_indexable=false`; IGNORE → 404; no full article body.

**Independent Test**: Indexable fixture → paraphrase event, why it matters, primary source, open original URL; HTML has no full third-party article; JSON-LD is Radar analysis with `citation`/`sameAs`, not AggregateRating.

### Implementation for User Story 3

- [X] T040 [US3] Ensure `getNewsBySlug` returns mentions by role + related entities only when confidence ≥0.8 in `ai-development-radar/lib/radar/news-queries.ts`
- [X] T041 [US3] Create detail layout (summary, why-it-matters, key facts, affected areas, score breakdown, sources by role, related entities, original link `rel="noopener noreferrer"`) in `ai-development-radar/components/radar/news/news-detail-view.tsx`
- [X] T042 [US3] Add `/news/[slug]` (`dynamic = "force-dynamic"`, `dynamicParams = true`, robots from `seo_indexable`, 404 below listing floor / IGNORE) in `ai-development-radar/app/news/[slug]/page.tsx`
- [X] T043 [P] [US3] Optional OG image for News slug in `ai-development-radar/app/news/[slug]/opengraph-image.tsx` (reuse `lib/og/entity-image.tsx` patterns if present)
- [X] T044 [US3] Add indexable News detail rows to sitemap (`seo_indexable = true` only) in `ai-development-radar/app/sitemap.ts`

**Checkpoint**: Detail is analysis + original source; noindex details stay reachable but off sitemap

---

## Phase 6: User Story 4 - Ingest, cluster, and score events without duplicating coverage (Priority: P1)

**Goal**: Hourly n8n collector reads `news_sources`, fetches allowlisted methods, clusters deterministically, LLM only after prefilter (R/T/N + dual editorial), writes impact/breakout/seo, continues on per-source failure, revalidates only when dirty.

**Independent Test**: Second identical run → no duplicate mentions/stories; three URL variants of one event → one story; two loose same-day events stay separate; one failing source does not abort; `NEWS_COLLECTOR_LIMIT=1` bounds work.

### Tests for User Story 4

- [X] T045 [P] [US4] Add failing prefilter / mention unique-key tests in `ai-development-radar/lib/news/prefilter.test.ts`
- [X] T046 [P] [US4] Add integration-style pipeline test (normalize → cluster → score → Top Story eligibility) in `ai-development-radar/lib/news/pipeline.test.ts`

### Implementation for User Story 4

- [X] T047 [US4] Implement deterministic prefilter (denylist / allow keywords / freshness gate helpers) in `ai-development-radar/lib/news/prefilter.ts`
- [X] T048 [US4] Create inactive-by-default workflow `AI Radar — Developer News Collector` with DATA-wrapper Groq, batch 3, Switch fetch_method, mention upsert, cluster, score, ingestion_run, dirty revalidate in `n8n/ai-radar-developer-news-collector.json`
- [X] T049 [US4] Mount collector JSON at `/workflows/ai-radar-developer-news-collector.json` in `n8n/docker-compose.yml` and `docker-compose.prod.yml`
- [X] T050 [US4] Register collector in `deploy/import-workflows.sh` and `deploy/vps-seed-n8n.sh`
- [X] T051 [US4] Document `NEWS_COLLECTOR_LIMIT` (never `NEXT_PUBLIC_*`) in `ai-development-radar/.env.example` and root `.env.example` if present
- [X] T052 [P] [US4] Optional Code-node sync helper in `scripts/patch-news-collector.mjs`

**Checkpoint**: Limited manual collector run writes mentions/stories + `news_ingestion_runs`; 304 → no Groq; failing source continues

---

## Phase 7: User Story 5 - Refresh community signal without rewriting the article (Priority: P2)

**Goal**: 2h n8n signal refresh matches HN Firebase URLs to recent stories, insert-only hourly snapshots, recomputes bonus/impact/breakout without LLM, revalidates only if dirty.

**Independent Test**: Matched fixture increases bonus; editorial columns unchanged; second snapshot same UTC hour is no-op; no HN HTML scrape.

### Tests for User Story 5

- [X] T053 [P] [US5] Add failing age-normalized velocity / snapshot key tests if not already covered in `ai-development-radar/lib/news/score.test.ts`

### Implementation for User Story 5

- [X] T054 [US5] Create inactive workflow `AI Radar — News Signal Refresh` (topstories+newstories ≤30+30, item batches of 10, metrics UPSERT DO NOTHING on conflict, no Groq) in `n8n/ai-radar-news-signal-refresh.json`
- [X] T055 [US5] Mount signal-refresh JSON in `n8n/docker-compose.yml` and `docker-compose.prod.yml`
- [X] T056 [US5] Register signal-refresh in `deploy/import-workflows.sh` and `deploy/vps-seed-n8n.sh`
- [X] T057 [US5] Document `NEWS_REFRESH_LIMIT` in `ai-development-radar/.env.example`

**Checkpoint**: Manual refresh inserts metrics; editorial text untouched; idempotent per hour

---

## Phase 8: User Story 6 - Reach News from navigation in both languages (Priority: P2)

**Goal**: News under Trending (between New and Price Drops); `/news` and `/news/[slug]` mark Trending active; ES/EN chrome + editorial fields; no new top-level nav item; no fake search.

**Independent Test**: Desktop Trending menu and mobile drawer reach `/news`; `/en/news` shows EN chrome + `summary_en` / `why_it_matters_en` when stored.

### Implementation for User Story 6

- [X] T058 [US6] Insert News → `/news` in Trending menu between New and Price Drops in `ai-development-radar/components/radar/site-header.tsx`
- [X] T059 [US6] Treat `/news` and `/news/[slug]` as Trending-active in `ai-development-radar/components/radar/site-header.tsx`
- [X] T060 [P] [US6] Optional footer link to `/news` in `ai-development-radar/components/radar/site-footer.tsx`
- [X] T061 [US6] Confirm locale editorial selection (ES default, EN under `/en`) in `ai-development-radar/lib/radar/news-map.ts` and listing/detail views

**Checkpoint**: Nav contract matches `contracts/navigation.md`; search still `/trending?q=` unchanged

---

## Phase 9: User Story 7 - Operate sources and collectors in production (Priority: P2)

**Goal**: Operator docs for architecture, verified sources, scoring, both n8n runbooks, VPS deploy/rollback; seed state inspectable; no invented live RSS URLs.

**Independent Test**: Docs describe `NEWS_COLLECTOR_LIMIT` / `NEWS_REFRESH_LIMIT` manual runs, run counters, inactive unverified sources, migration + import + activate without replacing nginx/Docker/pipeline.

### Implementation for User Story 7

- [X] T062 [P] [US7] Write `docs/news/architecture.md` (tables, flows, non-goals, no `radar_items` News)
- [X] T063 [P] [US7] Write `docs/news/sources.md` (verification protocol; HN verified; families inactive until GET 200)
- [X] T064 [P] [US7] Write `docs/news/scoring.md` (weights, bonus, breakout, recency rank, revalidate dirty rules)
- [X] T065 [P] [US7] Write `docs/news/production-deployment.md` (migrate, env, import, credentials, activate, smoke, rollback, optional `n8n_news` GRANTs)
- [X] T066 [P] [US7] Write `docs/n8n/developer-news-collector.md` aligned with `contracts/n8n-developer-news-collector.md`
- [X] T067 [P] [US7] Write `docs/n8n/news-signal-refresh.md` aligned with `contracts/n8n-news-signal-refresh.md`

**Checkpoint**: Operator can follow docs end-to-end without inventing feed URLs

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Shipping bar and validation across stories

- [X] T068 Run `npm test`, `npm run typecheck`, `npm run lint` in `ai-development-radar/` and fix News regressions
- [X] T069 Run production `npm run build` in `ai-development-radar/` for News routes
- [X] T070 Execute [quickstart.md](./quickstart.md) smoke checklist (home slot, `/news`, detail, empty omit, limited n8n runs)
- [X] T071 Confirm Daily Radar / mixed Top 5 / `radar_items` unchanged (no News type, no `radar_daily.news`) via spot-check of `ai-development-radar/app/radar/` and migration
- [X] T072 Run `graphify update .` at repo root after code changes

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS** all user stories
- **US1–US3 (Phases 3–5)**: Depend on Foundational; can use SQL fixtures without n8n
- **US4 (Phase 6)**: Depends on Foundational (`lib/news` + schema); can proceed in parallel with US1–US3 after foundation
- **US5 (Phase 7)**: Depends on Foundational + preferably US4 story rows existing; independently testable with fixtures
- **US6 (Phase 8)**: Depends on Foundational; best after US2 routes exist (links work)
- **US7 (Phase 9)**: Depends on US4–US5 workflow files existing for accurate runbooks
- **Polish (Phase 10)**: After desired stories complete

### User Story Dependencies

| Story | Priority | Depends on | Notes |
|-------|----------|------------|-------|
| US1 Homepage | P1 | Foundation | MVP; fixtures OK |
| US2 `/news` | P1 | Foundation | Independent of home |
| US3 Detail | P1 | Foundation (+ US2 card patterns helpful) | Independent via direct slug |
| US4 Collector | P1 | Foundation | Parallel with US1–US3 after foundation |
| US5 Signal | P2 | Foundation | Needs stories to match; no LLM |
| US6 Nav/i18n | P2 | Foundation | Wire after `/news` exists |
| US7 Ops | P2 | US4+US5 artifacts | Docs last |

### Within Each User Story

- Tests (where listed) before implementation
- Pure libs before n8n Code nodes
- Queries before RSC pages
- Pages before nav polish
- Workflows before operator docs

### Parallel Opportunities

- T003–T005 in Setup
- T006–T013 foundational tests together
- T014–T021 lib implementations together after tests exist
- After Foundation: US1 UI ∥ US2 UI ∥ US3 detail ∥ US4 collector (different files)
- T062–T067 docs in parallel

---

## Parallel Example: Foundational tests

```bash
# After T002 constants exist, launch failing tests together:
Task: "url.test.ts"
Task: "ssrf.test.ts"
Task: "fingerprint.test.ts"
Task: "score.test.ts"
Task: "breakout.test.ts"
Task: "rank.test.ts"
Task: "filters.test.ts"
Task: "primary.test.ts"
```

## Parallel Example: User Story 2

```bash
Task: "news-radar-card.tsx"
Task: "news-filters.tsx"
# Then sequentially: news-view → app/news/page.tsx → sitemap/revalidate
```

## Parallel Example: After Foundation (team)

```bash
# Developer A: US1 home (T028–T033)
# Developer B: US2+US3 public News (T034–T044)
# Developer C: US4 collector (T045–T052)
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL)
3. Complete Phase 3: US1 homepage News with SQL fixture
4. **STOP and VALIDATE**: Independent Test for US1
5. Demo “what happened that I should know?” on home

### Incremental Delivery

1. Setup + Foundational → libs + schema ready  
2. US1 → homepage MVP  
3. US2 → `/news` listing  
4. US3 → analysis detail + SEO  
5. US4 → live ingestion  
6. US5 → HN signal  
7. US6 → nav discoverability  
8. US7 + Polish → production-ready  

### Suggested MVP scope

**US1 only** (after Foundation), with a SQL fixture story — proves product promise without requiring n8n in the first demo. Ship US2+US3 next for a complete public surface; then US4 for live data.

---

## Notes

- [P] = different files, no incomplete-task dependency
- Do **not** add `radar_items.type = 'news'` or Daily Radar News blocks
- Do **not** invent RSS URLs marked `active=true`
- Impact Score is never LLM-authored; LLM supplies R, T, N (+ dual editorial) only
- Commit after each task or logical group
- Stop at any story checkpoint to validate independently

---
description: "Task list for AI Tools Intelligence implementation"
---

# Tasks: AI Tools Intelligence

**Input**: Design documents from `/specs/001-tools-intelligence/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included. Spec §FR-042 and plan §16 require independent checks of pricing classification, free limits, % change, verification freshness, Tool Radar Score, BREAKOUT, dedup, and URL normalize.

**Organization**: Setup → Foundational (blocks all stories) → US1–US7 in spec priority → Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (`[US1]`…`[US7]`) — setup/foundational/polish have none
- Every task includes an exact file path

## Path Conventions

Existing Next app `ai-development-radar/`, migrations `supabase/migrations/`, collectors `n8n/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Test runner, type routing, copy, and `lib/tools` home without schema yet

- [X] T001 Add `tsx` as a devDependency and a `test` script (`tsx --test lib/tools/**/*.test.ts`) in `ai-development-radar/package.json`
- [X] T002 Create Tool score/verification constants (weights 30/20/15/15/10/5/5, 7-day and 21-day windows, event-type enums) in `ai-development-radar/lib/tools/constants.ts`
- [X] T003 [P] Add `tool: "tools"` to `TYPE_SECTION` and `RadarType` in `ai-development-radar/lib/site.ts`
- [X] T004 [P] Add `PAGE_COPY.tools` (ES/EN title **AI Tools for Developers** and spec description) in `ai-development-radar/lib/seo.ts`
- [X] T005 [P] Add `nav.tools` plus `tools.*` directory/detail/verification strings (icon+label, not color-only) in `ai-development-radar/lib/i18n/messages.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema, seed identity (no prices), pure scoring/classification, server queries. **No user story UI until this phase is done.**

**⚠️ CRITICAL**: User story work must not start before this checkpoint

### Tests (write first; they MUST fail)

- [X] T006 [P] Add failing URL/domain canonicalize tests in `ai-development-radar/lib/tools/url.test.ts`
- [X] T007 [P] Add failing multi-label pricing tests (no single free boolean; enterprise price null) in `ai-development-radar/lib/tools/pricing.test.ts`
- [X] T008 [P] Add failing free-limit parse tests (numeric vs “Limited Agent requests” → value null) in `ai-development-radar/lib/tools/free-limit.test.ts`
- [X] T009 [P] Add failing verification-status window tests in `ai-development-radar/lib/tools/verification.test.ts`
- [X] T010 [P] Add failing Tool Radar Score weight and sample-vector tests in `ai-development-radar/lib/tools/score.test.ts`
- [X] T011 [P] Add failing BREAKOUT fail-closed tests (score ≥95 without extraordinary signal → not breakout) in `ai-development-radar/lib/tools/breakout.test.ts`
- [X] T012 [P] Add failing price/limit % change tests (null and divide-by-zero safe) in `ai-development-radar/lib/tools/change.test.ts`
- [X] T013 [P] Add failing alias/dedup key tests in `ai-development-radar/lib/tools/canonicalize.test.ts`

### Implementation (make T006–T013 pass)

- [X] T014 [P] Implement homepage/domain normalize in `ai-development-radar/lib/tools/url.ts`
- [X] T015 [P] Implement pricing-label helpers in `ai-development-radar/lib/tools/pricing.ts`
- [X] T016 [P] Implement free-limit parser in `ai-development-radar/lib/tools/free-limit.ts`
- [X] T017 [P] Implement verification status derivation in `ai-development-radar/lib/tools/verification.ts`
- [X] T018 [P] Implement composite Tool Radar Score in `ai-development-radar/lib/tools/score.ts`
- [X] T019 [P] Implement Tools BREAKOUT extra-signal rule in `ai-development-radar/lib/tools/breakout.ts`
- [X] T020 [P] Implement percentage-change helper in `ai-development-radar/lib/tools/change.ts`
- [X] T021 [P] Implement alias merge keys in `ai-development-radar/lib/tools/canonicalize.ts`
- [X] T022 Implement untrusted-text normalize + SHA-256 helpers in `ai-development-radar/lib/tools/hash.ts`
- [X] T023 Add `isToolBreakout` fail-closed helper (do not change non-tool `isBreakout` defaults) in `ai-development-radar/lib/radar/levels.ts`

### Schema & data access

- [X] T024 Create additive migration (widen `radar_items_type_check` to `tool`; nullable tool columns; `tool_categories`, `tool_aliases`, `tool_plans`, `tool_plan_snapshots`, `tool_sources`, `tool_source_revisions`, `tool_events`, `tool_relations`; `radar_daily.tools jsonb`; drop/recreate `radar_scores` + `radar_catalog` with tool formula; `refresh_tool_seo()`; skip tools in generic `refresh_radar_seo`) in `supabase/migrations/20260825120000_radar_items_tools.sql`
- [X] T025 Seed ≥15 spec tools with identity + official URLs + category + aliases only (no prices/limits) in `supabase/migrations/20260825120001_radar_tools_seed.sql`
- [X] T026 Extend `RadarCatalogItem` / daily types with tool listing fields (`pricing_labels`, free-limit summary, cheapest paid, `publish_status`) without requiring them on other types in `ai-development-radar/lib/radar/types.ts`
- [X] T027 Map `tool` / `tools` in `normalizeRadarType` in `ai-development-radar/lib/radar/utils.ts`
- [X] T028 Add `getPublishedTools` and `getToolBySlug` (`publish_status = published`, `type = tool`, React `cache`) in `ai-development-radar/lib/radar/tool-queries.ts`
- [X] T029 Re-export tool queries from `ai-development-radar/lib/radar/server.ts`

**Checkpoint**: `npm test` in `ai-development-radar` passes; migration applies; seed rows exist with null prices

---

## Phase 3: User Story 1 - Decide from the Tools directory in seconds (Priority: P1) 🎯 MVP

**Goal**: `/tools` is an SEO-first decision directory: featured signals, scannable list (desktop table/hybrid, mobile cards), honest pricing/free/verification/Radar fields when present — not a marketplace.

**Independent Test**: Open `/tools` with seeded tools; identify at least one worth-trying (or explicit ignore), whether a free plan exists, and whether it is limited, without visiting a vendor site. No hardcoded prices in React.

### Tests for User Story 1

- [X] T030 [P] [US1] Add failing tests that listing sort keys (`radar` | `trending` | `updated` | `price` | `newest`) are a closed set in `ai-development-radar/lib/tools/directory-query.test.ts`

### Implementation for User Story 1

- [X] T031 [US1] Implement directory query parse/sort allowlist in `ai-development-radar/lib/tools/directory-query.ts`
- [X] T032 [P] [US1] Create reusable badges (pricing, free tier, verification, category, Radar score with icon+label+score) in `ai-development-radar/components/radar/tools/badges.tsx`
- [X] T033 [US1] Create directory table (desktop) and card (mobile) rows showing spec fields when available in `ai-development-radar/components/radar/tools/tool-row.tsx`
- [X] T034 [US1] Create featured-signal strip (BREAKOUT, MUST TRY, major pricing, important updates) without crowding the page in `ai-development-radar/components/radar/tools/featured-signals.tsx`
- [X] T035 [US1] Create `ToolsView` (header copy from spec, featured, list, optional best-free/open-source/self-hosted only when classification matches) in `ai-development-radar/components/radar/tools/tools-view.tsx`
- [X] T036 [US1] Add Server Component `/tools` (`revalidate = 3600`, `Promise.all` queries, ItemList JSON-LD without ratings) in `ai-development-radar/app/tools/page.tsx`
- [X] T037 [US1] Restrict tool logos to official domain (no wildcard CDN) in `ai-development-radar/lib/tools/logo.ts` and `ai-development-radar/next.config.ts`
- [X] T038 [US1] Include `/tools` in the sitemap in `ai-development-radar/app/sitemap.ts`
- [X] T039 [US1] Add `revalidatePath("/tools")` in `ai-development-radar/app/api/revalidate/route.ts`

**Checkpoint**: `/tools` renders seed catalog from HTML; mobile does not require a wide table; `npm test` still passes

---

## Phase 4: User Story 2 - Trust a tool’s pricing, free tier, and “is it really free?” (Priority: P1)

**Goal**: `/tools/[slug]` evergreen page with plans, exact/qualitative limits, caveats, verification, sources, bounded history. n8n collector writes verified facts; frontend never hardcodes prices.

**Independent Test**: On a published slug, state cheapest paid (or custom/unknown), free limits or official wording, and verification state. Failed fetch must not wipe last verified plans (collector rule).

### Tests for User Story 2

- [X] T040 [P] [US2] Add failing tests that hash skip vs region-change is explicit in `ai-development-radar/lib/tools/hash.test.ts`

### Implementation for User Story 2

- [X] T041 [US2] Implement region vs full-page hash compare in `ai-development-radar/lib/tools/hash.ts`
- [X] T042 [P] [US2] Add `getToolPlans`, `getToolSources`, `getToolSnapshots` (bounded), `getToolEvents` in `ai-development-radar/lib/radar/tool-queries.ts`
- [X] T043 [US2] Create “is it really free?”, plans, free-tier, sources, last verification sections in `ai-development-radar/components/radar/tools/tool-pricing-sections.tsx`
- [X] T044 [US2] Create tool detail layout (header, analysis, history, adoption) in `ai-development-radar/components/radar/tools/tool-detail-view.tsx`
- [X] T045 [US2] Add `/tools/[slug]` (`dynamic = "force-dynamic"`, `seo_indexable` robots, title/description per spec) in `ai-development-radar/app/tools/[slug]/page.tsx`
- [X] T046 [P] [US2] Add OG image for tools in `ai-development-radar/app/tools/[slug]/opengraph-image.tsx`
- [X] T047 [P] [US2] Add `tool` label in `TYPE_LABEL` in `ai-development-radar/lib/og/entity-image.tsx`
- [X] T048 [US2] Write operator runbook (pipeline, DATA wrapper, fail-closed prices) in `docs/n8n/ai-tools-collector.md`
- [X] T049 [US2] Implement collector workflow (fetch → hash → extract → upsert plans → insert snapshots/events; never null-out on HTTP fail) in `n8n/ai-radar-tools-collector.json`
- [X] T050 [US2] Align LLM extract JSON with `specs/001-tools-intelligence/contracts/llm-pricing-extract.schema.json` inside `n8n/ai-radar-tools-collector.json`
- [X] T051 [US2] Call `refresh_tool_seo()` after successful verifies in `n8n/ai-radar-tools-collector.json`

**Checkpoint**: Slug 404 vs 200; verification visible on any shown price; collector second run with unchanged hash skips LLM

---

## Phase 5: User Story 3 - Filter and sort without junk search pages (Priority: P1)

**Goal**: Category, pricing type, Radar status, open source, self-hosted, provider, search, sort — all server-side. Any filter query → `noindex,follow` and canonical `/tools`.

**Independent Test**: Apply category + pricing + status; coherent results; view-source/robots noindex when querystring present; empty state invents nothing.

### Tests for User Story 3

- [X] T052 [P] [US3] Add failing tests that any non-default directory param implies noindex in `ai-development-radar/lib/tools/directory-query.test.ts`

### Implementation for User Story 3

- [X] T053 [US3] Extend `directory-query.ts` with category, pricing, status, open_source, self_hosted, provider, `q`, `page` in `ai-development-radar/lib/tools/directory-query.ts`
- [X] T054 [US3] Apply filters in SQL (`pricing_labels`, category, `radar_priority`) in `ai-development-radar/lib/radar/tool-queries.ts`
- [X] T055 [US3] Set `robots: { index: false, follow: true }` and canonical `/tools` when filters present in `ai-development-radar/app/tools/page.tsx`
- [X] T056 [US3] Add filter UI (accessible labels) in `ai-development-radar/components/radar/tools/tools-filters.tsx`
- [X] T057 [US3] Wire filters + empty state in `ai-development-radar/components/radar/tools/tools-view.tsx`

**Checkpoint**: `/tools?pricing=free` is noindex; canonical remains `/tools`

---

## Phase 6: User Story 4 - See what changed and why it matters (Priority: P2)

**Goal**: Material price/limit/product events on Daily Radar (≤5, no padding) and home (3–5). Tool page already has history from US2.

**Independent Test**: With a documented plan price change, daily/home can show previous → new and %. Empty news day shows fewer than 5 cards.

### Tests for User Story 4

- [X] T058 [P] [US4] Add failing tests for `parseTools` daily JSON shape in `ai-development-radar/lib/radar/tool-map.test.ts`

### Implementation for User Story 4

- [X] T059 [US4] Implement `parseTools` / daily card mapping in `ai-development-radar/lib/radar/tool-map.ts`
- [X] T060 [US4] Extend `DailyRadarEdition` with `tools` and counts in `ai-development-radar/lib/radar/types.ts`
- [X] T061 [US4] Parse `row.tools` in `buildEdition` in `ai-development-radar/lib/radar/utils.ts`
- [X] T062 [US4] Mention tools in daily signal copy in `ai-development-radar/lib/radar/compose-signal.ts`
- [X] T063 [US4] Add AI Tools section (Radar card + price-drop style) in `ai-development-radar/components/radar/daily-radar-view.tsx`
- [X] T064 [P] [US4] Add PriceChange and ToolUpdate badges in `ai-development-radar/components/radar/tools/badges.tsx`
- [X] T065 [US4] Add compact Tools Worth Watching (max 5) in `ai-development-radar/components/radar/home-view.tsx`
- [X] T066 [US4] Fetch home tools via `Promise.all` in `ai-development-radar/app/page.tsx`
- [X] T067 [US4] Add `getHomeTools` / `getFeaturedToolSignals` in `ai-development-radar/lib/radar/tool-queries.ts`
- [X] T068 [US4] Extend Daily Builder SELECT + UPSERT `tools` (max 5, copy numbers from SQL only) in `n8n/ai-radar-daily-builder.json`

**Checkpoint**: `/radar/{date}` Tools section omitted when jsonb empty; home never lists a full directory

---

## Phase 7: User Story 5 - Compare alternatives and related Radar knowledge (Priority: P2)

**Goal**: Stored relations only — alternatives and cross-family links when they exist; no ungrounded LLM pairings.

**Independent Test**: Tool with `tool_relations` shows alternatives; tool without omits or empty; daily cards link to `/tools/[slug]`.

- [X] T069 [P] [US5] Add `getToolRelations` / `getToolAlternatives` in `ai-development-radar/lib/radar/tool-queries.ts`
- [X] T070 [US5] Render alternatives + related repo/model/mcp/skill/video links in `ai-development-radar/components/radar/tools/tool-relations.tsx`
- [X] T071 [US5] Mount relations on the detail view in `ai-development-radar/components/radar/tools/tool-detail-view.tsx`
- [X] T072 [US5] Link daily tool cards to `/tools/[slug]` in `ai-development-radar/components/radar/daily-radar-view.tsx`
- [X] T073 [US5] Seed a few explicit alternative pairs (category-compatible only) in `supabase/migrations/20260825120002_radar_tools_relations_seed.sql`

**Checkpoint**: No fake alternatives list on a tool with zero relations

---

## Phase 8: User Story 6 - Navigation, Daily Radar, and home as sixth family (Priority: P2)

**Goal**: Tools in header/footer catalog; daily counts; existing families still work.

**Independent Test**: Header/footer show Tools; `/repositories` and a model slug still 200; daily header can count tools.

- [X] T074 [P] [US6] Add Tools to `NAV` in `ai-development-radar/components/radar/site-header.tsx`
- [X] T075 [P] [US6] Add Tools to footer `CATALOG` in `ai-development-radar/components/radar/site-footer.tsx`
- [X] T076 [US6] Include `tool` in `getNewTodayCounts` in `ai-development-radar/lib/radar/queries.ts`
- [X] T077 [US6] Show tool count on daily header in `ai-development-radar/components/radar/daily-radar-view.tsx`
- [X] T078 [US6] Show Tools on home family counts in `ai-development-radar/components/radar/home-view.tsx`
- [X] T079 [US6] Exclude unpublished tools from generic `getCatalog` so trending is not polluted by candidates in `ai-development-radar/lib/radar/queries.ts`

**Checkpoint**: Five existing families remain linked; Tools is discoverable in nav

---

## Phase 9: User Story 7 - Discovery stays accurate (Priority: P3)

**Goal**: Candidates `needs_review` / `publish_status = candidate` never index; aliases collapse; Tier 2 never writes verified prices.

**Independent Test**: Two aliases → one published row; a candidate is not in sitemap; discovery mention of a price is not shown as verified.

### Tests for User Story 7

- [X] T080 [P] [US7] Extend canonicalize tests for Claude Code-style aliases in `ai-development-radar/lib/tools/canonicalize.test.ts`

### Implementation for User Story 7

- [X] T081 [US7] Enforce `seo_indexable` false for candidates in `refresh_tool_seo` inside `supabase/migrations/20260825120000_radar_items_tools.sql` (or follow-up migration if already applied)
- [X] T082 [US7] Keep `getIndexableSitemapRows` free of `type = tool` candidates in `ai-development-radar/lib/radar/queries.ts`
- [X] T083 [US7] Add discovery nodes (GitHub existence only, `needs_review`, no Product Hunt, no verified plans from Tier 2) in `n8n/ai-radar-tools-collector.json`
- [X] T084 [US7] Document merge-duplicate operator steps (`first_seen` oldest wins) in `docs/n8n/ai-tools-collector.md`

**Checkpoint**: Candidate tools absent from `/sitemap.xml`; public `/tools` only `published`

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Quality bar, a11y, no facet landings, graphify

- [X] T085 [P] Ensure SoftwareApplication JSON-LD has no `aggregateRating` in `ai-development-radar/components/radar/tools/tool-detail-view.tsx`
- [X] T086 [P] Add keyboard/focus/contrast-friendly filter controls (names, not color-only status) in `ai-development-radar/components/radar/tools/tools-filters.tsx`
- [X] T087 Confirm V1 does **not** add `/tools/free` or other facet landings (no files under `ai-development-radar/app/tools/free/`)
- [X] T088 Run `npm test`, `npm run lint`, and `npm run build` in `ai-development-radar/package.json`
- [X] T089 Walk `specs/001-tools-intelligence/quickstart.md` against local `/tools` and one slug
- [X] T090 Run `graphify update .` at repo root after code changes
- [X] T091 Do not show affiliate CTAs on tool pages (leave `try-model-cta` off Tools) in `ai-development-radar/components/radar/tools/tool-detail-view.tsx`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Immediate
- **Foundational (Phase 2)**: After Setup — **blocks all user stories**
- **US1 (Phase 3)**: After Phase 2 — MVP directory
- **US2 (Phase 4)**: After Phase 2; can start in parallel with US1 on different files (`[slug]` vs `page.tsx`); collector needed for live prices
- **US3 (Phase 5)**: After US1 (`/tools` page exists)
- **US4 (Phase 6)**: After US2 collector/events (or empty jsonb is OK); home/daily files conflict with US6 — sequence US4 then US6 or split files carefully
- **US5 (Phase 7)**: After US2 detail view
- **US6 (Phase 8)**: After US1 (nav to `/tools`); daily counts after US4 types
- **US7 (Phase 9)**: After Phase 2 aliases + US1 sitemap
- **Polish**: After desired stories

### User Story Dependencies

- **US1**: After foundational only
- **US2**: After foundational; independent URL `/tools/[slug]`
- **US3**: Depends on US1 page
- **US4**: Depends on `radar_daily.tools` (foundational) + parser; richer with US2 events
- **US5**: Depends on US2 detail
- **US6**: Nav independent of US2; counts need US4 types
- **US7**: After foundational publish_status

### Parallel Opportunities

- T003–T005; T006–T013; T014–T021
- After Phase 2: US1 directory vs US2 collector JSON (different files)
- T074–T075 header/footer
- T085–T086 polish

### Within Each User Story

- Tests fail first where listed
- Queries before views before `app/` routes
- n8n writes never from Next.js

---

## Parallel Example: User Story 1

```text
T030 directory-query.test.ts
T032 components/radar/tools/badges.tsx
T037 lib/tools/logo.ts
```

Then T031 → T033 → T034 → T035 → T036 sequentially on overlapping view files.

---

## Parallel Example: Foundational tests

```text
T006 lib/tools/url.test.ts
T007 lib/tools/pricing.test.ts
T008 lib/tools/free-limit.test.ts
T009 lib/tools/verification.test.ts
T010 lib/tools/score.test.ts
T011 lib/tools/breakout.test.ts
T012 lib/tools/change.test.ts
T013 lib/tools/canonicalize.test.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup
2. Phase 2 Foundational (migration + tests + queries)
3. Phase 3 US1 `/tools`
4. **STOP**: demo directory with seed identities and UNKNOWN/unverified pricing — no invented numbers

### Incremental Delivery

1. US2 slug + collector → verified prices
2. US3 filters + noindex
3. US4 daily/home signals
4. US5 relations
5. US6 nav/counts
6. US7 discovery unpublished
7. Polish + quickstart

### Parallel Team Strategy

- After Phase 2: Dev A US1 UI, Dev B US2 n8n + hash, Dev C remaining unit tests
- US3 waits for US1 `page.tsx`
- US6 header can ship as soon as `/tools` exists

---

## Notes

- Do not hardcode Cursor/n8n/plan prices in any `components/` or `app/` file
- Do not use `EntityView` for Tools
- `is_free` on `radar_items` is not Tools source of truth (`pricing_labels` / `tool_plans`)
- Commit after each logical group; `/speckit-implement` executes these tasks in order
- Checklist `checklists/production.md` is requirements-quality, not a substitute for these tasks

---
description: "Task list for AI Development Radar homepage and primary navigation redesign"
---

# Tasks: Redesign AI Development Radar Home

**Input**: Design documents from `/specs/004-home-redesign/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included for `home-map` selectors (plan Technical Context + [quickstart.md](./quickstart.md)). Spec is UI/IA; tests cover pick/drop merge only — no Playwright.

**Organization**: Setup → Foundational (DTO + pure map + assembler) → US1 first screen (MVP) → US2 navigation → US3 compact rankings → US4 real Breakout/drop data → US5 SEO/FAQ/i18n polish → Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: `[US1]`–`[US5]` on story-phase tasks only
- Every task includes an exact file path

## Path Conventions

App under `ai-development-radar/` (`app/`, `components/radar/`, `lib/radar/`, `lib/i18n/`).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Shared copy and types. No new npm packages.

- [x] T001 Add ES/EN strings for nav groups (`Trending`/`Tendencias`, `Ecosystem`/`Ecosistema`), home kickers (Video of the Day, Editor’s Pick, Biggest Price Drop, Top 5, Top Tools, compact rankings, Daily Radar CTA), and empty omit (no placeholder pick copy) in `ai-development-radar/lib/i18n/messages.ts`
- [x] T002 [P] Add `HomeExecutive`, `BiggestPriceDrop`, and `EditorPick` types per `specs/004-home-redesign/data-model.md` in `ai-development-radar/lib/radar/types.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Pure selection/merge and a server assembler that all stories consume. **No user-story UI until this checkpoint.**

**⚠️ CRITICAL**: Do not change scoring in `lib/radar/levels.ts`, `lib/tools/score.ts`, or YouTube impact. No migrations.

### Tests (write first; MUST fail until T005)

- [x] T003 [P] Add failing tests for: empty `try_this_week` omits pick; first editorial item wins (not highest score); more-negative % wins between model and tool; incomplete prices skipped; unverified tool skipped; wrong calendar day skipped — in `ai-development-radar/lib/radar/home-map.test.ts`

### Implementation

- [x] T004 Implement `pickEditorPick`, `selectBiggestPriceDrop`, and home caps helpers per `specs/004-home-redesign/contracts/biggest-price-drop.md` in `ai-development-radar/lib/radar/home-map.ts`
- [x] T005 Implement `getHomeExecutive()` (`server-only`, React `cache`, `Promise.all`, try/catch empty DTO) in `ai-development-radar/lib/radar/home.ts`: `getLatestDaily`, `parseRecommendations` first item or omit, `getHomeVideos(1)`, `getCatalog` mixed limit 5, type lists limit 5, `getHomeTools` slice 3; **priceDrop and breakout may be null stubs** until US4; stop using `getNewTodayCounts` / `getPriceDrops(5)` from this assembler
- [x] T006 Re-export `getHomeExecutive` from `ai-development-radar/lib/radar/server.ts`
- [x] T007 Run `npm test` in `ai-development-radar/` and confirm `lib/radar/home-map.test.ts` passes

**Checkpoint**: Assembler returns a typed DTO; tests green; homepage still old UI

---

## Phase 3: User Story 1 - Understand what matters today in one short scan (Priority: P1) 🎯 MVP

**Goal**: Compact context + Video of the Day (thumbnail, no iframe) + full-width high-impact row that can show Editor’s Pick and omit empty slots. Ranked tables may still be the old ones until US3.

**Independent Test**: Open `/`. Name the pick (or confirm it is omitted), see at most one video with official thumb + YouTube link, no iframe in view-source. High-impact row has no placeholder cards.

### Implementation for User Story 1

- [x] T008 [P] [US1] Create compact context header (edition date, product line, not a marketing hero, single page `h1` stays in the view) in `ai-development-radar/components/radar/home/home-context.tsx`
- [x] T009 [P] [US1] Create featured Video of the Day (reuse `VideoRadarCard` or a featured layout: official thumb, play affordance, title, channel, date, duration, status, why, YouTube link, View all `/videos`, useful `alt`) in `ai-development-radar/components/radar/home/featured-video.tsx`
- [x] T010 [P] [US1] Create Editor’s Pick card (type, name, why, Radar icon+score+label, one metric, analysis link or no fake href) in `ai-development-radar/components/radar/home/editors-pick-card.tsx`
- [x] T011 [US1] Create high-impact row: present cards share width; order Price Drop | Pick | Breakout; omit missing; omit entire row if zero cards; stack on small viewports — drop/breakout slots render nothing until US4 — in `ai-development-radar/components/radar/home/high-impact-row.tsx`
- [x] T012 [US1] Compose the new first-screen sections and keep FAQ lower; stop rendering the six “new today” tiles, the 3-video stack, and the 5-drop grid in `ai-development-radar/components/radar/home-view.tsx`
- [x] T013 [US1] Switch `HomePage` to `getHomeExecutive()` and pass `HomeExecutive` into `HomeView` in `ai-development-radar/app/page.tsx` (`revalidate = 3600` unchanged)

**Checkpoint**: First screen matches US1; old compact-able tables may still sit below

---

## Phase 4: User Story 2 - Reach every destination without a crowded bar (Priority: P1)

**Goal**: Grouped header IA with accessible dropdowns, active routes, mobile drawer, visible search.

**Independent Test**: Desktop: six top-level items + search + ES/EN; keyboard open/close Trending and Ecosystem. Phone: drawer reaches Tools, MCP, Price Drops without the footer. Radar active on `/` only, not `/radar`.

### Implementation for User Story 2

- [x] T014 [US2] Replace the ten sibling links with Radar (`/`), Trending menu, Ecosystem menu, Tools, Models, Videos per `specs/004-home-redesign/contracts/navigation.md` using `ai-development-radar/components/ui/dropdown-menu.tsx` in `ai-development-radar/components/radar/site-header.tsx`
- [x] T015 [US2] Add active-route highlighting via `usePathname` + `splitLocalePath` (group vs direct rules, Radar = home only) in `ai-development-radar/components/radar/site-header.tsx`
- [x] T016 [US2] Add mobile (`<md`) drawer or native `<dialog>` with the same IA, search, and language; `aria-expanded`/open state; Escape closes; no new npm package — in `ai-development-radar/components/radar/site-header.tsx`
- [x] T017 [US2] Show the existing Trending `q` search field whenever desktop nav is visible (`md+`, not only `lg`) and inside the mobile drawer in `ai-development-radar/components/radar/site-header.tsx`

**Checkpoint**: Header usable on laptop and phone; category pages unchanged

---

## Phase 5: User Story 3 - Scan ranked intelligence without a second analytics dashboard (Priority: P1)

**Goal**: Top 5 mixed Radar, Top 3 Tools, Top 5 repos/skills/models; View all links; no MCP Top 5.

**Independent Test**: Count rows: ≤5 mixed, ≤3 tools, ≤5 per category column. Desktop three-column grid; mobile stacked rows, not a mandatory wide horizontal table.

### Implementation for User Story 3

- [x] T018 [US3] Add a compact mixed Top 5 column mode (`#`, item, type, Radar icon+score+status, change — no extra stars/input/output on home) in `ai-development-radar/components/radar/item-table.tsx`
- [x] T019 [P] [US3] Create compact ranking lists (repos: stars+growth+Radar; skills: installs+growth+Radar; models: provider+price+Radar; View all) in `ai-development-radar/components/radar/home/compact-ranking.tsx`
- [x] T020 [P] [US3] Render Top 3 tools as compact ranked rows (category, Radar, pricing state) reusing `ai-development-radar/components/radar/tools/tool-row.tsx` badges from `ai-development-radar/components/radar/home-view.tsx`
- [x] T021 [US3] Replace leftover full `RankingTable` home sections with compact Top 5 + three-column rankings + View all links; add Daily Radar CTA to `/radar/{date}` or `/radar` in `ai-development-radar/components/radar/home/home-radar-cta.tsx` and `ai-development-radar/components/radar/home-view.tsx`

**Checkpoint**: Ranked home matches caps; MCP only via Ecosystem / mixed Top 5 / pick

---

## Phase 6: User Story 4 - Trust exceptional signals only when they are real (Priority: P1)

**Goal**: Same-day verified Biggest Price Drop (models + tools) and at most one real Breakout in the high-impact row.

**Independent Test**: Fixture with no same-day drop and no Breakout → those cards absent. Fixture with tool and model same-day drops → only the larger % shown with previous→current. Older/unverified/incomplete ignored.

### Tests for User Story 4

- [x] T022 [P] [US4] Extend failing-then-passing cases for Madrid-day matching and model input vs output dimension pick in `ai-development-radar/lib/radar/home-map.test.ts`

### Implementation for User Story 4

- [x] T023 [US4] Query same-day `llm_price_changes` and verified `tool_events` `PRICE_DECREASE` per `specs/004-home-redesign/contracts/biggest-price-drop.md` (parse text prices; `Europe/Madrid` date; published tools only) in `ai-development-radar/lib/radar/home.ts` (or a helper in `ai-development-radar/lib/radar/queries.ts` re-exported from `home.ts`)
- [x] T024 [US4] Load Breakout candidates via `getCatalog({ indexable: true, minScore: 95, limit: 20 })` and `pickBreakout` from `ai-development-radar/components/radar/breakout-feature.tsx` inside `ai-development-radar/lib/radar/home.ts` (do not invent Breakout)
- [x] T025 [P] [US4] Create Biggest Price Drop card (previous struck, current, %, dimension, date, details link; not larger than Editor’s Pick) in `ai-development-radar/components/radar/home/biggest-price-drop-card.tsx`
- [x] T026 [US4] Adapt `BreakoutFeature` to a high-impact **row card** (keep `pickBreakout`) in `ai-development-radar/components/radar/breakout-feature.tsx` and wire both cards through `ai-development-radar/components/radar/home/high-impact-row.tsx`

**Checkpoint**: Drop/Breakout only when real; pick still omitted if no editorial list

---

## Phase 7: User Story 5 - Keep intelligence, language, and search quality (Priority: P2)

**Goal**: One `h1`, semantic sections, existing home metadata, JSON-LD for visible lists + FAQ, compact FAQ below CTA, ES/EN chrome, no YouTube iframe.

**Independent Test**: View-source: one `h1`, FAQ at bottom, FAQ JSON-LD, no iframe. `/en` localizes nav groups and home kickers. Search still submits to Trending.

### Implementation for User Story 5

- [x] T027 [US5] Keep `PAGE_COPY.home` metadata; shrink `ItemList` JSON-LD to visible Top 5 and Top 3 tools only in `ai-development-radar/components/radar/home-view.tsx` and `ai-development-radar/lib/seo.ts` (do not weaken descriptions)
- [x] T028 [US5] Keep the existing three FAQ items + `faqJsonLd` **below** the Daily Radar CTA, visually quieter than spotlights, in `ai-development-radar/components/radar/home-view.tsx`
- [x] T029 [US5] Verify featured video `alt` and no iframe; confirm language switcher still works with grouped nav in `ai-development-radar/components/radar/home/featured-video.tsx` and `ai-development-radar/components/radar/site-header.tsx`

**Checkpoint**: SEO/i18n contract held after the visual redesign

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Remove leftovers, verify gates, refresh graph.

- [x] T030 Remove unused home imports (`getNewTodayCounts`, `getPriceDrops`, try-this list UI, count tiles) from `ai-development-radar/app/page.tsx` and `ai-development-radar/components/radar/home-view.tsx`
- [x] T031 [P] Confirm `ai-development-radar/package.json` has no new production dependencies
- [x] T032 Run `npm test`, `npm run typecheck`, and `npm run lint` in `ai-development-radar/`
- [x] T033 Walk [quickstart.md](./quickstart.md) manual scenarios (desktop + ~375px nav, omit states, caps, one `h1`)
- [x] T034 Run `graphify update .` from the repo root after code changes

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Immediate
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS** all user stories
- **US1–US5**: Depend on Foundational; then P1 stories (US1–US4) before US5 polish of the same surfaces
- **Polish**: After desired stories

### User Story Dependencies

- **US1 (P1)**: After Foundational — first screen; drop/breakout cards empty until US4
- **US2 (P1)**: After Foundational — header only; can run in parallel with US1 (different files except shared `messages.ts` already done)
- **US3 (P1)**: After US1 `home-view.tsx` exists (same file) — sequential after US1 recommended
- **US4 (P1)**: After US1 high-impact row exists; fills drop/breakout
- **US5 (P2)**: After US1–US3 so FAQ/JSON-LD attach to the new outline

### Within Each Story

- Tests before implementation where listed (T003, T022)
- Types/map before assembler before UI
- Story checkpoint before raising priority

### Parallel Opportunities

- T001 and T002 (different files)
- T003 in parallel with T001/T002 if types are stubbed; otherwise after T002
- T008, T009, T010 in parallel
- T019 and T020 in parallel
- T025 in parallel with T023/T024
- US2 (`site-header.tsx`) in parallel with US1 components under `components/radar/home/`

---

## Parallel Example: User Story 1

```bash
# After Foundational:
Task: "Create home-context.tsx"
Task: "Create featured-video.tsx"
Task: "Create editors-pick-card.tsx"
# Then sequential: high-impact-row → home-view → page.tsx
```

## Parallel Example: User Story 2 (with US1)

```bash
# Same time as US1 home/* components:
Task: "Grouped dropdowns in site-header.tsx"
# Then active state, drawer, search visibility in the same file (sequential)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1–2 (types, `home-map` tests, assembler)
2. Phase 3 US1 (context, video, pick row)
3. **STOP**: Validate first-screen scan without waiting for compact tables or new nav

### Incremental Delivery

1. Setup + Foundational
2. US1 first screen → demo
3. US2 header → demo
4. US3 compact rankings → demo
5. US4 real drop/breakout → demo
6. US5 SEO/FAQ → polish + quickstart

### Parallel Team Strategy

- After Phase 2: Developer A US1 `home/*`; Developer B US2 `site-header.tsx`
- Then A continues US3/US4 on `home-view` / `home.ts`; B idle or US5 i18n pass

---

## Notes

- [P] = different files, no incomplete-task dependency
- Do not hard-code Cursor, n8n, Devin, GPT, etc.
- Do not edit n8n workflows or score formulas
- Footer may stay a flat map (spec FR-043)
- Commit after each task or logical group if the operator wants git history

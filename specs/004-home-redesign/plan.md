# Implementation Plan: Redesign AI Development Radar Home

**Branch**: `004-home-redesign` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-home-redesign/spec.md`

**Note**: Spec Kit feature id is `004-home-redesign`. Design artifacts live under this directory until `/speckit-tasks`.

## Summary

Redesign the **existing** public homepage and **primary header navigation** so a developer can see what matters today in seconds: compact date/context, one Video of the Day, then a full-width high-impact row (Biggest Price Drop, Editor’s Pick, Breakout — present cards only). Ranked sections shrink to Top 5 mixed Radar, Top 3 Tools, Top 5 repos/skills/models, a Daily Radar CTA, and a compact FAQ.

This is a **presentation + query-composition** change. Reuse App Router Server Components, `revalidate = 3600`, Radar Score / Breakout rules, catalog SQL, home video ranking, Daily Radar `try_this_week`, and i18n. Do **not** change scoring, n8n, schema, or category pages. Do **not** hard-code entities.

Technical approach: a server-only `getHomeExecutive()` assembler (caps + omit-empty), a new `getBiggestPriceDrop(radarDate)` that merges **same-day** model token drops and verified tool `PRICE_DECREASE` events by largest negative percentage, grouped header menus (existing Radix dropdown + a no-new-dep mobile drawer), and split home UI under `components/radar/home/` instead of growing `home-view.tsx`.

## Technical Context

**Language/Version**: TypeScript 5, Next.js 15 App Router, React 19 in `ai-development-radar/`.

**Primary Dependencies**: Existing — `next`, `react`, `postgres` via `lib/db.ts`, Tailwind, `@radix-ui/react-dropdown-menu` (`components/ui/dropdown-menu.tsx`), `next/image` for YouTube thumbs. **New production dependencies: none.**

**Storage**: Existing PostgreSQL. Read `radar_catalog`, `radar_daily`, `radar_items`, `llm_price_changes`, `tool_events`. **No migrations.**

**Testing**: Existing Node test runner + `tsx` (`lib/radar/*.test.ts`). Add pure-function tests for Editor’s Pick selection, biggest-drop merge, and compact home mapping.

**Target Platform**: Existing production (`aidevradar.com`, Docker `web`, hourly ISR). Dark-only chrome.

**Project Type**: Web application (SSR public homepage + site header).

**Performance Goals**: Primary home intelligence in initial HTML (no client fetch gate); `export const revalidate = 3600` unchanged; no YouTube iframe on first load; parallel `Promise.all` for independent reads (already the home pattern).

**Constraints**: Spec clarifications are frozen (editorial first item or omit; 3-card row; models+tools same-day %; FAQ kept). No scoring/workflow/schema changes. No hard-coded product names. Radar statuses always icon + score + label. Keyboard-accessible menus.

**Scale/Scope**: One homepage (`/`) + global `SiteHeader` (all public pages). Caps: 1 pick, 1 video, 0–1 breakout, 0–1 drop, 5 mixed, 3 tools, 5×3 category lists.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still a placeholder. Gates from the feature spec and live Radar conventions:

| Gate | Status |
|------|--------|
| Homepage + primary nav only — no parallel Radar product | Pass |
| Do not change Radar / Tool / YouTube / Breakout scoring | Pass |
| Do not add data sources, CMS, or scoring systems | Pass |
| Do not redesign category pages, n8n, or global search | Pass |
| Server-rendered public HTML; no client-only intelligence fetch | Pass |
| No invented prices, picks, or Breakouts | Pass |
| Reuse existing design tokens, Radar icons, badges | Pass |
| Secrets / vendor scrape stay off the browser | Pass (read-only SQL already on server) |

**Post-design re-check**: Same gates hold. New code is query composition + UI split. `tool_events.verified = true` is fail-closed for tool drops. No new tables. Radix dropdown is already a production dependency.

## Project Structure

### Documentation (this feature)

```text
specs/004-home-redesign/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── home-page.md
│   ├── navigation.md
│   └── biggest-price-drop.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
ai-development-radar/
  app/page.tsx                              # thinner: call getHomeExecutive, pass DTO
  app/layout.tsx                            # unchanged aside from header behavior
  components/radar/site-header.tsx          # grouped IA, active route, mobile drawer
  components/radar/home-view.tsx            # compose sections only
  components/radar/home/                    # NEW: section presentations
    home-context.tsx
    featured-video.tsx
    high-impact-row.tsx
    editors-pick-card.tsx
    biggest-price-drop-card.tsx
    compact-ranking.tsx
    home-radar-cta.tsx
  components/radar/breakout-feature.tsx     # card variant for the row (keep pickBreakout)
  components/radar/item-table.tsx           # compact "homeTop5" columns
  lib/radar/server.ts                       # re-export new getters
  lib/radar/home.ts                         # NEW: assembler + selectors (server-safe split if needed)
  lib/radar/home-map.ts                     # NEW: pure pick/merge (unit-tested)
  lib/radar/home-map.test.ts
  lib/radar/queries.ts                      # getBiggestPriceDrop SQL helper or keep in home.ts
  lib/radar/tool-queries.ts                 # getHomeTools already exists; slice 3 in assembler
  lib/radar/video-queries.ts                # getHomeVideos(1) — no ranking change
  lib/i18n/messages.ts                      # nav groups + home section copy ES/EN
  lib/seo.ts                                # keep PAGE_COPY.home; do not weaken metadata
```

**Structure Decision**: Stay inside `ai-development-radar/`. Do not add `backend/` or a package. Pure selection/merge lives in `lib/radar/home-map.ts` so tests do not boot Next. SQL stays in existing server-only modules.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| New `getBiggestPriceDrop` merge | Spec requires models **and** tools, same-day, verified % | Extending `getPriceDrops` (models only) cannot show a tool plan drop |
| Split `components/radar/home/*` | Spec forbids a giant `page.tsx` / undifferentiated home | One 400-line `home-view.tsx` already failed scanability |
| Mobile drawer (new UI) | Current header hides all links below `md` | Footer-only access fails SC-006 |

No extra tables, no new npm packages, no scoring forks.

---

## Architecture (explicit)

### 1. Home executive assembler

`app/page.tsx` keeps `revalidate = 3600`, `generateMetadata` via `PAGE_COPY.home`, and try/catch empty fallbacks.

New `getHomeExecutive()` (React `cache`, `server-only`) loads in parallel:

| Input | Existing function | Home cap |
|-------|-------------------|----------|
| Latest daily edition | `getLatestDaily()` | date, `try_this_week`, link `/radar/{date}` |
| Mixed Top 5 | `getCatalog({ indexable: true, limit: 5 })` | 5 |
| Breakout candidates | `getCatalog({ indexable: true, minScore: 95, limit: 20 })` | 0–1 via `pickBreakout` |
| Repos / skills / models | `getCatalog({ type, limit: 5 })` (models `indexable: true`) | 5 each |
| Tools | `getHomeTools()` | slice 3 |
| Video | `getHomeVideos(1)` | 0–1 |
| Biggest drop | **new** query using edition `radar_date` | 0–1 |

**Stop calling** `getNewTodayCounts()` and `getPriceDrops(5)` from home. Counts tiles and the five-drop grid leave the homepage.

Editor’s Pick: `parseRecommendations(daily.try_this_week, catalogForLookup)[0]` or omit. Do not use `composeDailySignal` fallbacks (repo[0] etc.).

### 2. Navigation

`SiteHeader` remains a client component (i18n + locale search form).

Desktop (`md+`): Radar → `/` (active on home); Trending + Ecosystem as Radix `DropdownMenu` (keyboard, focus, Escape); Tools / Models / Videos as links; search visible whenever the desktop nav is; compact ES/EN.

Mobile (`<md`): control that opens a full-screen or sheet panel listing the same IA (groups as headings + links). Search + language inside the panel. No new Radix package — overlay + `useState` + focus/Escape/`aria-expanded`, or the native `<dialog>` element.

Active state: `usePathname` + `splitLocalePath`. Group active if any child route matches (`/trending`, `/new`, `/price-drops` / `/repositories`, `/skills`, `/mcp`).

### 3. Homepage UI hierarchy

1. Compact context (date from `radar_date`, product line, not a marketing hero) + Video of the Day (featured visual, not a row slot).
2. High-impact row: Price Drop | Editor’s Pick | Breakout; omit missing; remaining share width; stack on small viewports.
3. Top 5 compact table (`#`, item, type, Radar icon+score+status, change).
4. Top 3 tool ranked rows (reuse tool pricing badges, not directory tables).
5. Three-column compact rankings (repos / skills / models).
6. CTA → `/radar/{latestDate}` or `/radar`.
7. Compact FAQ + existing `faqJsonLd`.

Reuse `RadarMark` / `RadarScore` / `RecommendationBadge` / `VideoRadarCard` (featured layout, still thumbnail + outbound YouTube). Adapt `BreakoutFeature` so it is a **row card**, not a page-width hero that outranks Editor’s Pick.

### 4. i18n and SEO

Extend `lib/i18n/messages.ts` for group labels and new kickers. One `h1`. ItemList JSON-LD for the visible Top 5 (and Tools 3 if present). Do not drop FAQ structured data.

### 5. Tests

`lib/radar/home-map.test.ts`: omit pick on empty list; first editorial item wins; drop merge prefers more negative %; incomplete prices skipped; older-than-edition-day skipped; tool unverified skipped; model vs tool comparison by percentage only.

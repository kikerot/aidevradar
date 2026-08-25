# Research: Redesign AI Development Radar Home

**Feature**: `004-home-redesign`  
**Date**: 2026-08-25

All Technical Context unknowns are resolved from the live `ai-development-radar/` app. No new vendor research required.

## 1. Editor’s Pick source

**Decision**: First item of Daily Radar `try_this_week` after `parseRecommendations()`; omit if missing/empty.

**Rationale**: Clarification A. `parseRecommendations` already hydrates slug, type, score, and reason from catalog. `composeDailySignal` fallbacks (first repo/skill/…) are **rejected** — they would label ranking as editorial.

**Alternatives considered**: New primary-pick column (out of scope / no CMS); highest Radar Score fallback (blurs Top 5 vs pick).

## 2. High-impact row vs Video of the Day

**Decision**: One full-width row of Biggest Price Drop | Editor’s Pick | Breakout (present cards share width). Video of the Day is a separate featured visual beside/under compact context, never a fourth slot.

**Rationale**: Clarification A for the 3-element block. YouTube thumbnails need width; equal 1/3 cards would crush the video.

**Alternatives considered**: Pick | Video | Breakout in one row; stacked full-width bands; original spec duo Pick | Video with a second pair for drop/breakout.

## 3. Biggest Price Drop universe and window

**Decision**: Merge (a) `llm_price_changes` for `metric_date = radar_date` with previous+current numeric prices and a negative % and (b) `tool_events` where `event_type = 'PRICE_DECREASE'`, `verified = true`, parseable previous/new numbers, `percentage_change < 0`, and Madrid calendar date of `coalesce(effective_at, detected_at)` equals `radar_date`. Winner = most negative percentage (largest drop). No FX between $/month and $/million tokens.

**Rationale**: Clarifications B then A. Current `getPriceDrops` is models-only and `order by input_price_change_percentage asc`. Tool events already store `percentage_change` via `percentageChange()` (20→16 ⇒ `-20`). `verified` fail-closed matches “do not invent”.

**Alternatives considered**: Models only (current home — contradicts visual/tool example); 7/14-day windows (would mix old news into “today”); using `radar_daily.tools` PRICE_DROP JSON only (would miss verified events not copied into the edition; events are the source of truth).

**Implementation note**: `tool_events.previous_value` / `new_value` are **text**. Ineligible if `Number(...)` is not finite. Plan name is not a column; surface `title` (e.g. `{plan} price decrease`) plus tool `name`/`slug` from `radar_items`.

## 4. Breakout selection without changing scoring

**Decision**: Reuse `isBreakout` / `pickBreakout`. Feed candidates from `getCatalog({ indexable: true, minScore: 95, limit: 20 })` so a genuine Breakout is not missed just because it is not in the displayed Top 5. Show at most one. If also in Top 5, both may appear.

**Rationale**: Spec forbids redesigning Breakout thresholds. Today `pickBreakout(trending)` only sees 10 mixed rows.

**Alternatives considered**: Only scan Top 5 (can hide a real Breakout); dedicated SQL `is_breakout` on tools only (incomplete for repos/skills/models).

## 5. Video of the Day

**Decision**: `getHomeVideos(1)` — existing order (1 breakout, 1 best explanation, trending, recent). Thumbnail via `next/image` (`i.ytimg.com` already allowlisted). Outbound YouTube link. No iframe.

**Rationale**: Spec says use the existing public home ranking, cap 1. Empty → omit block.

**Alternatives considered**: Highest `radar_score` among all videos; Daily Radar `videos[0]` (different pipeline, not the current home ranking).

## 6. Top lists caps and mixed catalog

**Decision**: Mixed Top 5 = `getCatalog({ indexable: true, limit: 5 })` (already `type <> 'video'`). Tools = `getHomeTools().slice(0, 3)`. Repos/skills/models = type-filtered catalog `limit: 5`. No MCP Top 5.

**Rationale**: Matches live catalog semantics; videos stay in the featured slot.

**Alternatives considered**: Include videos in mixed Top 5 (would change catalog membership — out of scope).

## 7. Navigation implementation

**Decision**: Desktop grouped menus = existing `components/ui/dropdown-menu.tsx` (Radix). Mobile = header drawer/`<dialog>` **without** adding `@radix-ui/react-dialog`. Active route via `usePathname` + `splitLocalePath`. Radar top-level → `/`. Search form still `GET` `withLocalePath("/trending")` `q`. Language switcher unchanged.

**Rationale**: Radix dropdown already in production (`theme-switcher`). Adding Dialog is an unnecessary dependency. Current `SiteHeader` has **no** mobile nav (`hidden md:flex`) — must add a drawer for SC-006.

**Alternatives considered**: Keep ten sibling links and shrink type (spec forbids); CSS-only hover menus (fails keyboard); Navigation Menu package (new dep).

## 8. Home component split

**Decision**: Assembler DTO into `HomeView`; sections under `components/radar/home/`. Keep `JsonLd` + FAQ in the view. Do not rebuild `RankingTable` as a second design system — add a compact column mode.

**Rationale**: Spec composition requirement. `home-view.tsx` already mixes ten sections.

**Alternatives considered**: Rewrite only CSS in place (would leave 10-item tables and three videos).

## 9. Performance / caching

**Decision**: Keep `revalidate = 3600`, `Promise.all`, React `cache` on queries, server render of all executive fields. Home remains try/catch → empty collections.

**Rationale**: Unchanged public ISR contract. Spec: no client-only intelligence fetch.

**Alternatives considered**: `force-dynamic` home (worse TTFB, no benefit); client SWR for rankings (violates FR-040).

## 10. Testing

**Decision**: Pure functions in `lib/radar/home-map.ts` + `tsx --test`. Visual/a11y checks in [quickstart.md](./quickstart.md), not a browser suite in this feature.

**Rationale**: Matches Tools/YouTube test pattern. No Playwright in repo.

**Alternatives considered**: Only manual QA (selection bugs on price merge would ship).

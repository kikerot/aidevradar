# Quickstart: Home redesign validation

Prove the executive homepage and grouped navigation against [spec.md](./spec.md). Implementation details live in `/speckit-tasks`.

## Prerequisites

- Repo root with `ai-development-radar/`
- Node + existing app env (`DATABASE_URL` / Postgres as used for local `next dev`)
- Optional: a Daily Radar row for “today” with `try_this_week`, plus catalog scores

## Setup

```powershell
cd ai-development-radar
npm install
```

## Automated checks

```powershell
npm test
npm run typecheck
npm run lint
```

Expect new cases in `lib/radar/home-map.test.ts` (and existing radar/tool tests still green):

- Empty `try_this_week` → no Editor’s Pick
- First editorial item selected (not highest score)
- Tool vs model drop: more negative % wins
- Missing previous/current → candidate skipped
- Tool `verified: false` skipped
- Date ≠ intelligence day skipped

## Run the app

```powershell
npm run dev
```

Open `http://localhost:3000` and `/en`.

## Manual scenarios (map to spec stories)

1. **First screen**: Compact date/context (not a huge hero). Video of the Day is a thumbnail + YouTube link, **no** iframe in View Source. Below: at most three high-impact cards in one row on a laptop width.
2. **Omit**: If there is no editorial list, no pick card. If no same-day verified drop, no drop card. If no Breakout, no breakout card. If all three missing, no empty row of placeholders.
3. **Caps**: Count mixed Radar rows ≤ 5, tools ≤ 3, repos/skills/models ≤ 5. No six “new today” tiles. Not three videos.
4. **Nav desktop**: Six top-level items (Radar, Trending, Ecosystem, Tools, Models, Videos) + search + ES/EN. Tab into Trending/Ecosystem menus; Escape closes. Radar is active on `/`, not on `/radar`.
5. **Nav phone** (~375px): Open menu; reach Tools, MCP, Price Drops without scrolling the footer. Search available in the menu.
6. **SEO**: One `h1`. FAQ still at the bottom. `ItemList` / FAQ JSON-LD present.
7. **No hard-coding**: Spotlights match live DB names, not Cursor/n8n/Devin from the mock.

## Expected outcomes

| Check | Pass |
|-------|------|
| `npm test` | home-map + existing tests pass |
| Home HTML | Executive modules only; iframe absent |
| Header | Grouped IA; mobile drawer works |
| Scoring | Unchanged (no edits to score formulas) |

If Postgres is empty, the page still renders chrome and empty copy — never sample production brands.

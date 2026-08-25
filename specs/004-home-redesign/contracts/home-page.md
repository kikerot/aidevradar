# Contract: Homepage executive surface

Visitor-facing `/` (and `/en`). Server Components. No vendor scrape from the browser.

## Route

| Method | Path | Indexable | Notes |
|--------|------|-----------|--------|
| GET | `/` | Yes | ES default |
| GET | `/en` | Yes | English chrome |

`export const revalidate = 3600` unchanged.

## HTML outline

1. Exactly one meaningful `h1` (localized product statement — not the date).
2. Date / context as non-`h1` kicker.
3. `h2` (or equivalent) per present section: Video of the Day, high-impact row (or per-card labels), Top 5, Top Tools, Repositories, Skills, Models, Daily Radar CTA, FAQ.
4. No YouTube `<iframe>` in initial HTML.
5. Video thumbnail `alt` derived from title.

## JSON-LD (keep, shrink to visible lists)

- `ItemList` of mixed Top 5 (names + canonical URLs only).
- Optional `ItemList` of Top 3 tools when present.
- `FAQPage` from the same three Q&As as today (localized).

Do not emit list items for omitted spotlights.

## Metadata

Reuse `PAGE_COPY.home` via `pageMetadata`. Do not weaken title/description (developer intelligence radar, not a blog).

## Data assembler output

See [data-model.md](../data-model.md) `HomeExecutive`. Caps:

| Field | Max | Empty |
|-------|-----|--------|
| editorPick | 1 | omit card |
| video | 1 | omit featured video |
| priceDrop | 1 | omit card |
| breakout | 1 | omit card |
| topRadar | 5 | empty copy |
| topTools | 3 | omit tools section |
| topRepos / topSkills / topModels | 5 each | empty copy per column |
| high-impact row | 3 cards | omit entire row if 0 cards |

## Links (must exist when the module is shown)

| Module | Primary | Secondary |
|--------|---------|-----------|
| Video | YouTube `url` | `/videos` |
| Editor’s Pick | entity path if slug | — |
| Price drop | `/tools/{slug}` or `/models/{slug}` | `/price-drops` acceptable as extra |
| Breakout | entity path | — |
| Top 5 | `/trending` or `/radar/{date}` as “View full Radar” | CTA uses latest edition |
| Tools | `/tools` | |
| Repos / Skills / Models | `/repositories` `/skills` `/models` | |
| CTA | `/radar/{radarDate}` else `/radar` | |

No dead cards: if there is no href, still show the name but do not fake a link.

## Caching / failure

On query failure, render chrome + honest empty sections (current `HomePage` try/catch). Do not hard-code sample tools.

## Out of contract

`/tools`, `/models`, `/videos`, `/price-drops`, `/radar/[date]` page bodies — unchanged except remaining reachable from new nav/home links.

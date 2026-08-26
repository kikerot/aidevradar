# Contract: Homepage News (“Today’s Big Story”)

Applies to `GET /` and `GET /en`. Extends [004 home-page.md](../../004-home-redesign/contracts/home-page.md). Does not change Video of the Day, high-impact row membership, Top 5, Tools, or FAQ.

## Placement

After `HighImpactRow`, before mixed Top 5. Dedicated section. Never a fourth high-impact card. Never above Video of the Day. Omit entire section if no eligible story.

## Eligibility (server)

Exactly one story from PostgreSQL via `pickTopNews`:

- `news_impact_score >= 60`
- `published_at` within 48 hours (Europe/Madrid)
- editorial complete (ES+EN summary + why-it-matters)
- `primary_url` present
- rank by `is_breakout` desc, then `news_impact * recency_factor` desc

## Display

| Field | Required |
|-------|----------|
| Category label (locale) | yes |
| Headline (`display_title` or `original_title`) | yes |
| Primary source name | yes |
| Relative age or date | yes, accessible timestamp |
| News Impact + status icon + Must Know/Breakout/… label | yes, never color-only |
| Why it matters (locale field) | yes |
| HN points/comments | if latest snapshot exists |
| Link to `/news/{slug}` | yes |
| Link to `/news` | yes |

No hard-coded vendor names. No original article body.

## `HomeExecutive` addition

```text
topNews: NewsStoryCard | null
```

On query failure: `topNews = null` (omit section); rest of home unchanged.

## JSON-LD

Optional extra `ItemList` of one item **only if** `topNews` is shown. Do not list omitted News. Do not emit AggregateRating.

## Caching

Home `revalidate = 3600` unchanged. Collector revalidates `/` when Top Story identity or eligibility changes.

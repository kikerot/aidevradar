# Contract: News directory query

Server-only. Same idea as Tools `directory-query.ts`: parse search params, never throw on garbage input, drive listing + robots.

## Input

`URLSearchParams` from `/news` (and `/en/news`).

| Key | Parse |
|-----|--------|
| `category` | Trim; accept only slugs present in `news_categories` with `active = true`; else ignore |
| `page` | Integer ≥1; default 1; invalid → 1 |

Unknown keys ignored.

## Output

```text
category: string | null
page: number
pageSize: 20
noindex: boolean
```

`noindex` is true if `category != null` OR `page > 1`.

Canonical URL always `/news` (or `/en/news`) without query.

## Listing SQL (Latest High-Signal)

- `news_impact >= 60`
- `radar_status != 'ignore'`
- `published_at >= now() - 7 days`
- optional `category_slug = category`
- exclude Top Story id of this page
- `ORDER BY published_at DESC, news_impact DESC`
- `LIMIT 20 OFFSET (page-1)*20`

Must Know / Breakout / Top Story queries do not use `page`. Category filter **does** apply to those sections so a category deep-link stays coherent.

## Helper name

`parseNewsDirectoryQuery` + `newsDirectoryImpliesNoindex` in `lib/news/` (pure) or `lib/radar/news-map.ts`. Unit tests in `lib/news/*.test.ts`.

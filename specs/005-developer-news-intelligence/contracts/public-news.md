# Contract: Public News pages

Server Components. Postgres only. No browser fetch of external news.

## Routes

| Method | Path | Indexable | Notes |
|--------|------|-----------|--------|
| GET | `/news` | Yes if no filter/page query | ES default |
| GET | `/en/news` | Same | English chrome + editorial EN |
| GET | `/news?category=&page=` | No | Canonical `/news` |
| GET | `/news/[slug]` | Iff `seo_indexable` | Always reachable if listing-floor story |

`/news`: `export const revalidate = 1800`  
`/news/[slug]`: `dynamic = "force-dynamic"`, `dynamicParams = true`

404 if slug unknown **or** story is IGNORE / below listing floor (no public URL).

## `/news` outline

1. One `h1`: Developer AI News (localized).
2. Subtitle: ecosystem changes developers need to know.
3. **Top Story** — strongest listing-floor story in the last **7 days** (`is_breakout` then `rank_key`). Home still uses the **48h** window ([home-news.md](./home-news.md)); `/news` may show a Top Story when home omits the section. If none, omit.
4. **Must Know** — status `must_know` and not `is_breakout`, exclude Top Story id. Omit if empty.
5. **Breakout** — `is_breakout`. May include Top Story. Omit if empty.
6. **Latest High-Signal** — `published_at` desc, impact ≥60, last 7 days, exclude Top Story id, paginated.
7. Category filter chips from `news_categories.active` (labels ES/EN).

## Query params

| Param | Values |
|-------|--------|
| `category` | active slug or omit |
| `page` | integer ≥1, size 20, applies to Latest only |

Any non-default param → `robots.index = false`. Helper `newsDirectoryImpliesNoindex` (same idea as Tools).

## Card (`NewsRadarCard`)

Unequal weight: category, headline, source, time, short summary (locale), why-it-matters (optional on compact), impact + status, HN if any, “N sources”, primary indicator, internal detail link. Not a wide table. Mobile stacks.

## Detail page

Sections: what happened (summary), why developers should care, key facts, who/what is affected, score explanation (weights + components, not LLM prose dump), sources by role (Primary / Discovered via / Additional / Community), related entities if any, original `primary_url` (clear “original source” label, `rel="noopener noreferrer"`).

No full article, no long quotes (>25 words discouraged; not required to enforce programmatically beyond not storing body).

`robots`: `index: seo_indexable`.

Open Graph `article` with `publishedTime`. Structured data: `Article` with `headline`, `datePublished`, `inLanguage`, `publisher` = AI Development Radar, `mainEntityOfPage` = canonical Radar URL, `citation` or `sameAs` = `primary_url`. **Not** `author` as Apple. **Not** `AggregateRating`.

## Sitemap

- `/news` both locales (existing `entry()` helper).
- Detail rows: `seo_indexable = true` only, `lastModified` = `updated_at` or `published_at`.
- Do not add News to `getIndexableSitemapRows` (that query is `radar_items`).

## Metadata copy

See spec FR-058/059. Store in `PAGE_COPY.news` ES/EN.

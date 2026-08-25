# Public HTTP contracts (Next.js App Router)

Visitor-facing surface. Implementation uses Server Components and `lib/radar/tool-queries.ts`. No vendor scrape from these routes.

## Routes

| Method | Path | Indexable | Notes |
|--------|------|-----------|--------|
| GET | `/tools` | Yes (canonical) | Directory. ES default; `/en/tools` via existing locale prefix |
| GET | `/tools?{filters}` | **No** (`noindex,follow`) | Same data; canonical `/tools` |
| GET | `/tools/[slug]` | Only if `seo_indexable` | `robots.index` from row |
| GET | `/radar/[date]` | Existing | Extra **AI Tools** section when `tools` jsonb non-empty |
| GET | `/` | Existing | Optional “Tools Worth Watching” 3–5 items |

## Directory query parameters (all optional)

Server-parsed. Combinations do **not** get unique sitemap entries.

| Param | Values |
|-------|--------|
| `category` | `tool_categories.slug` |
| `pricing` | `free` \| `free_with_limits` \| `free_trial` \| `paid` \| `open_source` \| `self_hosted` \| `byok` |
| `status` | `ignore` \| `low_priority` \| `watch` \| `try` \| `must_try` \| `breakout` |
| `open_source` | `1` |
| `self_hosted` | `1` |
| `provider` | slug/text |
| `q` | search name/description |
| `sort` | `radar` \| `trending` \| `updated` \| `price` \| `newest` |
| `page` | integer ≥ 1 |

If **any** of the above except empty defaults is set → `metadata.robots.index = false`.

## Metadata

- `/tools` title/description: spec copy (i18n `PAGE_COPY.tools`).
- `/tools/[slug]` title pattern: `{Name} Pricing, Free Tier, Limits & Alternatives | AI Development Radar` (localized equivalent in ES).
- Description must mention purpose, pricing/free tier, last verification date when known.
- Canonical: unfiltered `/tools` or `/tools/{slug}`.
- JSON-LD: `ItemList` of published tools (name + url only). Tool page: `SoftwareApplication` **without** `aggregateRating`.

## Caching headers / Next

- Directory: `export const revalidate = 3600`.
- Slug: `export const dynamic = "force-dynamic"`.

## Revalidate webhook (existing)

`POST /api/revalidate`  
Header: `x-radar-secret: $REVALIDATE_SECRET`

Must also `revalidatePath("/tools")`.

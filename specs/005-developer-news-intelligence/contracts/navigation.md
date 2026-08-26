# Contract: Primary navigation (News)

Extends [004 navigation.md](../../004-home-redesign/contracts/navigation.md). All other IA unchanged. Search still `GET /trending?q=` (not News search).

## Information architecture

```text
Radar                 → /
Trending (menu)
  Trending            → /trending
  New                 → /new
  News                → /news
  Price Drops         → /price-drops
Ecosystem (menu)
  Repositories        → /repositories
  Skills              → /skills
  MCP                 → /mcp
Tools                 → /tools
Models                → /models
Videos                → /videos
```

i18n key: `nav.news` (ES: “Noticias”, EN: “News”).

## Active route

Add:

| Current path | Active |
|--------------|--------|
| `/news`, `/news/[slug]` | Trending group |

`/radar` still does not mark Radar active.

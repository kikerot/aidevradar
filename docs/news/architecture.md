# News architecture

News is a first-class, time-bound Radar family. Canonical events live in `news_*` tables — **not** `radar_items.type = 'news'`.

## Layers

| Layer | Role |
|-------|------|
| PostgreSQL | `news_categories`, `news_sources`, `news_stories`, `news_mentions`, `news_metrics`, `news_ingestion_runs`, optional `news_story_entities` |
| n8n | Collector (1h) + Signal refresh (2h) |
| Next.js | SSR `/news`, `/news/[slug]`, homepage Today’s Big Story |

## Non-goals

- Generic news portal / comments / voting
- Full-article storage or paywall bypass
- News in mixed Top 5, Daily Radar, or `radar_items`
- Embeddings / LLM merge judge (V1 clustering is deterministic)
- HN HTML scrape

## Public surfaces

- Home: 0–1 story after high-impact row, before Top 5 (48h window)
- `/news`: Top Story (7d), Must Know, Breakout, Latest (≥60, 7d)
- Detail: Radar analysis + original source link

See `specs/005-developer-news-intelligence/` for contracts and scoring.

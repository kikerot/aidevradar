# n8n — News Signal Refresh

**File**: `n8n/ai-radar-news-signal-refresh.json`  
**Name**: AI Radar — News Signal Refresh  
**Default**: inactive, every 2 hours Europe/Madrid

## Credentials

Radar Postgres only. HN Firebase is unauthenticated HTTPS.

## Env

- `NEWS_REFRESH_LIMIT` — max recent listing-floor stories (default 80)

## Pipeline

Load recent stories → GET topstories + newstories → ≤30+30 ids → batch item/{id}.json → match normalized URL → insert `news_metrics` ON CONFLICT DO NOTHING → recompute bonus/impact/breakout **without** LLM → revalidate if dirty.

Do not scrape `news.ycombinator.com` HTML. Do not regenerate editorial fields.

See `specs/005-developer-news-intelligence/contracts/n8n-news-signal-refresh.md`.

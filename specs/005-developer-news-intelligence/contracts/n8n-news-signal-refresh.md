# Contract: n8n AI Radar — News Signal Refresh

**Workflow file**: `n8n/ai-radar-news-signal-refresh.json`  
**Visible name**: `AI Radar — News Signal Refresh`  
**active**: `false` until imported and tested  
**Runbook**: `docs/n8n/news-signal-refresh.md`

## Triggers

- Manual + schedule **every 2 hours**, `Europe/Madrid`
- Optional `NEWS_REFRESH_LIMIT` = max recent listing-floor stories to consider (default 80)

## Pipeline

```text
Insert ingestion_run workflow=signal_refresh
  → Load recent stories (published_at ≥ now()-7d AND news_impact ≥ 60, or is_breakout)
     LIMIT NEWS_REFRESH_LIMIT
  → GET HN topstories.json + newstories.json (timeout 15s)
  → Unique ids, take 30+30
  → Batch GET item/{id}.json (10), skip missing url
  → Normalize item.url; match mentions/stories
  → On match: INSERT news_metrics ON CONFLICT (story_id, snapshot_hour) DO NOTHING
              UPDATE story community_bonus, news_impact, is_breakout (no editorial columns)
  → Summarize hn_matches, breakouts flipped
  → If dirty: POST /api/revalidate
  → Complete run
```

No Groq. No HTML scrape of news.ycombinator.com.

## Credentials

**Radar Postgres** only. HN is unauthenticated HTTPS.

## Idempotency

Same UTC hour + story → no second snapshot. Impact may still be recomputed once; values must be stable for identical inputs.

## Failure

One bad HN item or HTTP 5xx on a batch: record error, continue. Do not fail the whole refresh unless topstories.json itself fails (then status=failed, no story deletes).

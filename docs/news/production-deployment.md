# News production deployment

## Forward

1. Apply `supabase/migrations/20260826130000_radar_news.sql` via `deploy/apply-migrations.sh`
2. Deploy Next app (includes `/news`, home News block, revalidate `/news`)
3. Mount/import n8n JSON:
   - `n8n/ai-radar-developer-news-collector.json`
   - `n8n/ai-radar-news-signal-refresh.json`
4. Credentials: Radar Postgres (+ Groq for collector). Env: `NEWS_COLLECTOR_LIMIT` / `NEWS_REFRESH_LIMIT` for smoke (never `NEXT_PUBLIC_*`)
5. Activate schedules after limited manual runs
6. Smoke: `/`, `/news`, `/news/{slug}`, empty omit

## Rollback

Drop `news_*` tables/functions; revert app/n8n mounts; catalog `radar_items` unchanged.

## Optional `n8n_news` role

```sql
-- Example grants (operators create role/password out of band)
GRANT SELECT, INSERT, UPDATE ON
  news_categories, news_sources, news_stories, news_mentions,
  news_metrics, news_ingestion_runs, news_story_entities TO n8n_news;
GRANT SELECT ON radar_items TO n8n_news;
-- No DELETE on metrics; no DDL
```

V1 may keep the existing **Radar Postgres** credential until this role exists.

Do not replace nginx, Docker layout, or the deploy pipeline.

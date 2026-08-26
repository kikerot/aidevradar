# Quickstart: Developer AI News validation

Prove News against [spec.md](./spec.md). Implementation details live in `/speckit-tasks`.

## Prerequisites

- Repo root with `ai-development-radar/`, Postgres (`DATABASE_URL`), optional n8n
- After implementation: migration `supabase/migrations/*_radar_news.sql` applied

## Setup

```powershell
cd ai-development-radar
npm install
```

Apply migration locally (Docker Postgres or VPS script):

```bash
# example after file exists
bash deploy/apply-migrations.sh supabase/migrations/YYYYMMDDHHMMSS_radar_news.sql
```

## Automated checks

```powershell
cd ai-development-radar
npm test
npm run typecheck
npm run lint
```

Expect `lib/news/*.test.ts` (and existing tools/radar/youtube tests still green):

- Tracking params stripped; content `id=` kept
- `localhost` / RFC1918 rejected
- Same normalized URL → one mention key
- Fingerprint + 12h merge; loose titles without URL match stay two stories
- Impact `min(100, 0.35R+0.25A+0.25T+0.15N + bonus)`
- HN velocity: high points/hour beats stale high points
- Breakout false when score 97 and flags empty
- Recency factor halves ~24h; 5-day story loses Top Story on home
- `newsDirectoryImpliesNoindex` true for `page=2` or `category=`
- Primary source prefers official over HN

## Run the app

```powershell
npm run dev
```

| Check | Expect |
|-------|--------|
| `/` | 0 or 1 News block **after** price/pick/breakout row, **before** Top 5 |
| `/en` | English why-it-matters when stored |
| `/news` | High-signal sections; no IGNORE; Top Story not duplicated in Latest |
| `/news?category=ai-hardware` | Filtered; noindex |
| `/news/{slug}` | Analysis + original source link; no full article |
| Header Trending | News item; `/news` marks Trending active |
| Empty DB | Home omits News; `/news` honest empty; no crash |

## n8n smoke (after JSON exists)

1. Import `n8n/ai-radar-developer-news-collector.json` and `n8n/ai-radar-news-signal-refresh.json` (inactive).
2. Credentials: Radar Postgres, Groq (collector only).
3. `NEWS_COLLECTOR_LIMIT=1` — run collector. One failing source must not stop the run. Check `news_ingestion_runs`.
4. `NEWS_REFRESH_LIMIT=5` — run refresh. No Groq. `news_metrics` unique per hour.
5. Revalidate only if counters show public change.

## Production notes

See `docs/news/production-deployment.md` (written in implementation): migrate → mount/import workflows → activate schedules → `NEWS_*_LIMIT` unset → confirm `/news` SSR.

Do not invent RSS URLs in the smoke test; use HN + any verified feed row.

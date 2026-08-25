# Quickstart: AI Tools Intelligence

Validation guide after `/speckit-implement`. This is not the task list.

## Prerequisites

- Repo root with `.specify/` and `graphify-out/graph.json`
- Postgres that already has Radar migrations through videos (`radar_items.type` includes `video`)
- `ai-development-radar` env: `DATABASE_URL` (server-only)
- n8n with existing **Radar Postgres** credential (same as GitHub/YouTube collectors)
- Optional: Groq or Gemini key already used by collectors — required only when a pricing **region hash** changes

## 1. Apply schema

New file under `supabase/migrations/` (timestamp after `20260824160000_youtube_videos.sql`). Apply with the project’s usual path (`db/init` on first boot, or `psql` / VPS migrate). Confirm:

```sql
select exists (
  select 1 from information_schema.check_constraints
  where constraint_name = 'radar_items_type_check'
);
-- type check allows 'tool'

select count(*) from public.radar_items where type = 'tool';
-- seed identities ≥ 15, prices null
```

Rollback note: see [plan.md](./plan.md) §17.

## 2. Unit tests (deterministic core)

From `ai-development-radar/` after `tsx` is added as a devDependency:

```bash
npm test
```

Expect coverage of: pricing labels, free-limit parse, % change, verification windows, Tool Radar Score, BREAKOUT extra signal, URL normalize. **Fail the feature if these are skipped.**

## 3. Collector (not the Next.js app)

1. Import `n8n/ai-radar-tools-collector.json`.
2. Follow `docs/n8n/ai-tools-collector.md`.
3. Run manually against **one** seed tool with a known official pricing URL.
4. Confirm `tool_plans` rows, `pricing_verified_at` set, `tool_plan_snapshots` inserted, and a second run with unchanged page does **not** call the LLM (source status `unchanged`).
5. Simulate a failed fetch: plans must remain, source `source_unavailable`.

Do not paste live prices into React files to “make the UI work”.

## 4. App routes

```bash
npm run dev --prefix ai-development-radar
```

| Check | Expect |
|-------|--------|
| `/tools` | Title AI Tools for Developers; server-rendered list; ItemList JSON-LD without ratings |
| `/tools?pricing=free` | `noindex`; canonical `/tools` |
| `/tools/{slug}` | 404 if unknown; 200 if published; verification label on any price |
| Phone width | Cards, not a wide table |
| Header | Tools link |
| `/` | At most 5 tool highlights when data exists |
| Latest `/radar/{date}` | AI Tools section only if `tools` jsonb has items |

## 5. SEO / cache

- `/sitemap.xml` includes `/tools` and only `seo_indexable` tool slugs.
- `POST /api/revalidate` with `x-radar-secret` refreshes `/tools`.

## 6. Regression

Existing `/repositories`, `/models/{slug}`, `/videos`, `/radar/{date}` still 200. Non-tool items must not require tool columns.

## 7. Quality gates

```bash
npm run lint --prefix ai-development-radar
npm run build --prefix ai-development-radar
```

Contracts: [public-http.md](./contracts/public-http.md), [n8n-collector.md](./contracts/n8n-collector.md), [data-model.md](./data-model.md).

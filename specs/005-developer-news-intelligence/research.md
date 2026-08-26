# Research: Developer AI News Intelligence

**Feature**: `specs/005-developer-news-intelligence`  
**Date**: 2026-08-26

All Technical Context unknowns are resolved against the live repo and the clarified spec. No open `NEEDS CLARIFICATION`.

---

## Decision: News is a parallel family, not `radar_items.type`

**Decision**: Canonical events live in `news_stories` (+ mentions, metrics, sources, categories, ingestion runs). Do **not** widen `radar_items_type_check` with `news`. Do **not** put News in `radar_catalog`, mixed Top 5, or `radar_daily`.

**Rationale**: Spec FR-016 and Clarifications 2026-08-26. Videos were folded into `radar_items` because they reuse catalog ranking; News is time-bound event clustering with many URLs per event. Stuffing it into the durable catalog would fight `url` uniqueness, `touch_radar_item_last_seen`, and mixed Top 5.

**Alternatives considered**:
- `type = 'news'` on `radar_items` — rejected (url uniqueness, ranking pollution, Daily Radar mixing).
- jsonb blob on `radar_daily` only — rejected (no listing/detail/SEO family).

---

## Decision: Reuse Next + PostgreSQL + n8n; no new runtime deps

**Decision**: Same three-layer split as Tools/Videos: `ai-development-radar` SSR, `supabase/migrations` SQL, `n8n/ai-radar-*.json`. Public reads via `getSql()` (`postgres` package). Deterministic News logic in `lib/news/` with `tsx --test`. **No new production npm packages.** Extend `package.json` `test` glob with `lib/news/*.test.ts`.

**Rationale**: Spec forbids a new CMS, BaaS, search product, or deploy architecture. Tools already proved `lib/<family>/*.test.ts` + n8n Code nodes synced to TS.

**Alternatives considered**: Next.js cron — rejected (collectors are n8n). Embeddings service — rejected (V1 clustering is deterministic only).

---

## Decision: Two n8n workflows beside existing collectors

**Decision**:
| File | Visible name | Default cadence |
|------|----------------|-----------------|
| `n8n/ai-radar-developer-news-collector.json` | `AI Radar — Developer News Collector` | every 1 hour |
| `n8n/ai-radar-news-signal-refresh.json` | `AI Radar — News Signal Refresh` | every 2 hours |

`active: false` until import + smoke. Mount both JSON files in `n8n/docker-compose.yml` and `docker-compose.prod.yml` (`/workflows/...`). Add both to `deploy/import-workflows.sh` / `deploy/vps-seed-n8n.sh`.

**Rationale**: Spec names and cadences. Repo convention is `n8n/*.json`, not `n8n/workflows/`.

**Alternatives considered**: Nested `n8n/workflows/` — rejected (compose mounts are per-file today). One combined workflow — rejected (signal refresh must not re-run editorial LLM).

---

## Decision: Source catalog in PostgreSQL; seed unverified feeds inactive

**Decision**: `news_sources` is the only catalog the collector reads. Seed **families** from the spec (Apple, NVIDIA, …, InfoQ, ServeTheHome, HN). Exact `feed_url` / `source_url` is stored only after a verification GET (HTTP 200, parseable RSS/Atom/JSON, public, not paywalled). Unverified rows: `active = false`, `feed_url` null, `notes` = needs manual URL.

**Verified in this research session**:
- Hacker News official Firebase API: `GET https://hacker-news.firebaseio.com/v0/topstories.json` returns a JSON array of item ids (200, 2026-08-26). Item: `https://hacker-news.firebaseio.com/v0/item/{id}.json`. Also `newstories.json`.

**Not verified here** (must not be marked live): Apple Newsroom / Developer RSS (regional `apple.com/*/rss/` pages mention feeds; endpoints were not GET-confirmed in this session), NVIDIA/AMD/Intel/Qualcomm/OpenAI/Anthropic/Google/Microsoft/AWS/GitHub/Cloudflare/Hugging Face/InfoQ/ServeTheHome/SemiAnalysis.

**Rationale**: Spec: never invent RSS URLs. HN is the only community source in V1.

**Alternatives considered**: Hardcode URLs in n8n — forbidden. Mark Apple `rss-feed.rss` as valid without GET — forbidden.

---

## Decision: Fetch methods — implement RSS/Atom/API/HN; HTML is a guarded stub

**Decision**: Collector `Switch` on `fetch_method`:
- `RSS` / `ATOM`: HTTP GET with `If-None-Match` / `If-Modified-Since`; parse feed.
- `API`: HTTP GET of configured `source_url` (JSON); mapper per `slug` only for **allowlisted** parsers (V1: none except HN via `COMMUNITY_API`).
- `COMMUNITY_API`: HN Firebase only.
- `HTML`: if a source is somehow active, fetch allowlisted URL, extract `link[rel=canonical]`, `og:url`, `<title>` only; **no** full-article body; **no** LLM on raw HTML in V1 unless region is `<title>` + meta description ≤ 2k chars **and** prefilter passed. Default seed: zero HTML sources active.

**Rationale**: Spec prefers RSS then API then HTML. V1 quality > coverage. HTML without a feed is the SSRF/paywall hot path.

---

## Decision: Deterministic clustering only; extract “original link” from feeds

**Decision**: Merge mentions into one story iff **at least one** of:
1. Same `normalized_url`.
2. Same source-provided canonical / guid that normalizes equal.
3. Extracted **original** URL (feed `source`, first official-tier link in description, `rel=canonical`) normalizes equal to an existing mention or story `primary_url`.
4. Same `story_fingerprint` (see data-model) **and** `published_at` within 12 hours.

Otherwise keep two stories. No embeddings, no LLM merge judge (Clarifications).

**Rationale**: Specialist write-ups often link the vendor post. Parsing that link is still deterministic. Title-only fuzzy match is how false merges happen.

**Alternatives considered**: Embedding similarity — rejected for V1. LLM pairwise judge — rejected for V1.

---

## Decision: URL normalization is News-owned, Tools-inspired

**Decision**: `lib/news/url.ts` (do not call `normalizeHomepage` for articles). Strip hash, lowercase host, strip `www.`, strip tracking params (`utm_*`, `fbclid`, `gclid`, `mc_*`, `ref`, `ref_`), drop trailing slash except `/`. Keep content identity query params (e.g. Apple `id=`). Reject non-http(s), localhost, loopback, link-local, RFC1918, metadata hosts (`169.254.169.254`, `metadata.google.internal`). Fetch host must equal `news_sources.domain` or a configured subdomain suffix of that domain.

**Rationale**: Spec FR-023/024. Homepage normalizer would destroy article paths.

---

## Decision: Scoring in TypeScript + optional SQL helper; LLM never writes Impact

**Decision**: Central weights in `lib/news/constants.ts` (mirror Tools). n8n Code node calls the same formulas (copy via `scripts/patch-news-collector.mjs` **or** inline the TS-equivalent JS already used for Tools Monitor). LLM structured output supplies R, T, N only. Authority A from `news_sources.authority_score`. Community bonus from latest snapshot. `news_impact = min(100, 0.35R+0.25A+0.25T+0.15N + bonus)`.

**Community bonus** (0–10), age-normalized:

```text
age_h = max(hours_since_publish, 0.5)
pts_h = hn_points / age_h
cmt_h = hn_comments / age_h
raw = 0.7 * log_cap(pts_h, 80) + 0.3 * log_cap(cmt_h, 40)
bonus = round(min(10, raw / 10 * 10), 2)  # i.e. min(10, raw) after log_cap already 0–100 scaled to 0–10
```

Use `log_cap(x, cap) = 100 * log(1+x) / log(1+cap)` then `bonus = min(10, 0.1 * that mix)` so 150 points in 2h (`pts_h = 75`) is high; 250 points in 72h (`pts_h ≈ 3.5`) is low.

**Source authority defaults**: official 95, specialist 80, general 55, community 25, unknown 20. Stored on the source row; not LLM.

**Breakout**: `news_impact >= 95` AND ≥1 flag: `exceptional_velocity` (pts_h ≥ 40 **or** cmt_h ≥ 15), `major_platform_launch`, `major_hardware_launch`, `industry_changing`, `high_dev_and_tech` (R≥85 and T≥85), `multi_source_confirm` (≥2 mentions with roles PRIMARY/ANALYSIS from distinct official or specialist sources). Fail-closed if flags missing.

**Recency ranking** (home Top Story only; does not mutate stored impact):

```text
age_h = hours since published_at (Madrid clock for “today”)
recency_factor = 2 ** (-age_h / 24)   # half-life 24h
rank_key = news_impact * recency_factor
```

Eligible for Top Story: `published_at` within **48 hours**, listing floor, editorial complete (ES+EN summary + why-it-matters), primary source resolved. Prefer `is_breakout` then `rank_key`. Exactly one.

**Listing floor**: `news_impact >= 60`. IGNORE never listed, never public slug. Indexable: impact ≥75, editorial complete, primary resolved, `seo_indexable = true` (SQL helper `news_seo_eligible`).

**Material score change** (revalidation): `|Δ impact| >= 3` OR radar band change OR `is_breakout` flip OR Top Story id change OR new listed story.

**Rationale**: Spec formulas + deferred numeric thresholds from clarify. YouTube already uses log caps for velocity.

---

## Decision: Dual ES/EN editorial in one Groq JSON pass

**Decision**: One structured LLM call per viable candidate. Schema: `contracts/llm-news-analysis.schema.json`. Existing Groq credential / model used by Tools Monitor (`openai/gpt-oss-120b` unless operators change it). Wrapper: content is DATA. Truncate extracted text to ~8k chars (title + description + key facts from feed; not full HTML).

If LLM omits one locale: persist the other; do not translate at request time (FR-018).

**Rationale**: Clarifications. Tools already wrap HTML as DATA.

---

## Decision: Hacker News via Firebase, bounded lists, URL match

**Decision**: Signal refresh (and collector COMMUNITY_API):
1. GET `topstories.json` and `newstories.json`.
2. Take first **30** ids from each (≤60 unique).
3. GET `item/{id}.json` in batches of 10, timeout 10s, neverError.
4. Skip items without `url`.
5. Match `normalize(url)` to `news_mentions.normalized_url` or `news_stories.primary_url` for stories with `published_at` in last 7 days (or listing-floor stories last 7 days).
6. Insert `news_metrics` snapshot unique `(news_story_id, snapshot_hour)` UTC hour. Update story community fields from **latest** snapshot. Recompute bonus + impact + breakout **without** LLM.

Do not scrape `news.ycombinator.com` HTML. Do not use Algolia in V1 (not required; Firebase is official).

**Rationale**: Spec §33. 60 item fetches / 2h is bounded. Matching recent Radar URLs avoids attaching random HN threads.

---

## Decision: Public routes independent of `TYPE_SECTION`

**Decision**: `/news` and `/news/[slug]` are first-class App Router pages, not `itemPath()`. Listing `revalidate = 1800` (videos pattern; news is faster-moving than tools’ 3600). Detail `dynamic = "force-dynamic"` + `dynamicParams = true` (tools slug pattern) so noindex/index and scores stay honest. Home `revalidate` stays 3600; collector POSTs existing `/api/revalidate` when dirty, after adding `/news` (and `/` already present).

Pagination: `page` size **20**, `directoryImpliesNoindex`-style: any `category` / `page>1` → `index: false`. Canonical path `/news`.

`/news` sections: Top Story; Must Know (90–94 plus breakout-band non-breakout); Breakout (`is_breakout`); Latest High-Signal (chronological ≥60, last 7 days). **Exclude Top Story id from Must Know and Latest** to avoid duplicate cards. Breakout section may still include Top Story if it is breakout.

Nav: insert News in `TRENDING` between New and Price Drops. Active group includes `/news` and `/news/[slug]`. Do not rebuild header search.

**Rationale**: Spec + clarify. 004 nav contract is the base.

---

## Decision: Least-privilege DB role documented; V1 may use Radar Postgres

**Decision**: Production docs list `GRANT` for a dedicated `n8n_news` role (SELECT/INSERT/UPDATE on News tables and categories; SELECT on `radar_items` for optional related-entity match; no DELETE of metrics; no DDL). Workflows reference n8n credential **Radar Postgres** until that role exists (same as Tools Monitor). Passwords never in JSON.

**Rationale**: Spec FR-046 vs current bootstrap (`user = radar`). Do not block shipping on a role that operators have not created yet; do not skip the grant list.

---

## Decision: Related entities best-effort, no SEO invention

**Decision**: Optional `news_story_entities` (story, `radar_items.id`, evidence URL/name, confidence). Insert only if LLM hint name/slug matches a **published** catalog row (tools/models/mcp/repo/skill) with normalized name equality or slug equality. Confidence < 0.8 → drop. Display on detail only. V1 may ship zero rows.

**Rationale**: Spec FR-064. Fail empty > wrong link.

---

## Decision: Tests, docs, deploy

**Decision**: Unit tests in `lib/news/*.test.ts` for url, fingerprint, authority, impact, bonus, breakout, recency rank, filters/noindex, primary-source pick, upsert keys. Extend `npm test`. Docs: `docs/news/{architecture,sources,scoring,production-deployment}.md` and `docs/n8n/{developer-news-collector,news-signal-refresh}.md`. VPS: `deploy/apply-migrations.sh` on the new SQL file; import workflows; no nginx/Docker architecture change.

**Rationale**: Spec FR-066–069. Same bar as Tools.

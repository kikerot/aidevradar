# Quickstart: YouTube EN/ES Language Filter

**Feature**: `specs/002-youtube-en-es-filter`  
**Date**: 2026-08-25

Validate end-to-end after implementation (see `/speckit-tasks` / `/speckit-implement`). Design details: [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/).

## Prerequisites

- Local or VPS: Postgres with `radar_items`, n8n YouTube collector, `YOUTUBE_API_KEY`, app reading `youtube_video_radar` / video queries.
- Feature code merged: `lib/youtube/language.ts`, Flatten patch, `PUBLIC_VIDEO_WHERE` language predicate.

## 1. Unit tests (language gate)

```powershell
cd ai-development-radar
# Exact runner TBD in tasks; expect language helper tests, e.g.:
npx tsx --test lib/youtube/language.test.ts
```

**Expect**: normalize (`en-US`→`en`, `es-419`→`es`); allow en/es; reject `ja`/`pt`; non-Latin title without API tag → reject; Spanish-marker Latin → `es`.

## 2. Collector dry run

1. Activate/import updated `n8n/ai-radar-youtube-collector.json`.
2. Run **AI Radar — YouTube Collector** once.
3. Open Flatten (or summary) output: `rejectedLanguage >= 0`, `acceptedLanguage` only en/es path.
4. Confirm Gemini node input count ≤ accepted language count.

**Expect**: Mixed global search no longer sends CJK/Hindi/etc. titles into Gemini; seed ES/EN channels still flow when quality OK.

## 3. Database spot check

```sql
SELECT language, count(*)
FROM radar_items
WHERE type = 'video' AND last_seen > now() - interval '2 hours'
GROUP BY 1
ORDER BY 2 DESC;

SELECT name, language, channel_name
FROM radar_items
WHERE type = 'video' AND coalesce(language, '') NOT IN ('en', 'es')
LIMIT 20;
```

**Expect**: New reviewed upserts use `en` or `es`. Non-en/es either absent or not public-eligible.

## 4. Public UI

1. Open `/videos` (and home video strip).
2. Sample titles: should be English or Spanish only.
3. Toggle site UI to `/en` — same pool (chrome only).

**Expect**: No Japanese/Hindi/etc. cards in public lists (SC-002).

## 5. Operator timing (SC-004)

From n8n execution → Flatten counters visible in **&lt; 5 minutes** without SQL expertise.

## Failure signals

| Symptom | Likely cause |
|---------|----------------|
| Empty `/videos` | Predicate too strict or all rows `language` NULL — re-run collector / backfill |
| Still seeing CJK cards | Web not redeployed or WHERE not applied to all query helpers |
| Gemini still large + multilingual | Flatten gate missing on **active** workflow version (re-import + activate) |

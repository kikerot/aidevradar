# Contract: Public video listings — content language

**Surfaces**: Home videos, `/videos`, breakout/trending/recent/best-explanation queries via `lib/radar/video-queries.ts` (and any view such as `youtube_video_radar` used by those queries).

## Predicate (additive)

Existing `PUBLIC_VIDEO_WHERE` MUST also require:

```sql
language IN ('en', 'es')
```

NULL or any other value → **not listed** (fail-closed).

## API / page behavior

- No new querystring for content language in v1.
- Site chrome locale (`/en` vs `/`) is independent; both locales show the same en/es video pool.

## Response shape

`RadarVideo` MAY include optional `language?: 'en' | 'es' | null` for debugging/display; not required for UI copy in v1.

## Regression

Videos that previously appeared with non-en/es titles (e.g. CJK-only) MUST disappear from public lists after deploy without breaking other radar types.

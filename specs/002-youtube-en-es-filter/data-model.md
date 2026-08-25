# Data Model: YouTube EN/ES Language Filter

**Feature**: `specs/002-youtube-en-es-filter`  
**Date**: 2026-08-25

## Entities

### Video candidate (ingest-time, ephemeral)

Represents a YouTube video after `videos.list`, before/during Flatten.

| Field | Type | Notes |
|-------|------|--------|
| video_id | string | YouTube id |
| title | string | |
| description | string | |
| default_audio_language | string? | From snippet |
| default_language | string? | From snippet |
| duration_seconds | number? | |
| channel_id | string? | |
| resolved_language | `en` \| `es` \| null | After resolve rules |
| language_reject | boolean | True → no Gemini / not published as reviewed |

### Allowed content language (reference)

Fixed set: `{ en, es }`. Not user-editable.

### radar_items (persisted, type = `video`)

| Field | Change | Validation |
|-------|--------|------------|
| `language` | **Reuse** | For videos: ISO 639-1 primary content language. Allowed published values: `en`, `es`. |
| `video_recommendation` | Existing | May be set to `ignore` for historical non-en/es if retained |
| `developer_relevance_score` / scores | Existing | Only computed for language-allowed pipeline path |

**Invariant (public)**: A video row is listable on public radar surfaces only if:

- existing quality predicates hold, **and**
- `language IN ('en', 'es')` (NULL or other → hidden; fail-closed).

**Invariant (review)**: Gemini / relevance review runs only if Flatten accepted language.

### Relationship to repos

| type | Meaning of `language` |
|------|------------------------|
| `repo` | Programming language (GitHub) |
| `video` | Spoken/content language (this feature) |

Queries must always filter `type` (or use `youtube_video_radar` view) so meanings do not mix.

## State transitions (video language gate)

```text
candidate
  → quality reject (short/clickbait/…)     [terminal for review]
  → language reject                         [terminal for review; optional no upsert]
  → language accept (en|es)
       → score / optional Gemini
       → upsert radar_items (language set)
```

## Validation rules

1. Normalized tag must be exactly `en` or `es` to accept.
2. `pt`, `fr`, `de`, `ja`, `zh`, `ko`, `hi`, etc. → reject.
3. Region variants collapse: `en-*` → `en`, `es-*` → `es`.
4. Public SQL must not treat NULL language as allowed.

## Migration notes (optional)

- `COMMENT ON COLUMN public.radar_items.language IS …` documenting dual meaning by `type`.
- Backfill: leave historical NULL → hidden until re-collect; or mark `video_recommendation = 'ignore'` where detectable non-en/es.
- No change to `radar_items_type_check`.

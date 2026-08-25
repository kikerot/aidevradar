# Research: YouTube EN/ES Language Filter

**Feature**: `specs/002-youtube-en-es-filter`  
**Date**: 2026-08-25

All Technical Context unknowns are resolved against the live YouTube collector and video query paths.

---

## Decision: Filter in Flatten (before Gemini), not only in the UI

**Decision**: Apply the language gate inside n8n **Flatten Videos**, after duration/shorts/clickbait checks and **before** Impact ranking / Gemini relevance. Mirror the same allow-list in `PUBLIC_VIDEO_WHERE` so historical or stray rows cannot surface.

**Rationale**: Spec FR-002/FR-007 require not reviewing non-en/es and observable exclusion counts. Gemini is the expensive “review” step; filtering earlier saves cost and matches “solo revisar”. UI-only filtering would still burn review quota.

**Alternatives considered**:
- Filter only in Next.js queries — rejected (still reviews other languages).
- Ask Gemini to return `language` and drop afterward — rejected (pays for disallowed languages).
- YouTube Search `relevanceLanguage` only — rejected (bias, not a hard filter).

---

## Decision: Prefer YouTube snippet language fields; normalize BCP-47 primary tags

**Decision**: From `videos.list` `snippet` (already requested as `part=snippet,contentDetails,statistics`), take:

1. `defaultAudioLanguage` if present  
2. else `defaultLanguage` if present  

Normalize by lowercasing and taking the primary subtag (`en-US` → `en`, `es-419` → `es`, `es-ES` → `es`). Allow only `en` and `es`.

**Rationale**: Official uploader/declared signal; no new API parts or quota shapes. Matches FR-001 codes.

**Alternatives considered**:
- `i18n_*` caption tracks — incomplete, extra `captions.list` cost.
- Channel country — not content language.

---

## Decision: Fail-closed with a narrow “reasonable confidence” fallback

**Decision**:

| Signal | Outcome |
|--------|---------|
| Primary tag `en` or `es` | Allow; persist that code |
| Primary tag any other (e.g. `ja`, `hi`, `pt`, `ko`) | Reject (no Gemini) |
| Missing API language **and** title/description dominated by non-Latin script (CJK, Hangul, Cyrillic, Arabic, Devanagari, Thai, etc.) | Reject |
| Missing API language **and** Latin script, but strong non-en/es markers (e.g. Portuguese function-word density / common `pt` patterns) | Reject |
| Missing API language **and** Latin script without strong other-language markers | Allow as `en` by default, or `es` if Spanish orthography markers dominate (accents + Spanish function words) |

Unknown after these rules → **reject** (fail-closed).

**Rationale**: Many English tech videos omit `defaultLanguage`. Strict “API-only” would fail SC-001/product usefulness. Spec’s “confianza razonable” is interpreted as: declared tag, or Latin + not clearly another Romance/other language, or clear Spanish markers → `es`.

**Alternatives considered**:
- API-only fail-closed — too many false exclusions for EN tooling content.
- Always LLM language detect — cost; blurs “before review”.
- Allow all Latin blindly — would admit Portuguese/French at scale.

---

## Decision: Reuse `radar_items.language` for video content language

**Decision**: Store the resolved primary code on existing `radar_items.language` when `type = 'video'`. Document that for videos this is **content language**, not programming language (repos keep using the same column for GitHub `language`).

**Rationale**: Column already exists; avoids migration churn. `type` discriminates meaning. Public SQL: `language IN ('en','es')`.

**Alternatives considered**:
- New `video_language` column — clearer naming, more migration surface; deferred unless CHECK constraints collide.
- JSON in `raw_data` only — harder to filter in `youtube_video_radar` / lists.

---

## Decision: Rejected-by-language videos skip Gemini; optional no-upsert vs ignore

**Decision**: Default path: **do not pass** rejected-language items into the Gemini candidate set. Prefer **not upserting** new rejects (keeps DB cleaner). For already-stored non-en/es rows: one-shot or opportunistic update sets `video_recommendation = 'ignore'` and/or leaves them filtered out by `language NOT IN ('en','es')` / `language IS NULL` (fail-closed on public lists).

**Rationale**: FR-003/FR-005; historical may remain stored (spec assumption) but must not appear in public reviewed lists.

**Alternatives considered**:
- Upsert all with `ignore` for analytics — useful later; optional if operators want reject telemetry in SQL.

---

## Decision: Shared TS module + n8n Flatten parity

**Decision**: Implement `lib/youtube/language.ts` (+ unit tests) as source of truth for normalize/allow/resolve. Keep Flatten JS in workflow JSON aligned via a small patch script (same operational pattern as seed/quality patches) or documented manual sync in tasks.

**Rationale**: App and collector must not drift; tests run in CI/local without n8n.

**Alternatives considered**:
- Logic only in n8n — untested, drifts from UI filters.
- Next.js calling out during collect — collectors stay in n8n by project convention.

---

## Decision: Observability via Flatten summary counters

**Decision**: Flatten emits (log and/or a single summary item) counts: `accepted`, `rejectedLanguage`, `rejectedQuality`, and optionally samples of rejected video ids/titles. Satisfies FR-007 / SC-004 without a new metrics table.

**Rationale**: Operators already inspect n8n execution data; minimal schema.

**Alternatives considered**:
- New `radar_collector_runs` table — overkill for v1.

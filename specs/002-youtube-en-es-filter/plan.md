# Implementation Plan: YouTube EN/ES Language Filter

**Branch**: `002-youtube-en-es-filter` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-youtube-en-es-filter/spec.md`

**Note**: Git branch may remain `main`; Spec Kit feature id is `002-youtube-en-es-filter`. Design artifacts live under this directory until `/speckit-tasks`.

## Summary

Add a **fixed language gate** to the YouTube review pipeline so only **English (`en`) and Spanish (`es`)** videos are scored by Gemini / published as reviewed radar videos. Detection uses YouTube `defaultAudioLanguage` / `defaultLanguage` (normalized BCP-47 primary tags) plus a fail-closed fallback for missing tags; shared pure helpers live in `ai-development-radar/lib/youtube/`, mirrored in n8n **Flatten Videos**; public video queries require `language IN ('en','es')`.

## Technical Context

**Language/Version**: TypeScript 5 on Next.js (App Router) in `ai-development-radar/`; n8n Code nodes (JS) in `n8n/ai-radar-youtube-collector.json`; PostgreSQL.

**Primary Dependencies**: Existing — YouTube Data API v3 (`videos.list` already requests `snippet`), Gemini (relevance review), `postgres` via `lib/db.ts`, n8n HTTP + Postgres. **New production deps: none.**

**Storage**: PostgreSQL `radar_items`. Reuse column `language` for `type = 'video'` as **spoken/content language** (ISO 639-1 primary: `en` | `es`). No new table required. Optional one-shot SQL to hide historical non-en/es from public lists.

**Testing**: Prefer Node test runner + existing pure-function style under `lib/youtube/*.test.ts` (or project’s current test runner if already wired) for normalize/allow/reject helpers. Smoke: re-run YouTube collector and inspect Flatten counters + `/videos`.

**Target Platform**: Existing prod stack (Next `web`, Postgres, n8n on VPS). Site `https://aidevradar.com`.

**Project Type**: Web application + scheduled ingestion (SSR reads + n8n collector).

**Performance Goals**: Language filter runs **before** Gemini batch (no extra LLM cost for rejected languages). Pure checks O(n) on Flatten candidates (~tens–low hundreds per run).

**Constraints**: Allowed set is exactly `{en, es}` — not configurable in UI. Fail-closed when language cannot be determined with reasonable confidence. Must compose with existing quality rules (shorts, duration, clickbait). Do not confuse site UI locale (`es`/`en` chrome) with video content language.

**Scale/Scope**: One collector workflow + shared TS helpers + public SQL `WHERE` + thin type/map plumbing. No new public pages.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still a placeholder. Gates used instead (feature spec + Radar conventions):

| Gate | Status |
|------|--------|
| Extend existing YouTube collector / video queries — no parallel product | Pass |
| Schema changes only via reviewable migrations if needed | Pass (reuse `language`; migration only if CHECK/comment/backfill required) |
| Secrets and YouTube/Gemini stay off the browser | Pass |
| Quality filters remain; language is additive | Pass |
| Scores stay deterministic; LLM only for allowed-language candidates | Pass |

**Post-design re-check**: Same gates hold. Reusing `language` for videos is documented in data-model to avoid conflating with repo programming language (`type` discriminates). Heuristic fallback for missing API tags is scoped and tested, not an unbounded LLM language pass.

## Project Structure

### Documentation (this feature)

```text
specs/002-youtube-en-es-filter/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/           # Phase 1
└── checklists/requirements.md
```

### Source Code (repository root)

```text
ai-development-radar/
  lib/youtube/constants.ts      # YOUTUBE_ALLOWED_CONTENT_LANGS = ['en','es']
  lib/youtube/language.ts       # normalize + isAllowedContentLanguage + resolveVideoLanguage
  lib/youtube/language.test.ts  # unit tests
  lib/youtube/quality.ts        # optional: compose shouldReject with language at call sites
  lib/youtube/types.ts          # RadarVideo.language?
  lib/radar/video-map.ts        # map language from row
  lib/radar/video-queries.ts    # PUBLIC_VIDEO_WHERE += language in ('en','es')
n8n/ai-radar-youtube-collector.json   # Flatten Videos: language gate + reject counters
scripts/patch-youtube-language.mjs    # optional: sync Flatten js from shared rules (same pattern as seed/quality patches)
supabase/migrations/YYYYMMDDHHMMSS_video_language_public.sql  # optional COMMENT + backfill/hide historical
```

**Structure Decision**: Keep the existing monorepo layout (Next app + n8n JSON + Postgres migrations). No new app package. Language logic is a small pure module next to `quality.ts`, duplicated/synced into n8n Flatten like other YouTube gates.

## Complexity Tracking

> No constitution violations requiring justification.

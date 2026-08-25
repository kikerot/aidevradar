---
description: "Task list for YouTube EN/ES language filter"
---

# Tasks: YouTube EN/ES Language Filter

**Input**: Design documents from `/specs/002-youtube-en-es-filter/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included for the shared language gate (plan Technical Context + [contracts/language-gate.md](./contracts/language-gate.md)). Spec does not require TDD for UI.

**Organization**: Setup → Foundational (shared gate) → US1 (collector review filter) → US2 (public listings) → Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: `[US1]` / `[US2]` on story-phase tasks only
- Every task includes an exact file path

## Path Conventions

Next app `ai-development-radar/`, collector `n8n/`, migrations `supabase/migrations/`, patches `scripts/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Constants and test script wiring without changing collector behavior yet

- [X] T001 Add `YOUTUBE_ALLOWED_CONTENT_LANGS` (`en`, `es`) in `ai-development-radar/lib/youtube/constants.ts`
- [X] T002 Extend the `test` script in `ai-development-radar/package.json` to also run `lib/youtube/*.test.ts` (keep existing `lib/tools/*.test.ts`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared pure language gate used by collector and public filters. **No story work until this checkpoint.**

**⚠️ CRITICAL**: US1/US2 must not start before this phase completes

### Tests (write first; MUST fail until T006–T007)

- [X] T003 [P] Add failing tests for `normalizeContentLanguageTag`, `isAllowedContentLanguage`, and `resolveVideoLanguage` (API en/es allow, `ja`/`pt` reject, non-Latin reject, Spanish-marker Latin → `es`, Latin default → `en`) in `ai-development-radar/lib/youtube/language.test.ts`

### Implementation

- [X] T004 Implement `normalizeContentLanguageTag`, `isAllowedContentLanguage`, and `resolveVideoLanguage` per `specs/002-youtube-en-es-filter/contracts/language-gate.md` in `ai-development-radar/lib/youtube/language.ts`
- [X] T005 Export language helpers from `ai-development-radar/lib/youtube/index.ts`
- [X] T006 [P] Add optional `language?: string | null` on `RadarVideo` in `ai-development-radar/lib/youtube/types.ts`
- [X] T007 Run `npm test` in `ai-development-radar/` and confirm `language.test.ts` passes

**Checkpoint**: Gate contract is unit-tested; no n8n/UI behavior change yet

---

## Phase 3: User Story 1 - Solo se revisan vídeos en inglés o español (Priority: P1) 🎯 MVP

**Goal**: YouTube Flatten rejects non-en/es before Gemini; accepted items persist `language`; operators see reject counters.

**Independent Test**: Run YouTube collector once; Flatten/summary shows `rejectedLanguage` / `acceptedLanguage`; Gemini input has only en/es; new upserts set `radar_items.language` to `en` or `es`.

### Implementation for User Story 1

- [X] T008 [US1] Extend Flatten Videos in `n8n/ai-radar-youtube-collector.json` to call language-gate rules (parity with `lib/youtube/language.ts`): reject non-allowed after quality checks; skip Gemini path for rejects; do not upsert new language-rejects by default
- [X] T009 [US1] Emit Flatten counters `acceptedLanguage`, `rejectedLanguage`, `rejectedQuality` (and optional samples) in `n8n/ai-radar-youtube-collector.json` per `specs/002-youtube-en-es-filter/contracts/n8n-youtube-language.md`
- [X] T010 [US1] Persist resolved `language` (`en`|`es`) on Upsert `radar_items` in `n8n/ai-radar-youtube-collector.json` (and mirror in `scripts/migrate-n8n-to-postgres.mjs` / `scripts/write-youtube-n8n.mjs` if that path still generates the upsert SQL)
- [X] T011 [US1] Add `scripts/patch-youtube-language.mjs` to sync Flatten language-gate JS from the shared rules (same operational pattern as `scripts/patch-youtube-quality.mjs` / seed patches)
- [X] T012 [US1] Re-import and activate the updated workflow on the target n8n instance so the **active** version includes the language gate (avoid stale bind-mount inode; restart n8n if file mount is stale)

**Checkpoint**: Collector review path only processes en/es; FR-007 counters visible in execution

---

## Phase 4: User Story 2 - El visitante solo ve vídeos revisados en en/es (Priority: P2)

**Goal**: Public video lists hide NULL/other languages (fail-closed), independent of site UI locale.

**Independent Test**: `/videos` and home video strip show only en/es content; CJK/other historical rows no longer appear; toggling `/en` chrome does not change the pool.

### Implementation for User Story 2

- [X] T013 [US2] Add `language IN ('en', 'es')` to `PUBLIC_VIDEO_WHERE` and include `language` in `VIDEO_COLUMNS` in `ai-development-radar/lib/radar/video-queries.ts` per `specs/002-youtube-en-es-filter/contracts/public-video-language.md`
- [X] T014 [P] [US2] Map `language` from SQL rows into `RadarVideo` in `ai-development-radar/lib/radar/video-map.ts`
- [X] T015 [US2] Add optional migration `COMMENT` on `radar_items.language` (video = content language vs repo = programming language) and optional backfill/`video_recommendation = 'ignore'` for known non-en/es videos in `supabase/migrations/YYYYMMDDHHMMSS_video_content_language.sql` (timestamp when implementing)
- [X] T016 [US2] Rebuild/redeploy `web` so public queries with the language predicate are live

**Checkpoint**: Public surfaces match SC-002; historical non-en/es hidden without deleting rows

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Validation and ops notes

- [X] T017 [P] Document operator steps (import/activate, Flatten counters, SQL spot check) in `docs/youtube-radar-n8n.md` (or create a short subsection if the file already covers quality filters)
- [X] T018 Run end-to-end checks from `specs/002-youtube-en-es-filter/quickstart.md` (unit tests, collector run, SQL group-by `language`, `/videos` sample)
- [X] T019 [P] Confirm site UI locale switcher is unchanged and still unrelated to content-language filtering in `ai-development-radar/components/radar/language-switcher.tsx` (no code change unless a misleading label needs a one-line comment/docs only)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Start immediately
- **Foundational (Phase 2)**: Depends on Setup — **blocks** US1 and US2
- **US1 (Phase 3)**: Depends on Foundational — MVP
- **US2 (Phase 4)**: Depends on Foundational; ideally after US1 so new rows have `language` set (can ship with fail-closed hide of NULL)
- **Polish (Phase 5)**: After US1 (+ US2 for full quickstart)

### User Story Dependencies

- **US1 (P1)**: No dependency on US2
- **US2 (P2)**: Uses same `language` column; works even before collector if predicate fail-closed (lists may empty until US1 backfills)

### Parallel Opportunities

- T003 then T004 sequential; T005/T006 [P] after T004
- T014 [P] can run alongside T015 after T013
- T017 / T019 [P] in Polish

---

## Parallel Example: Foundational + US2 mapping

```text
# After T004 exists:
Task: "Export language helpers from ai-development-radar/lib/youtube/index.ts"
Task: "Add optional language on RadarVideo in ai-development-radar/lib/youtube/types.ts"

# US2 after PUBLIC_VIDEO_WHERE (T013):
Task: "Map language in ai-development-radar/lib/radar/video-map.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2 (gate + tests)
2. Phase 3 US1 (Flatten + upsert + activate)
3. **STOP**: Validate Gemini only sees en/es and counters work
4. Deploy collector before public predicate if you want lists populated

### Incremental Delivery

1. Setup + Foundational → tested gate
2. US1 → review filter live (MVP)
3. US2 → public hide non-en/es
4. Polish → quickstart sign-off

### Parallel Team Strategy

1. Shared: Setup + Foundational
2. Dev A: US1 n8n/scripts
3. Dev B: US2 queries/map/migration (after T006 types)

---

## Notes

- Do not conflate site chrome locale (`language-provider`) with video content language
- After editing the mounted workflow JSON on VPS, restart n8n if the container still sees the old inode
- Prefer skip-upsert for language rejects; public `language IN ('en','es')` covers leftovers
- Commit after each phase checkpoint when the user requests commits

## Phase 6: Convergence

**Purpose**: Close remaining gaps between spec/plan/tasks and the current codebase after `/speckit-implement`.

- [X] T020 Expose `ri.language` on `public.youtube_video_signals` (and thus `youtube_video_radar`) via a new migration under `supabase/migrations/` so `PUBLIC_VIDEO_WHERE` in `ai-development-radar/lib/radar/video-queries.ts` can filter `language IN ('en','es')` instead of failing-soft to empty lists per FR-005 / T013 / data-model public invariant (missing)
- [X] T021 Add `language IN ('en','es')` to Daily Builder node Get Top Videos in `n8n/ai-radar-daily-builder.json` and fail-closed-filter daily jsonb videos in `ai-development-radar/lib/radar/utils.ts` (`parseVideos`) and `ai-development-radar/lib/radar/video-map.ts` (`parseDailyRadarVideos`) using catalog/row language per FR-005 / US2/AC1 / SC-002 (partial)
- [X] T022 Mirror the Flatten language gate (quality then language, counters, skip Gemini, persist `en`|`es`) into `scripts/write-youtube-n8n.mjs` so regenerating the collector cannot drop the gate per T010 / plan: write-youtube-n8n.mjs (partial)

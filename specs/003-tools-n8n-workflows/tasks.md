---
description: "Task list for explicit n8n Tools Monitor and Discovery workflows"
---

# Tasks: Explicit n8n Workflows for AI Tools

**Input**: Design documents from `/specs/003-tools-n8n-workflows/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included for new `tool_events` classifications (plan Technical Context + [contracts/tool-event-types.md](./contracts/tool-event-types.md)). Spec does not require TDD for n8n JSON.

**Organization**: Setup → Foundational (event vocabulary) → US1 Monitor (MVP) → US2 Discovery → US3 docs/import → Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: `[US1]` / `[US2]` / `[US3]` on story-phase tasks only
- Every task includes an exact file path

## Path Conventions

n8n JSON `n8n/`, runbooks `docs/n8n/`, Next helpers `ai-development-radar/lib/tools/`, migrations `supabase/migrations/`, deploy `deploy/import-workflows.sh`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Operator env knobs and deprecate the combined collector without shipping new jobs yet.

- [x] T001 Document `TOOLS_MONITOR_LIMIT` and `TOOLS_DISCOVERY_LIMIT` (optional, n8n env only, never `NEXT_PUBLIC_`) in `.env.example`
- [x] T002 [P] Mark **AI Radar — Tools Collector** as deprecated (`active` stays false) in the Setup sticky note of `n8n/ai-radar-tools-collector.json`, pointing operators to Monitor and Discovery names

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Persistable event types the Monitor will emit. **No n8n Monitor/Discovery JSON until this checkpoint.**

**⚠️ CRITICAL**: US1 must not INSERT new `event_type` strings before T006 is in the migration file (apply on the target DB before activating Monitor).

### Tests (write first; MUST fail until T004–T005)

- [x] T003 [P] Add failing tests for `PLAN_RENAMED`, `FREE_TRIAL_ADDED`, `FREE_TRIAL_REMOVED`, and `TRIAL_CHANGED` in `ai-development-radar/lib/tools/events.test.ts`

### Implementation

- [x] T004 Implement those classifications in `classifyPlanChange` / `classifyPlanSetChanges` in `ai-development-radar/lib/tools/events.ts` (percentages only via `ai-development-radar/lib/tools/change.ts`; no invented numbers)
- [x] T005 Add the four types to `TOOL_EVENT_TYPES` in `ai-development-radar/lib/tools/constants.ts`
- [x] T006 Add migration `supabase/migrations/YYYYMMDDHHMMSS_tool_event_types_trial_rename.sql` extending `tool_events_type_check` per `specs/003-tools-n8n-workflows/contracts/tool-event-types.md`
- [x] T007 Run `npm test` in `ai-development-radar/` and confirm `events.test.ts` passes

**Checkpoint**: Vocabulary and classifier ready; combined collector still the only Tools JSON in n8n

---

## Phase 3: User Story 1 - Monitor diario de herramientas ya catalogadas (Priority: P1) 🎯 MVP

**Goal**: Importable **AI Radar — Tools Monitor** loads tools/sources from Postgres, hashes, skips LLM when unchanged, fail-closes on fetch errors, writes plans/snapshots/events, refreshes SEO, revalidates only after meaningful writes.

**Independent Test**: Import Monitor only (Discovery off, combined collector off). SQL-driven tools (no hardcoded names). Second run on the same pages does not call Groq for unchanged pricing regions. One 503 does not null `tool_plans.price`.

### Implementation for User Story 1

- [x] T008 [US1] Create `n8n/ai-radar-tools-monitor.json` with visible name exactly `AI Radar — Tools Monitor`, `active: false`, manual trigger, cron `30 8 * * *` Europe/Madrid, credential **Radar Postgres**, split from `n8n/ai-radar-tools-collector.json` **without** Discover GitHub candidates, per `specs/003-tools-n8n-workflows/contracts/n8n-tools-monitor.md`
- [x] T009 [US1] Implement load (`type = 'tool'` + `tool_sources.active`) and `SplitInBatches` size 4 plus HTTP GET (`neverError`, timeout, retries ≤ 3, `continueOnFail`) in `n8n/ai-radar-tools-monitor.json`
- [x] T010 [US1] Mirror `inspectFetchedSource` / `decideSourceExtraction` in Monitor Code nodes in `n8n/ai-radar-tools-monitor.json` (homepage/docs/github/status: no Groq; pricing/changelog/release_notes: Groq only if `shouldRunLlm`) using the DATA wrapper from `specs/001-tools-intelligence/contracts/n8n-collector.md`
- [x] T011 [US1] On HTTP failure set `tool_sources.status = source_unavailable` and update `last_checked_at` without writing NULL prices in `n8n/ai-radar-tools-monitor.json`
- [x] T012 [US1] On relevant change: revisions, Groq JSON per `specs/001-tools-intelligence/contracts/llm-pricing-extract.schema.json`, UPSERT `tool_plans`, INSERT snapshots if comparable hash changed, INSERT `tool_events` idempotently, recalc component scores / `is_breakout` fail-closed, `SELECT public.refresh_tool_seo()` in `n8n/ai-radar-tools-monitor.json`
- [x] T013 [US1] POST `{RADAR_WEB_URL}/api/revalidate` with `x-radar-secret` only if events or snapshots were inserted this cycle, and emit summary counters (`toolsProcessed`, `sourcesChecked`, `sourcesChanged`, `fetchFailures`, `llmFailures`, `eventsGenerated`) honoring `TOOLS_MONITOR_LIMIT` in `n8n/ai-radar-tools-monitor.json`
- [x] T014 [US1] Add `scripts/patch-tools-monitor.mjs` to sync Monitor hash/inspect Code from `ai-development-radar/lib/tools/` rules (same operational pattern as `scripts/patch-youtube-language.mjs`)
- [x] T015 [US1] Extend **Get Daily Tools** CASE in `n8n/ai-radar-daily-builder.json` for the new event types per `specs/003-tools-n8n-workflows/contracts/tool-event-types.md` (no Daily rebuild)

**Checkpoint**: Monitor JSON is importable; Daily Builder still maps events; combined collector remains inactive

---

## Phase 4: User Story 2 - Descubrimiento diario de candidatas nuevas (Priority: P2)

**Goal**: Separate **AI Radar — Tools Discovery** job: GitHub Radar signals, canonicalize/dedup, `candidate` + `needs_review`, no verified prices, no Product Hunt.

**Independent Test**: Import Discovery only. Limited run inserts at most `TOOLS_DISCOVERY_LIMIT` candidates; second run inserts zero duplicates; no `tool_plans` from this path.

### Implementation for User Story 2

- [x] T016 [US2] Create `n8n/ai-radar-tools-discovery.json` with visible name exactly `AI Radar — Tools Discovery`, `active: false`, manual trigger, cron `0 8 * * *` Europe/Madrid, **Radar Postgres** only, per `specs/003-tools-n8n-workflows/contracts/n8n-tools-discovery.md`
- [x] T017 [US2] Load `radar_items.type = 'repo'` GitHub signals, apply `nameAliasKey` / `githubRepoKey` parity with `ai-development-radar/lib/tools/canonicalize.ts`, exclude existing tools/aliases, developer-relevance filter, `LIMIT` via `TOOLS_DISCOVERY_LIMIT` (default 5) in `n8n/ai-radar-tools-discovery.json`
- [x] T018 [US2] INSERT `type = 'tool'` as `candidate` / `needs_review` / `seo_indexable = false`, optional `#aidevradar-tool` URL suffix, `tool_aliases` `ON CONFLICT DO NOTHING`, `tool_sources` github (homepage/pricing only if URL already known), never `tool_plans`, summary counters in `n8n/ai-radar-tools-discovery.json`

**Checkpoint**: Discovery can run with Monitor off; new rows are Monitor-eligible once pricing sources exist

---

## Phase 5: User Story 3 - Operación segura, observable y documentada (Priority: P3)

**Goal**: Runbooks, import script, and collector doc so an operator can import both jobs without guessing.

**Independent Test**: Following only repo docs, import both JSON files, see exact names, configure named credentials, run limit-N smoke from [quickstart.md](./quickstart.md).

### Implementation for User Story 3

- [x] T019 [P] [US3] Write `docs/n8n/tools-monitor.md` (purpose, trigger, cadence, node order, SQL, credentials, env, hash, LLM wrapper, retries, idempotency, test with ~3 tools, import/activate)
- [x] T020 [P] [US3] Write `docs/n8n/tools-discovery.md` (same sections for Discovery: signals, dedup, confidence/review, no verified prices)
- [x] T021 [US3] Retarget `docs/n8n/ai-tools-collector.md` to the two new jobs and keep the combined collector as deprecated reference only
- [x] T022 [US3] Update `deploy/import-workflows.sh` to import `ai-radar-tools-monitor.json` and `ai-radar-tools-discovery.json` and **not** import `ai-radar-tools-collector.json` as a production job

**Checkpoint**: Operator path matches [quickstart.md](./quickstart.md)

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate artifacts; no UI rebuild

- [x] T023 Confirm both workflow JSON files contain no API keys, use credential placeholders **Radar Postgres** / **Groq**, and `JSON.parse` as valid n8n exports in `n8n/ai-radar-tools-monitor.json` and `n8n/ai-radar-tools-discovery.json`
- [x] T024 Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` in `ai-development-radar/`
- [x] T025 Walk [quickstart.md](./quickstart.md) failure-signal table (duplicate events, NULL prices, Groq on homepage, combined collector still active)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Start immediately
- **Foundational (Phase 2)**: Depends on Setup — **blocks US1 event inserts**
- **US1 (Phase 3)**: Depends on Foundational — MVP
- **US2 (Phase 4)**: Depends on Setup; no dependency on Monitor JSON (can start after Foundational if staffed)
- **US3 (Phase 5)**: After US1 + US2 files exist (docs describe real nodes)
- **Polish (Phase 6)**: After US1–US3

### User Story Dependencies

- **US1 (P1)**: No dependency on US2
- **US2 (P2)**: No dependency on US1
- **US3 (P3)**: Documents US1 + US2

### Parallel Opportunities

- T001 then T002 [P]
- T003 then T004–T006 sequential with T005 [P] after T004 if constants-only
- T019 / T020 [P] after Monitor and Discovery JSON exist
- US1 and US2 after Phase 2 can proceed in parallel (different JSON files)

---

## Parallel Example: After Foundational

```text
Task: "Create n8n/ai-radar-tools-monitor.json …"
Task: "Create n8n/ai-radar-tools-discovery.json …"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2 (event types)
2. Phase 3 Monitor JSON + Daily CASE + patch script
3. **STOP**: Import Monitor, unchanged second run, 503 fail-closed
4. Then Discovery + docs

### Incremental Delivery

1. Setup + Foundational → classifier + migration
2. US1 → Monitor live (MVP)
3. US2 → Discovery live
4. US3 → import script + runbooks
5. Polish → lint/test/build + JSON sanity

### Parallel Team Strategy

1. Shared: Setup + Foundational
2. Dev A: US1 Monitor
3. Dev B: US2 Discovery (after T002)
4. Dev C: US3 docs when JSON names/nodes are stable

---

## Notes

- Do not rebuild `/tools`, scoring, or Daily Radar beyond Get Daily Tools CASE
- Do not put files in `n8n/workflows/` — repo convention is `n8n/*.json`
- Do not activate Monitor and the combined collector together
- Do not commit secrets; Groq/Postgres stay named credentials
- Apply T006 on the target database before Monitor inserts new event types
- Commit after each phase checkpoint when the user requests commits

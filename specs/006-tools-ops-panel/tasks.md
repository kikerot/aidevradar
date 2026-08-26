---
description: "Task list for Tools Ops Panel implementation"
---

# Tasks: Tools Ops Panel

**Input**: Design documents from `/specs/006-tools-ops-panel/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included for pure helpers named in plan (`OPS_OPERATOR_EMAILS` parse, duplicate keys, Tier‑2 heuristic, URL validation). Full UI/e2e is manual via [quickstart.md](./quickstart.md).

**Organization**: Setup → Foundational (authz + ops shell) → US1–US5 by spec priority → Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: `[US1]`…`[US5]` on story phases only
- Every task includes an exact file path

## Path Conventions

Next app `ai-development-radar/`, migrations `supabase/migrations/`, Monitor `n8n/ai-radar-tools-monitor.json`, docs `docs/ops/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffold ops module paths and env docs without UI yet

- [X] T001 Create ops directories `ai-development-radar/lib/ops/`, `ai-development-radar/components/radar/ops/`, `ai-development-radar/app/ops/tools/`
- [X] T002 [P] Document `OPS_OPERATOR_EMAILS`, `N8N_TOOLS_MONITOR_WEBHOOK_URL`, and webhook secret (server-only) in `ai-development-radar/.env.example` and root `.env.example`
- [X] T003 [P] Extend `npm test` glob to include `lib/ops/*.test.ts` in `ai-development-radar/package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Allowlist authz, ops layout gate, shared queries/mutations stubs, Tier‑2 + URL helpers. **No story UI until this checkpoint.**

**⚠️ CRITICAL**: User story work must not start before this phase is complete

### Tests (write first; they MUST fail)

- [X] T004 [P] Add failing allowlist parse tests (comma-separated, case-insensitive, trim) in `ai-development-radar/lib/ops/allowlist.test.ts`
- [X] T005 [P] Add failing Tier‑2 host heuristic tests per `specs/006-tools-ops-panel/contracts/tier2-pricing-url.md` in `ai-development-radar/lib/ops/tier2-hosts.test.ts`
- [X] T006 [P] Add failing duplicate key helper tests (name alias + official domain) in `ai-development-radar/lib/ops/duplicates.test.ts`

### Implementation (make T004–T006 pass)

- [X] T007 [P] Implement `parseOpsOperatorEmails` / `isOpsOperatorEmail` in `ai-development-radar/lib/ops/allowlist.ts`
- [X] T008 [P] Implement Tier‑2 denylist + `classifyPricingUrlAuthority` in `ai-development-radar/lib/ops/tier2-hosts.ts`
- [X] T009 [P] Implement duplicate hard-block helpers wrapping `lib/tools/canonicalize.ts` in `ai-development-radar/lib/ops/duplicates.ts`
- [X] T010 Implement `requireOperator()` (Supabase session + allowlist; fail closed) in `ai-development-radar/lib/ops/require-operator.ts`
- [X] T011 Add ops layout that redirects unauthenticated / non-allowlisted users in `ai-development-radar/app/ops/layout.tsx`
- [X] T012 Implement read-only panel list query (tools + pricing source status + missing-source / needs-category flags) in `ai-development-radar/lib/ops/tools-queries.ts`
- [X] T013 Stub `tools-mutations.ts` exports matching `contracts/ops-panel.md` action names (throw `NOT_IMPLEMENTED` until stories fill them) in `ai-development-radar/lib/ops/tools-mutations.ts`
- [X] T014 Add minimal `/ops/tools` page shell (list placeholder behind gate) in `ai-development-radar/app/ops/tools/page.tsx`

**Checkpoint**: Allowlisted operator sees empty/list shell; non-operator gets 403/redirect; `npm test` passes T004–T006

---

## Phase 3: User Story 1 - Add or update an official pricing URL (Priority: P1) 🎯 MVP

**Goal**: Operator can set/replace active `tool_sources` pricing URL; Tier‑2 saves with warning + `authoritative=false`; invalid URL rejected without clearing good source; public pages never show typed prices.

**Independent Test**: Attach a known-good pricing URL to an existing tool; panel shows it active; reload persists; Tier‑2 URL warns and sets `authoritative=false`.

### Implementation for User Story 1

- [X] T015 [US1] Implement `setPricingSource` (upsert pricing row, sync denorm URL columns, Tier‑2 authority, never clear plans) in `ai-development-radar/lib/ops/tools-mutations.ts`
- [X] T016 [P] [US1] Build pricing URL edit field + Tier‑2 warning UI in `ai-development-radar/components/radar/ops/pricing-source-form.tsx`
- [X] T017 [US1] Wire edit page for existing tool showing current pricing URL + save action in `ai-development-radar/app/ops/tools/[id]/page.tsx`
- [X] T018 [US1] Show “missing pricing source” filter on list using `tools-queries.ts` in `ai-development-radar/components/radar/ops/tools-list.tsx`
- [X] T019 [US1] Ensure list/edit never expose numeric price/limit inputs in `ai-development-radar/components/radar/ops/`

**Checkpoint**: Operator can fix pricing URLs on existing tools; MVP demoable

---

## Phase 4: User Story 2 - Expand the Tools selection from the panel (Priority: P1)

**Goal**: Create candidate tools (identity + pricing URL); hard-block duplicates; publish/unpublish without verification prerequisite.

**Independent Test**: Create candidate → not in public published directory; publish → appears; duplicate name/domain → hard-block with link to existing tool.

### Implementation for User Story 2

- [X] T020 [US2] Implement `createTool` (candidate, aliases, pricing source, hard-block `DUPLICATE_TOOL`) in `ai-development-radar/lib/ops/tools-mutations.ts`
- [X] T021 [US2] Implement `updateToolIdentity` and `setPublishStatus` (no verification gate; no invented `seo_indexable`) in `ai-development-radar/lib/ops/tools-mutations.ts`
- [X] T022 [P] [US2] Build create form UI in `ai-development-radar/components/radar/ops/tool-create-form.tsx`
- [X] T023 [US2] Add `/ops/tools/new` route in `ai-development-radar/app/ops/tools/new/page.tsx`
- [X] T024 [US2] Add publish/unpublish controls + candidate/published badges on edit/list in `ai-development-radar/components/radar/ops/publish-controls.tsx`
- [X] T025 [US2] Optionally call existing revalidate after publish in `ai-development-radar/lib/ops/tools-mutations.ts` (server-only secret)

**Checkpoint**: Catalog grows from panel; duplicates blocked; publish honesty preserved

---

## Phase 5: User Story 3 - Categorize tools by use (Priority: P1)

**Goal**: Assign primary (+ optional secondary) use categories from `tool_categories`; add/rename taxonomy; public `/tools?category=` shows assigned tools.

**Independent Test**: Assign `automation` (or seeded slug) → public filter shows the tool; delete category while referenced is blocked.

### Implementation for User Story 3

- [X] T026 [US3] Implement `setCategories`, `createCategory`, `renameCategory`, and delete-guard in `ai-development-radar/lib/ops/tools-mutations.ts`
- [X] T027 [P] [US3] Category picker (primary + secondaries) in `ai-development-radar/components/radar/ops/category-picker.tsx`
- [X] T028 [P] [US3] Simple taxonomy manager UI in `ai-development-radar/components/radar/ops/category-manager.tsx`
- [X] T029 [US3] Wire category controls into edit page `ai-development-radar/app/ops/tools/[id]/page.tsx`
- [X] T030 [US3] Add “needs category” list filter in `ai-development-radar/components/radar/ops/tools-list.tsx`
- [X] T031 [US3] Verify public directory still filters via existing `category` query (`ai-development-radar/lib/tools/directory-query.ts` / tools page) — fix mapping if `category` not written

**Checkpoint**: Use categories assignable; public filter works

---

## Phase 6: User Story 4 - Improve scrape outcomes via curated sources (Priority: P2)

**Goal**: Show Monitor status/errors on the panel; optional per-tool “check now” via Monitor webhook; honor `authoritative` so Tier‑2 never becomes verified price.

**Independent Test**: Wrong URL → status visible → correct URL + check now → status updates without wiping prior verified plans on failure.

### Implementation for User Story 4

- [X] T032 [P] [US4] Display `tool_sources` status, `error_message`, `last_checked_at`, `authoritative` on edit view in `ai-development-radar/components/radar/ops/source-status.tsx`
- [X] T033 [US4] Implement `checkToolNow` Server Action POST to webhook per `contracts/n8n-tools-monitor-check-now.md` in `ai-development-radar/lib/ops/tools-mutations.ts`
- [X] T034 [P] [US4] Add “Check now” button UI in `ai-development-radar/components/radar/ops/check-now-button.tsx`
- [X] T035 [US4] Add Webhook trigger + `tool_id` filter path to `n8n/ai-radar-tools-monitor.json` (keep schedule)
- [X] T036 [US4] Ensure Monitor skips verified commercial writes when `tool_sources.authoritative = false` (Code/SQL nodes in `n8n/ai-radar-tools-monitor.json` and/or shared helper docs)
- [X] T037 [P] [US4] Document webhook URL + secret setup in `docs/ops/tools-panel.md`

**Checkpoint**: Repair loop works; Tier‑2 cannot verify prices

---

## Phase 7: User Story 5 - Keep the panel small and operator-only (Priority: P2)

**Goal**: Ops stays a small allowlisted surface; no public nav/CMS leakage; non-allowlisted signed-in users denied.

**Independent Test**: Signed-out and non-allowlisted signed-in cannot mutate; public Tools UI has no ops controls.

### Implementation for User Story 5

- [X] T038 [US5] Re-verify every mutation entrypoint calls `requireOperator()` in `ai-development-radar/lib/ops/tools-mutations.ts`
- [X] T039 [P] [US5] Set `robots: noindex` (or equivalent) on ops routes in `ai-development-radar/app/ops/layout.tsx` or page metadata
- [X] T040 [US5] Confirm site header/footer do **not** link to `/ops` for public visitors in `ai-development-radar/components/radar/site-header.tsx` / `site-footer.tsx`
- [X] T041 [US5] Keep ops UI limited to list/search/edit sources/categories/publish/check-now (no media CMS/analytics) in `ai-development-radar/app/ops/tools/`

**Checkpoint**: SC-006 style deny paths hold; panel stays small

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Docs, validation, graph freshness

- [X] T042 [P] Finish operator runbook (allowlist emails, create→publish→check now) in `docs/ops/tools-panel.md`
- [X] T043 [P] Add optional SQL helpers/indexes only if list filters are slow in `supabase/migrations/YYYYMMDDHHMMSS_tools_ops_helpers.sql`
- [X] T044 Run manual checklist in `specs/006-tools-ops-panel/quickstart.md` against local or staging
- [X] T045 [P] After code changes, run `graphify update .` from repo root
- [X] T046 Confirm `npm test` and `npm run typecheck` pass in `ai-development-radar/`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup** → no deps
- **Phase 2 Foundational** → after Setup; **blocks all stories**
- **US1 (Phase 3)** → after Foundational — **MVP**
- **US2 (Phase 4)** → after Foundational; naturally uses US1 pricing save
- **US3 (Phase 5)** → after Foundational; best after US2 create/edit page exists
- **US4 (Phase 6)** → after US1 (needs pricing source UI) + Foundational
- **US5 (Phase 7)** → after Foundational; finalize after mutations exist
- **Polish** → after desired stories

### User Story Dependencies

| Story | Depends on | Independently testable? |
|-------|------------|-------------------------|
| US1 Pricing URL | Foundation | Yes (edit existing seed tools) |
| US2 Expand catalog | Foundation (+ US1 helpers ideal) | Yes (create/publish) |
| US3 Categories | Foundation (+ edit page) | Yes (assign + public filter) |
| US4 Check now / status | US1 + Monitor webhook | Yes (repair one tool) |
| US5 Operator-only small panel | Foundation + mutations | Yes (deny/noindex checks) |

### Parallel Opportunities

- T002/T003; T004–T006; T007–T009
- After Foundation: US1 can start while category UI (US3) is stubbed
- T032/T034/T037 in parallel within US4 once webhook contract agreed
- T042/T045 in polish parallel

---

## Parallel Example: Foundational helpers

```text
T004 allowlist.test.ts
T005 tier2-hosts.test.ts
T006 duplicates.test.ts
# then
T007 allowlist.ts
T008 tier2-hosts.ts
T009 duplicates.ts
```

## Parallel Example: User Story 1

```text
T016 pricing-source-form.tsx
T018 tools-list.tsx missing-source filter
# after T015 setPricingSource
T017 app/ops/tools/[id]/page.tsx
```

---

## Implementation Strategy

### MVP First (US1 only)

1. Phase 1 + Phase 2  
2. Phase 3 (US1) — set pricing URLs on existing tools  
3. **STOP** — validate with a seed tool + Tier‑2 warning  
4. Demo operator value before create/publish

### Incremental Delivery

1. US1 → fix sources  
2. US2 → grow catalog + publish  
3. US3 → categorize for public filters  
4. US4 → check now + status repair  
5. US5 → harden allowlist/noindex  
6. Polish + quickstart

### Suggested MVP scope

**Phases 1–3 (T001–T019)** — enough to improve scrape inputs without full CMS.

---

## Notes

- Do not accept hand-entered prices anywhere under `components/radar/ops/`
- Monitor schedule must keep working after webhook addition
- Fail closed if Supabase Auth or allowlist env missing
- Prefer reusing `lib/tools/canonicalize.ts` / `url.ts` over new URL parsers

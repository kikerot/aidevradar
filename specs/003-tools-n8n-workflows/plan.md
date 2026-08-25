# Implementation Plan: Explicit n8n Workflows for AI Tools

**Branch**: `003-tools-n8n-workflows` | **Date**: 2026-08-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-tools-n8n-workflows/spec.md`

**Note**: Git branch may remain `main`; Spec Kit feature id is `003-tools-n8n-workflows`.

## Summary

Split the existing combined **AI Radar — Tools Collector** into two importable n8n workflows with exact names **AI Radar — Tools Monitor** and **AI Radar — Tools Discovery**. Reuse `ai-development-radar/lib/tools/` (hash, extract, events, pipeline, canonicalize, scores) and the current Postgres Tools schema. Do not rebuild `/tools`, scoring, SEO, or Daily Radar. Deactivate the combined collector in production so Monitor and Discovery do not double-run.

## Technical Context

**Language/Version**: n8n workflow JSON (Code nodes in JS) under `n8n/`; TypeScript 5 helpers already in `ai-development-radar/lib/tools/`; PostgreSQL.

**Primary Dependencies**: Existing — n8n Postgres (**Radar Postgres**), HTTP Request, Groq JSON extract (same prompt wrapper as 001), `RADAR_WEB_URL` + `REVALIDATE_SECRET` for Next revalidate. **New production npm deps: none.**

**Storage**: Existing tables `radar_items` (`type = 'tool'`), `tool_sources`, `tool_source_revisions`, `tool_plans`, `tool_plan_snapshots`, `tool_events`, `tool_aliases`. Optional small migration to extend `tool_events_type_check` + `TOOL_EVENT_TYPES` for `PLAN_RENAMED` / trial events. No duplicate tables.

**Testing**: Existing `npm test` in `ai-development-radar` (`lib/tools/*.test.ts`). Add tests only for new event classifications. Operator smoke: import JSON, limit-N Monitor run, unchanged second run skips LLM.

**Target Platform**: Same VPS stack (n8n + Postgres + Next `web`). Site `https://aidevradar.com`.

**Project Type**: Scheduled ingestion/orchestration (n8n) over an already-shipped web catalog.

**Performance Goals**: Batch sources (SplitInBatches 3–5). LLM only when `decideSourceExtraction.shouldRunLlm`. Homepage/docs never LLM (already encoded in `hash.ts`).

**Constraints**: No secrets in workflow JSON. No `NEXT_PUBLIC_` for server keys. Fetched HTML is untrusted DATA. Fail-closed: HTTP errors must not null verified prices. Product Hunt out. Exact workflow names. Repo convention is `n8n/*.json`, not `n8n/workflows/`.

**Scale/Scope**: Two workflow JSON files + two runbooks + import-script wiring + optional event-type migration + event classifier tests. Next.js UI unchanged except optional revalidate after meaningful Monitor writes (existing POST).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still a placeholder. Gates used instead (feature spec + Radar conventions):

| Gate | Status |
|------|--------|
| Do not rebuild Tools UI / score / SEO / Daily | Pass |
| Orchestration stays in n8n; Next stays presentation | Pass |
| Schema only if missing constraint/field; no duplicate tables | Pass (optional event-type CHECK) |
| Secrets off browser and off committed JSON | Pass |
| Deterministic scores; LLM only on changed pricing/changelog regions | Pass |
| Combined collector must not stay the active production job | Pass (deactivate / stop importing as the live Tools job) |

**Post-design re-check**: Same gates hold. File paths follow existing `n8n/` + `docs/n8n/` layout. Daily Builder already reads `tool_events`; new event types must be added to SQL CHECK **or** mapped to existing kinds so Get Daily Tools does not fail inserts. Revalidate remains the existing `/api/revalidate` POST, only when the Monitor cycle created events or plan snapshots.

## Project Structure

### Documentation (this feature)

```text
specs/003-tools-n8n-workflows/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
└── checklists/requirements.md
```

### Source Code (repository root)

```text
n8n/ai-radar-tools-monitor.json       # name: AI Radar — Tools Monitor
n8n/ai-radar-tools-discovery.json     # name: AI Radar — Tools Discovery
n8n/ai-radar-tools-collector.json     # keep file; mark deprecated / inactive; do not activate beside the two new jobs
docs/n8n/tools-monitor.md
docs/n8n/tools-discovery.md
docs/n8n/ai-tools-collector.md        # point operators to the two new jobs
deploy/import-workflows.sh            # import monitor + discovery (not the combined collector as prod)
scripts/patch-tools-monitor.mjs       # optional: sync Code nodes from lib/tools rules (same pattern as YouTube patches)
ai-development-radar/lib/tools/events.ts
ai-development-radar/lib/tools/constants.ts
supabase/migrations/YYYYMMDDHHMMSS_tool_event_types_trial_rename.sql  # only if CHECK must grow
.env.example                          # document TOOLS_MONITOR_LIMIT / TOOLS_DISCOVERY_LIMIT if used
```

**Structure Decision**: Follow current collectors (`n8n/ai-radar-*.json`), not a new `n8n/workflows/` tree. Spec FR asked for that folder only if the repo had no convention; this repo already has a convention.

## Complexity Tracking

> No constitution violations requiring justification.

# Quickstart: Explicit n8n Workflows for AI Tools

**Feature**: `specs/003-tools-n8n-workflows`  
**Date**: 2026-08-25

Validate after `/speckit-implement`. Design: [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/).

## Prerequisites

- Postgres with Tools migrations applied (`tool_sources`, `tool_plans`, …).
- n8n with credential **Radar Postgres** (and **Groq** for Monitor).
- `REVALIDATE_SECRET` + `RADAR_WEB_URL` in n8n env (Monitor revalidate).
- Combined **AI Radar — Tools Collector** left **inactive**.

## 1. Unit tests (pipeline still the source of truth)

```powershell
cd ai-development-radar
npm test
npm run typecheck
```

**Expect**: existing `lib/tools` tests pass; new event-type tests pass if the vocabulary was extended.

## 2. Import workflows

From repo `n8n/` (same as other collectors):

1. Import `ai-radar-tools-monitor.json` — name must be **AI Radar — Tools Monitor**.
2. Import `ai-radar-tools-discovery.json` — name must be **AI Radar — Tools Discovery**.
3. Confirm both `active: false`. Assign Radar Postgres (and Groq on Monitor).
4. Do **not** activate the old Tools Collector.

Optional: `TOOLS_MONITOR_LIMIT=3` and `TOOLS_DISCOVERY_LIMIT=3` in n8n env for first runs.

## 3. Monitor smoke (unchanged path)

1. Pick ~3 tools that already have `tool_sources` in Postgres (do not hardcode names in the workflow).
2. Execute Monitor manually.
3. Confirm sources loaded from SQL, HTTP ran, hashes stored, `last_checked_at` updated.
4. Execute again immediately.

**Expect**: second run `skipped_unchanged` / no Groq for unchanged pricing regions; no duplicate snapshots/events.

## 4. Monitor fail-closed

Simulate 503 on one pricing URL (or `continueOnFail` with a dead host in a **dev** source only).

**Expect**: `status = source_unavailable`; existing `tool_plans.price` unchanged; other tools in the batch still processed.

## 5. Discovery smoke

1. Execute Discovery manually with a small limit.
2. Confirm new rows are `type = tool`, `publish_status = candidate`, `needs_review = true`, **no** verified `tool_plans`.
3. Execute again.

**Expect**: no duplicate tools (alias/url conflict).

## 6. Operator timing

From n8n execution → summary counters visible in **under 5 minutes** without writing SQL by hand (SC-006 docs path: import + this smoke).

## Failure signals

| Symptom | Likely cause |
|---------|----------------|
| Duplicate events every run | Snapshot hash / event idempotency missing |
| Prices went NULL after 503 | Fail-closed UPDATE bug |
| Groq on every homepage | `hash.ts` skip not mirrored in Code |
| Two Tools jobs fetching the same URLs | Combined collector still active |
| Daily Builder error on new event_type | CHECK/CASE not extended ([tool-event-types.md](./contracts/tool-event-types.md)) |
| Import path not found | Files must live in `n8n/*.json`, not `n8n/workflows/` |

# Implementation Plan: Tools Ops Panel

**Branch**: `006-tools-ops-panel` | **Date**: 2026-08-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/006-tools-ops-panel/spec.md`

**Note**: Git branch may remain `main` locally; Spec Kit feature id is `006-tools-ops-panel`.

## Summary

Ship a **small operator-only panel** in the Next app so allowlisted maintainers can (1) create/edit Tools identity, (2) set official pricing URLs on `tool_sources`, (3) assign use categories, (4) publish/unpublish without inventing prices, and (5) optionally trigger per-tool “check now”. Public `/tools` keeps existing verification rules. Scraping quality improves via curated Tier‑1 URLs feeding the existing Tools Monitor — not a scraper rewrite.

## Technical Context

**Language/Version**: TypeScript 5 / Next.js App Router (existing `ai-development-radar`); PostgreSQL; n8n workflow JSON only where “check now” needs a webhook hook.

**Primary Dependencies**: Existing — `postgres` via `DATABASE_URL`, Supabase Auth (`@supabase/ssr`) for sign-in, Server Actions for mutations, `lib/tools/*` (canonicalize, url, pipeline helpers), Tools Monitor n8n job. **New production npm deps: none** (unless a tiny UI primitive already in the design system is reused).

**Storage**: Existing `radar_items` (`type = 'tool'`), `tool_sources`, `tool_aliases`, `tool_categories`. Optional small migration only if missing indexes/helpers for ops queries (e.g. list missing pricing source). No new CMS tables. Operator allowlist via env (`OPS_OPERATOR_EMAILS`), not a users admin UI.

**Testing**: `npm test` in `ai-development-radar` — unit tests for allowlist parse, duplicate hard-block keys, Tier‑2 host heuristic, URL validation. Manual quickstart for panel + check-now.

**Target Platform**: Same VPS stack (Next `web` + Postgres + n8n). Site `https://aidevradar.com`.

**Project Type**: Internal ops UI over an already-shipped Tools catalog + scheduled monitor.

**Performance Goals**: Panel list/search for current catalog scale (tens–low hundreds of tools) under ~1s on warm DB. “Check now” is async/fire-and-forget from the UI perspective (status updates when monitor writes).

**Constraints**: No hand-entered prices. Mutations server-side only; allowlist on every mutation. Secrets never `NEXT_PUBLIC_*`. Tier‑2 save allowed with warning; `authoritative = false` so Monitor must not treat as verified price. Duplicates hard-blocked by name alias + official domain. Publish allowed before verification.

**Scale/Scope**: One ops route group + server actions + thin n8n webhook (or equivalent) for single-tool monitor; public directory already filters by `category` — ensure category assignment from panel wires the same field.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` is still a placeholder. Gates used instead (feature spec + Radar conventions):

| Gate | Status |
|------|--------|
| Panel is operator-only (allowlist), not public CMS | Pass |
| No invented prices / free limits from the panel | Pass |
| Reuse Tools schema + Monitor; no parallel catalog | Pass |
| Orchestration stays in n8n for scheduled scrape; Next for presentation + ops mutations | Pass |
| Secrets off browser and off committed JSON | Pass |
| Do not weaken Tier‑1 verification rules | Pass (`authoritative` + existing extract fail-closed) |

**Post-design re-check**: Same gates hold. Contracts document Server Actions + webhook without exposing DB credentials. Data model reuses tables; allowlist is config. Public filter continues to use primary `category` / `tool_categories`.

## Project Structure

### Documentation (this feature)

```text
specs/006-tools-ops-panel/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
└── checklists/requirements.md
```

### Source Code (repository root)

```text
ai-development-radar/
  app/ops/tools/                 # operator panel routes (behind allowlist gate)
  app/ops/layout.tsx             # auth + allowlist shell
  components/radar/ops/          # list, edit form, category UI, check-now control
  lib/ops/                       # allowlist, requireOperator, tier2 heuristic
  lib/ops/tools-mutations.ts     # create/update/publish/category/source writes via DATABASE_URL
  lib/ops/tools-queries.ts       # panel list/filters (missing source, needs category)
  .env.example                   # OPS_OPERATOR_EMAILS, N8N_TOOLS_MONITOR_WEBHOOK_URL (server-only)

n8n/ai-radar-tools-monitor.json  # add Webhook trigger (tool_id) alongside schedule (minimal)

supabase/migrations/YYYYMMDDHHMMSS_tools_ops_helpers.sql  # only if indexes/views needed

docs/ops/tools-panel.md          # operator runbook (allowlist + check-now)
```

**Structure Decision**: Extend the existing Next monolith under `ai-development-radar/` with an `/ops` route group; keep scraping in n8n. No separate admin app.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Optional n8n webhook for check-now | Spec requires optional immediate check | Waiting only for daily cron fails SC-005 / FR-022 repair loop |
| Supabase Auth + env allowlist | Spec requires allowlisted accounts | Shared-secret-only rejected in clarify; any signed-in user rejected |

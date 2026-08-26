# Research: Tools Ops Panel

**Feature**: `006-tools-ops-panel` | **Date**: 2026-08-26

## R1 — Operator authorization (allowlist)

**Decision**: Keep existing Supabase Auth for sign-in. Authorize the ops panel with a server-only env allowlist `OPS_OPERATOR_EMAILS` (comma-separated emails, case-insensitive). Every Server Action and ops layout calls `requireOperator()` which checks session email ∈ allowlist.

**Rationale**: Clarify chose allowlisted accounts, not every signed-in user and not shared-secret-only. Env allowlist is enough for a single-operator / tiny team product without a roles CMS.

**Alternatives considered**:
- Any authenticated user → rejected in clarify (security).
- Shared secret only → rejected in clarify.
- DB `operators` table → deferred; env is simpler for V1.

## R2 — Where mutations run

**Decision**: Next.js Server Actions (or route handlers) using the existing `DATABASE_URL` Postgres client (`lib/db.ts`), same as public reads. Never mutate Tools via the browser Supabase anon key.

**Rationale**: Production catalog already lives on VPS Postgres with owner `radar`. Panel writes must use the same store Monitor reads.

**Alternatives considered**:
- Direct SQL from the operator’s laptop → fails FR (panel UX) and SC-007.
- Supabase client mutations → DB is not the live catalog source of truth on VPS.

## R3 — Pricing URL storage

**Decision**: Upsert `tool_sources` row with `source_type = 'pricing'`, set `url`, `active = true`. Mirror denormalized `radar_items.pricing_url` / `pricing_source_url` when those columns are already used by UI. Unique `(tool_id, source_type)` means replace-in-place; keep previous URL in operator-visible history via `tool_source_revisions` only when Monitor captures a change (no need for a new history table in V1). Panel can show “previous URL” from the last revision or by reading before-update in the action response.

**Rationale**: Matches Tools Monitor contract and seed pattern.

**Alternatives considered**:
- Multiple concurrent pricing URLs per tool → schema unique constraint forbids; out of scope.
- Only `radar_items.pricing_url` without `tool_sources` → Monitor iterates `tool_sources`; would break scrape.

## R4 — “Check now”

**Decision**: Add a **Webhook** trigger to `AI Radar — Tools Monitor` that accepts `{ tool_id }` (and optional secret header). Panel Server Action POSTs to `N8N_TOOLS_MONITOR_WEBHOOK_URL` with `x-radar-secret` / shared monitor secret. Monitor SQL filters to that one tool when `tool_id` is present; schedule path unchanged (all tools).

**Rationale**: Reuses the proven Monitor pipeline (hash, Groq, plans, events). Avoids duplicating LLM/fetch orchestration inside Next.

**Alternatives considered**:
- Port full monitor into `scripts/run-tools-monitor.ts` like News → more code duplication for V1.
- Only wait for daily cron → rejected in clarify (need optional immediate check).
- Always check on every save → rejected; optional button is enough.

## R5 — Duplicate hard-block

**Decision**: On create, compute `nameAliasKey(name)` and `officialDomain(site|pricing URL)`. Hard-block if any `tool_aliases` row or existing `radar_items` tool matches the same name alias or official domain. Return the existing tool id/slug so the UI can navigate to edit.

**Rationale**: Clarify chose hard-block, not warn-and-continue. Existing `lib/tools/canonicalize.ts` already defines keys.

**Alternatives considered**: Soft warn → rejected. Auto-merge → too much V1 magic.

## R6 — Tier‑2 aggregator URLs

**Decision**: Maintain a small host denylist/heuristic (e.g. known aggregators / product directories). On save: allow URL, show warning, set `tool_sources.authoritative = false` for pricing. Monitor / verification MUST skip treating non-authoritative sources as verified commercial facts (confirm or patch Monitor SQL/nodes to honor `authoritative`). Operator can later swap to official URL and set `authoritative = true`.

**Rationale**: Clarify chose allow-with-warning; schema already has `authoritative`.

**Alternatives considered**: Hard-reject → rejected. Silent save → rejected.

## R7 — Publish without verification

**Decision**: `publish_status` transitions `candidate` ↔ `published` independently of `pricing_verified_at`. Public queries already filter `publish_status = 'published'`; verification badges already express freshness. No new gate.

**Rationale**: Clarify choice B; aligns with Tools intelligence FR on honesty over completeness.

## R8 — Use categories

**Decision**: Primary category → `radar_items.category` (slug ∈ `tool_categories`). Secondaries → `radar_items.categories` (`text[]`). Panel CRUD for taxonomy rows in `tool_categories` (`label_en` / `label_es`, `sort_order`, `active`). Block delete while tools still reference the slug (reassign first). Public directory filter already uses `category` query param.

**Rationale**: Schema and public filter already exist; panel is the missing write path.

## R9 — Auth availability on VPS

**Decision**: Document that ops panel requires working Supabase Auth env (`NEXT_PUBLIC_SUPABASE_URL`, publishable key) plus `OPS_OPERATOR_EMAILS`. If Auth is unavailable in an environment, the panel is unavailable (fail closed) — do not fall back to open access.

**Rationale**: Fail closed matches FR-014 / SC-006.

## R10 — Panel language

**Decision**: Panel chrome Spanish-first is acceptable; public category labels remain bilingual via `label_en` / `label_es`. No separate i18n requirement for ops UI in V1.

**Rationale**: Spec assumption; low product risk.

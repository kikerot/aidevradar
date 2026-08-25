# Research: Explicit n8n Workflows for AI Tools

**Feature**: `specs/003-tools-n8n-workflows`  
**Date**: 2026-08-25

All Technical Context unknowns are resolved against the live Tools collector, `lib/tools/`, and Postgres migrations.

---

## Decision: Two JSON files at `n8n/`, not `n8n/workflows/`

**Decision**: Deliver `n8n/ai-radar-tools-monitor.json` and `n8n/ai-radar-tools-discovery.json`. Operator docs at `docs/n8n/tools-monitor.md` and `docs/n8n/tools-discovery.md`.

**Rationale**: Existing collectors (`ai-radar-github-collector.json`, YouTube, Daily Builder, combined Tools Collector) all live in `n8n/*.json`. `deploy/import-workflows.sh` imports from `/workflows/${file}` bind-mounted from that folder. Spec §26’s `n8n/workflows/` path applies only when the repo has no convention.

**Alternatives considered**:
- New `n8n/workflows/` subtree — rejected (breaks import script and operator muscle memory).
- Keep one combined collector — rejected by FR-001 / FR-027.

---

## Decision: Split the combined collector; do not run three Tools jobs

**Decision**: Implement Monitor and Discovery as the production Tools automations. Leave `n8n/ai-radar-tools-collector.json` in git as a deprecated reference (`active: false`, sticky note pointing to the two new names). `import-workflows.sh` must import the two new files and **must not** import the combined collector as an active job.

**Rationale**: The combined file already implements load sources → HTTP → hash skip → Groq → plans/events → `refresh_tool_seo` → GitHub candidate INSERT. Splitting that graph is cheaper than a greenfield rewrite and avoids double fetches if both stayed active.

**Alternatives considered**:
- Keep combined + add two new — rejected (duplicate work, duplicate events).
- Delete combined JSON immediately — deferred; useful as a copy-paste source during implement.

---

## Decision: Postgres credential, not Supabase REST, is the write path

**Decision**: Nodes use n8n credential **Radar Postgres** (`executeQuery`), same as the current Tools Collector and Daily Builder.

**Rationale**: Production persistence is Docker/VPS Postgres. Root `.env.example` marks Supabase as legacy for dumps. Spec language “Supabase” means the Tools schema, not a new REST client.

**Alternatives considered**:
- Supabase HTTP upsert — rejected for this stack; would duplicate RLS/service-role concerns already solved by the `radar` DB user.

---

## Decision: Reuse `lib/tools` pipeline; mirror in Code nodes (optional patch script)

**Decision**: Source of truth remains `inspectFetchedSource`, `decideSourceExtraction`, `classifyPlanSetChanges`, `nameAliasKey` / `githubRepoKey`, `toolScoreComponentsFromFacts`, `toolBreakoutFromFacts`. n8n Code nodes must follow the same rules. Prefer a `scripts/patch-tools-monitor.mjs` to copy the gate (YouTube language/quality pattern) rather than drifting JS.

**Rationale**: `docs/n8n/ai-tools-collector.md` already requires Code nodes to match `npm test`. Duplicating hash logic only in n8n would violate FR hash reuse.

**Alternatives considered**:
- Call Next.js to scrape — forbidden by 001 contract.
- n8n Execute Command running `tsx` on the app — fragile in the n8n container; keep pure JS in Code nodes.

---

## Decision: Default schedules — Discovery then Monitor, after GitHub

**Decision**:

| Job | Default |
|-----|---------|
| GitHub Collector | 07:00 Europe/Madrid (existing) |
| Tools Discovery | 08:00 Europe/Madrid |
| Tools Monitor | 08:30 Europe/Madrid |

Both cron nodes remain editable. Manual trigger required. Test limits via workflow static data or env `TOOLS_MONITOR_LIMIT` / `TOOLS_DISCOVERY_LIMIT` (default full set when unset).

**Rationale**: Spec assumes Discovery before Monitor so new tools can be watched the same day. GitHub repos used as discovery signals should exist first.

**Alternatives considered**:
- Single 08:00 combined — rejected (FR-001).
- Monitor before Discovery — new tools wait until next day (worse).

---

## Decision: Batching, retries, continueOnFail

**Decision**: `SplitInBatches` of **4** sources (Monitor) / **5** candidates (Discovery). HTTP: timeout ~20s, `neverError: true`, retry **3** with wait on 429/5xx (n8n HTTP retry or Wait+loop, cap 3). `continueOnFail: true` on fetch and LLM nodes. No infinite retry.

**Rationale**: Spec FR-020/033; current collector already uses continueOnFail and neverError.

---

## Decision: Homepage/docs vs pricing/changelog LLM

**Decision**: Keep `hash.ts` behavior: `homepage` / `docs` / `github` / `status` never set `shouldRunLlm`; only update hashes/`last_checked_at`. LLM + plan writes only for `pricing`, `changelog`, `release_notes` when the region (or full page if region not isolated) changed.

**Rationale**: Already implemented and tested (`hash.test.ts`). Changelog still goes through LLM/classifier but events must be filtered to material developer changes (prompt + skip `OTHER` with low impact unless `MAJOR_RELEASE` / `FEATURE_RELEASE`).

---

## Decision: GitHub enrichment is join, not a second GitHub API client

**Decision**: Monitor may `UPDATE radar_items` tool rows with stars/forks/license **only** when a matching `type = 'repo'` row exists (`github_url` / alias). Do not add YouTube-style Search+list inside Tools Monitor.

**Rationale**: FR-014; GitHub Collector already exists. Duplicating quota/auth is out of scope.

**Alternatives considered**:
- Call GitHub API from Monitor — rejected unless a tool has github source and zero repo row (then still skip API; Discovery/operator fills the link).

---

## Decision: Revalidate only after meaningful Monitor writes

**Decision**: After a Monitor cycle, POST `{RADAR_WEB_URL}/api/revalidate` with `x-radar-secret: $env.REVALIDATE_SECRET` **only if** `events_inserted > 0` OR `plan_snapshots_inserted > 0`. Discovery of `needs_review` candidates does **not** revalidate public `/tools`. Discovery of published tools (rare in V1 — V1 inserts `candidate`) also skips public revalidate.

**Rationale**: Current route revalidates layout + `/tools` + `/trending` + `/` (cannot surgically revalidate one slug without a new API). Calling it on every unchanged hash would still be wasteful. FR-023: do not add a second revalidate mechanism. Slug-level revalidate is a future Next change, out of this feature.

**Alternatives considered**:
- New `/api/revalidate-tool` — rejected as extra surface; spec says reuse existing.

---

## Decision: Daily Radar compatibility

**Decision**: No Daily Builder rewrite. `Get Daily Tools` already maps `tool_events.event_type` into daily `kind`. If new event types are added to Postgres CHECK, extend that CASE (smallest change) so they land in `MAJOR_UPDATE` / `FREE_PLAN_CHANGE` rather than breaking the query.

**Rationale**: FR-024.

---

## Decision: Optional migration for trial / plan-rename events

**Decision**: Add `PLAN_RENAMED`, `FREE_TRIAL_ADDED`, `FREE_TRIAL_REMOVED`, `TRIAL_CHANGED` to `tool_events_type_check` and `TOOL_EVENT_TYPES`, plus `classifyPlanChange` when `is_trial` / `plan_name` changes on the same slug. Until merged, Code nodes must not INSERT types the CHECK rejects.

**Rationale**: Spec FR-010 lists those classes; current CHECK does not include them. This is the allowed “missing constraint” migration.

**Alternatives considered**:
- Map all of them to `OTHER` — hides product meaning; worse for Daily.
- Skip migration and crash on insert — rejected.

---

## Decision: Discovery sources = GitHub Radar repos + alias gate (no Product Hunt)

**Decision**: Discovery V1 input = existing `radar_items.type = 'repo'` with developer-relevance text (same idea as current `Discover GitHub candidates` SQL), plus `tool_aliases` uniqueness. Configurable extra SQL/`q` only via documented env if added later. Product Hunt stays out.

**Rationale**: Matches live collector and 001 contract. Spec §18 “only sources supported”.

**High confidence vs review**: V1 GitHub-only path **always** inserts `publish_status = 'candidate'`, `needs_review = true`, `seo_indexable = false`, **no** `tool_plans`. Automatic `published` + seeded `tool_sources` (homepage/pricing) only when official domain + pricing URL can be resolved **without** inventing URLs (e.g. known homepage on the repo row). If unresolved → candidate + review. That satisfies FR-018 without pretending GitHub README prices are verified.

---

## Decision: No extra n8n subworkflows

**Decision**: Do not add shared “HTTP hash” or “Groq extract” sub-workflows in this feature. Duplicate the small HTTP+inspect pattern inside Monitor only; Discovery stays mostly SQL + canonicalize Code.

**Rationale**: Spec §28 — do not over-fragment. There are no existing subworkflows to reuse. GitHub Collector remains a sibling workflow, not a subworkflow call.

---

## Decision: Observability counters

**Decision**: Final Code/sticky summary item JSON: `toolsProcessed`, `sourcesChecked`, `sourcesChanged`, `sourcesUnchanged`, `fetchFailures`, `parseFailures`, `llmFailures`, `eventsGenerated`, `candidatesDiscovered`, `candidatesRejected`, `candidatesNeedsReview` (zeros on Monitor where N/A).

**Rationale**: US3 / FR operator diagnostics. n8n execution log is enough; no new logging SaaS.

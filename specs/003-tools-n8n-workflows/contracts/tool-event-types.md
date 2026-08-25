# Contract: tool_events type vocabulary (Monitor)

**Tables**: `public.tool_events.event_type`, TS `TOOL_EVENT_TYPES` in `ai-development-radar/lib/tools/constants.ts`.

## Already persisted (do not rename)

```text
PRICE_INCREASE, PRICE_DECREASE,
FREE_LIMIT_INCREASE, FREE_LIMIT_DECREASE,
NEW_FREE_PLAN, FREE_PLAN_REMOVED,
NEW_PAID_PLAN, PLAN_REMOVED,
FEATURE_RELEASE, MAJOR_RELEASE,
LICENSING_CHANGE, OPEN_SOURCE_CHANGE,
SELF_HOSTING_CHANGE, BYOK_CHANGE,
PRODUCT_RENAME, ACQUISITION, DEPRECATION, OTHER
```

## Add via migration + constants (spec FR-010)

```text
PLAN_RENAMED
FREE_TRIAL_ADDED
FREE_TRIAL_REMOVED
TRIAL_CHANGED
```

Until the migration is applied, Monitor Code MUST NOT insert the new strings (Postgres CHECK would fail).

## Daily Builder mapping (smallest compatibility patch)

`n8n/ai-radar-daily-builder.json` node **Get Daily Tools** CASE should treat:

- `FREE_TRIAL_*` / `TRIAL_CHANGED` → same bucket as `FREE_PLAN_CHANGE`
- `PLAN_RENAMED` → `MAJOR_UPDATE`

Do not rebuild Daily Radar.

## Classification source

`classifyPlanChange` / `classifyPlanSetChanges` in `lib/tools/events.ts` remain the deterministic plan-diff source. Changelog materiality is a separate prompt/filter: layout-only diffs → no row; agent/MCP/model/self-host/security → `FEATURE_RELEASE` or `MAJOR_RELEASE`.

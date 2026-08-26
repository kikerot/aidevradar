# Contract: Tools Monitor — check now webhook

**Workflow**: `n8n/ai-radar-tools-monitor.json` (`AI Radar — Tools Monitor`)  
**Addition**: Webhook trigger alongside existing Manual + Schedule (do not remove schedule).

## Request

```http
POST {N8N_TOOLS_MONITOR_WEBHOOK_URL}
Content-Type: application/json
x-radar-secret: {REVALIDATE_SECRET or N8N_OPS_WEBHOOK_SECRET}
```

```json
{
  "tool_id": "uuid"
}
```

## Auth

Reject without matching secret (401). Do not expose the webhook publicly without secret.

## Behavior

1. If `tool_id` present and valid UUID: load **that** tool + its active sources only (same inspect/extract/plan pipeline as scheduled run).
2. If missing/invalid: 400; do not fall back to full catalog.
3. Per-source failure isolation unchanged.
4. Non-authoritative pricing sources: **must not** write verified commercial facts / must not set `pricing_verified_at` from that content (align Code/SQL with `tool_sources.authoritative`).
5. On meaningful writes: existing revalidate POST.

## Response

```json
{ "ok": true, "tool_id": "...", "sources_checked": 1 }
```

or error payload with `ok: false`.

## Env (server / n8n)

| Var | Where | Notes |
|-----|--------|------|
| `N8N_TOOLS_MONITOR_WEBHOOK_URL` | Next server | Full webhook URL from n8n |
| `REVALIDATE_SECRET` or `N8N_OPS_WEBHOOK_SECRET` | Next + n8n | Shared header secret; never `NEXT_PUBLIC_*` |
| `OPS_OPERATOR_EMAILS` | Next only | Allowlist; unrelated to n8n |

## Non-goals

- Triggering Discovery from the panel in V1
- Running Monitor inside the Next Node process
